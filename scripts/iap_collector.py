#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
IAP 价格历史采集器（P1）—— 内购限免的正式数据源
==============================================
与 P0 探针（iap_probe.py）的核心区别：P0 只看「当前是否免费」的快照；本采集器
**逐 IAP 累积价格历史**，从而识别「付费 → 0」的跳变 = 真·内购限免事件，
并自动把「永久免费（tier-0 噪声）」与「促销限免」区分开。

数据流：
  data/history-{region}.json 的 app ID 池（与 app 限免同池，稳定不漂移）
    → 每日抓 apps.apple.com/{region}/app/id{id} 商品页
    → 解析 IAP 名+价（复用 iap_probe 的解析）
    → 更新 data/iap-history-{region}.json（仅记录「变价日」，压缩存储）
    → 产出 data/iap-free-{region}.json      （真·限免事件，排除永久免费）
         data/iap-current-free-{region}.json（当前所有免费内购，含永久并标注）
    → 事件流经 iTunes lookup 富化（评分/图标/开发者/分类），无评分事件一律剔除
      （与本体限免「无评分不收录」规则一致，2026-10-23 用户拍板；iTunes lookup
      无地域限制，GitHub runner 双区均可直查）

冷启动：首日只播种（ever_paid=False，free_since=None），不报事件；
        从第 2 次采集起可捕获「付费→0」跳变；观察数日稳定性后，
        永久免费项（ever_paid=False）自动归入「常驻免费」，不再污染限免 feed。

同日翻转留证（2026-12-02 A 修复）：
  内购在同一天被首次观测到付费价、随后又转 0 时，changes 以北京日为键，后到的
  0 会覆盖当天早些时候的付费价，只剩 first_price 残留付费价——与「订阅免费试用」
  误报的指纹完全相同，真限免会被付费轨迹校验误杀。现把被覆盖的付费价另存到
  rec.same_day_paid = [[date, price], ...]，detect_events 与 changes 中的付费价
  同等采信，last_paid_price 也从这里取。存量记录没有该字段，仍按旧规则拒绝，
  不做回填——避免把历史试用期误报一并放回事件流。

CI 注意：本采集器产出的 data/iap-*.json 由 daily.yml 的「Commit & push」统一
         git add（PATHS 已列全），不再有独立的 iap.yml。改产出文件名时必须
         同步改 daily.yml 与 daily-full.yml 两处 PATHS，否则「已改未暂存」
         会让 git pull --rebase 拒绝、整班红。

产出闸门（2026-11-21 新增，防静默失败）：
  各工作流里本脚本都带 continue-on-error，整池被限流/页面改版导致解析全失败时，
  脚本会带着 ok=0 照常写盘——meta.updated 刷新、iap-free 被冲成空、
  CI 依然全绿。run() 结尾按「处理率」判定：低于 --min-ok-ratio（默认 0.5）
  则**不写盘**并 exit 2，保留旧数据；check_seed_health.py 再据 collected_at
  陈旧度兜底报红。

用法：
  python3 iap_collector.py --region cn [--limit 2000] [--delay 0.3]
  python3 iap_collector.py --region us [--limit 2000]
  python3 iap_collector.py --region cn --limit 0   # 0 = 不截断，扫全池
  python3 iap_collector.py --region cn --min-ok-ratio 0.3   # 临时放宽闸门
  python3 iap_collector.py --selftest     # 用合成历史验证事件检测逻辑
"""
import sys, os, re, json, html, time, argparse, urllib.request
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from iap_probe import fetch, parse_iap, is_free, is_trial_iap, IAP_PRICE_RE  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 "
      "(KHTML, like Gecko) Version/17.0 Safari/605.1.15")
TITLE_RE = re.compile(r'<title>(.*?)</title>', re.S)
FREE_WINDOW = 7  # 连续免费 ≤7 天算有效限免事件；超过则过期（与 app 限免同逻辑）
ITUNES_LOOKUP = "https://itunes.apple.com/lookup?id={ids}&country={region}&limit=200"

# 播种班(UTC 22/23)全量热点扫描上限。必须与 .github/workflows/daily.yml 播种班 LIMIT
# 保持一致（AGENTS.md 铁律 7 安全阀）：主池按"最近变价"降序后，LIMIT 名额优先覆盖
# 近期变价 App；一旦"有 IAP 的 app 数"接近/超过此值，播种班就开始裁掉变价较旧的
# IAP-app，可能漏检限免。监控池规模变更时要一并调大。
# 2026-11-22 由 4500 调到 5000：us 区有 IAP 的 app 数已达 4207（距 4500 仅 293，
# 触发 POOL_WARN_HEADROOM=300 告警），按 ~16 个/天增长约两周即触顶，提前留余量。
SEED_LIMIT = 5000
# 池规模容量检查：有 IAP 的 app 数距 SEED_LIMIT 不足此值时，selftest 发"临近"告警。
POOL_WARN_HEADROOM = 300
# 产出闸门：本班成功率低于此值视为链路故障（限流/改版/被墙），不写盘并 exit 2。
# 实测正常班处理率 >99%（2026-11-20 非播种班 cn 1993/2000、us 1996/2000，
# 跳过的都是已下架查不到的 App）；0.5 留足余量，只在「大面积失败」时触发，
# 避免一次网络抖动就白丢一班数据。
MIN_OK_RATIO = 0.5
# 成功率低于此值时虽写盘但打 ::warning::（提前预警，不阻断）。
WARN_OK_RATIO = 0.8
# 收录门槛：评分人数下限（2026-11-30 用户拍板 ≥10，此前曾定 50）。
# 原因：50 人门槛过于保守，US 卡片只有 93 个、CN 75 个，漏掉大量真实小众 app；
# 10 人可覆盖这些长尾（US 131 / CN 103 卡），同时靠下面的评分下限挡住刷评矩阵。
MIN_RATING_COUNT = 10
# 收录门槛：评分下限（2026-11-30 用户拍板 ≥3.5）。
# 原因：仅看人数时，1–3 分的低质 app（生物原型2 1.62、T-Mojix 2.58、Mextures 3.07）
# 和外挂/破解类（侠盗猎车手5 DLC 外挂 3.17）会一并涌入；3.5 可一并挡掉。
MIN_APP_RATING = 3.5
# App 名称黑名单（2026-11-30 用户要求）：命中任一关键词即不收录。
# 针对盗版 / 外挂 / 破解类内容——与「限免雷达」定位不符，且对 AdSense 审核有实际风险。
# 刻意只收明确语义词，避免误杀：不用 "mod"（会打中 Modular Synthesizer）、
# 不用 "辅助"（正常工具类会带此词）、不用 "免费"（绝大多数正常 App 都有）。
NAME_BLACKLIST = (
    "外挂", "破解", "私服", "内购破解", "内购免费",
    "无限金币", "无限钻石", "无限宝石", "无限元宝",
    "mod apk", "mod menu", "cracked", "crack apk", "free iap",
    "vip unlocked", "unlimited coins", "unlimited gems",
)


def parse_app_name(body):
    m = TITLE_RE.search(body)
    if not m:
        return ""
    t = html.unescape(m.group(1).replace("‎", "").strip())
    t = re.sub(r'\s*-?\s*App\s*-?\s*App Store.*$', '', t, flags=re.I).strip()
    return t


def load_pool(region, limit):
    """每日复查池 = 保底池 + 主池（App 榜单池，按"最近变价"降序）。

    保底池（2026-10-25 用户拍板，根治「僵尸条目」）：
      · data/iap-history-{region}.json 中 last_price 仍为免费的 app；
      · data/iap-current-free-{region}.json 中在挂的 app（发布集，双保险）。
    背景：主池按榜单滚动，限免 App 掉出榜单后即从池中消失，其「恢复付费」
    永远检测不到，会在网站上僵尸显示最多 FREE_WINDOW(7) 天。保底池排在主池
    最前，保证不被 limit 裁掉；代价是每次挤掉少量主池尾部 App 的复查机会。

    主池排序（2026-10-27 分级调度改造）：
      主池来自 data/history-{region}.json 的 app_id，按"该 app 最近一次 IAP 变价日"
      降序排列。iap-history 以 {app_id}::{iap_name} 为复合键，故先按 app_id 聚合、
      取该 app 全部 IAP 的 max(last_change_date / last_date) 作为"最近变价日"；
      iap-history 查不到的 app（无 IAP / 尚未被扫过）排在最后。
      这样每个班次的 limit 名额优先落在"近期刚变价、最可能正在限免"的 App 上；
      而无 IAP 的死重被 limit 裁掉也不影响检测质量——它们本就没有可限免的内购。
      两区"有 IAP 的 app 数"（2026-11-22 实测 cn≈3926 / us≈4207）均 < 播种班 limit(5000)，
      故排序后等于"扫完全部有 IAP 的 app + 少量无记录余量"，无损已知 app 的检测。
    """
    ids, seen = [], set()

    def add(aid):
        aid = str(aid)
        if aid and aid not in seen:
            seen.add(aid)
            ids.append(aid)

    # ---- 读 iap-history 一次：保底池与"主池排序"复用同一份读取 ----
    hist_path = os.path.join(REPO, "data", f"iap-history-{region}.json")
    hist_items = {}
    if os.path.exists(hist_path):
        try:
            hist_items = json.load(open(hist_path, encoding="utf-8")).get("items", {}) or {}
        except Exception as e:
            print(f"    [warn] 读 iap-history 失败: {e}")

    # ---- 保底池①：iap-history 中 last_price 仍免费 ----
    for rec in hist_items.values():
        if is_free(rec.get("last_price") or ""):
            add(rec.get("app_id"))
    # ---- 保底池②：iap-current-free 在挂（双保险）----
    cur_path = os.path.join(REPO, "data", f"iap-current-free-{region}.json")
    if os.path.exists(cur_path):
        try:
            cur = json.load(open(cur_path, encoding="utf-8"))
            for it in cur.get("items", []):
                add(it.get("app_id"))
        except Exception as e:
            print(f"    [warn] 读 iap-current-free 保底池失败: {e}")

    # ---- 主池：history-{region}.json 的 app_id，按"最近变价日"降序 ----
    # 先按 app_id 聚合 iap-history，取该 app 所有 IAP 的 max(last_change_date/last_date)
    app_change = {}
    for rec in hist_items.values():
        aid = str(rec.get("app_id"))
        d = rec.get("last_change_date") or rec.get("last_date") or ""
        if aid not in app_change or (d and d > app_change[aid]):
            app_change[aid] = d

    p = os.path.join(REPO, "data", f"history-{region}.json")
    if os.path.exists(p):
        d = json.load(open(p, encoding="utf-8"))
        # 排除已入保底池的 app，避免重复
        main = [x for x in d.keys() if x not in seen]
        # 排序键：(有变价日?, 变价日降序)。有记录(有 IAP)排最前、无记录排最后；
        # 同组用稳定排序保留原 dict 顺序（无记录 app 按录入先后，新 app 自然靠后）。
        main.sort(key=lambda a: (1 if a in app_change else 0,
                                 app_change.get(a, "")), reverse=True)
        for x in main:
            add(x)
    else:
        from iap_probe import get_game_ids
        cap = min(limit, 200) if limit and limit > 0 else 200
        for i, _ in get_game_ids(region, cap):
            add(i)
    # limit <= 0 表示「不截断，扫全池」（保留既有全量能力，仅 CI 播种班不再默认传 0；
    # 2026-10-27 起播种班改传 4500，2026-11-22 起调至 5000，兼顾覆盖与单班时长）。
    return ids[:limit] if limit and limit > 0 else ids


def load_history(region):
    p = os.path.join(REPO, "data", f"iap-history-{region}.json")
    if os.path.exists(p):
        return json.load(open(p, encoding="utf-8"))
    return {"meta": {"region": region, "version": 1}, "items": {}}


def save_json(name, obj):
    # 紧凑写：iap-history-* 也是只给脚本读的内部状态，缩进纯属浪费体积
    # （2026-11-17 起因 history-us.json 超 CF Pages 25 MiB 单文件上限而统一改造）
    with open(os.path.join(REPO, "data", name), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))


def fetch_with_retry(url, region, tries=3):
    last = None
    for i in range(tries):
        try:
            final, body = fetch(url, region)
            if region == "us" and f"/{region}/" not in final:
                return None, "geo_blocked"
            return body, None
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code}"
            if e.code in (403, 429):
                time.sleep(2 * (i + 1))
                continue
            return None, last
        except Exception as e:
            last = str(e)
            time.sleep(1)
    return None, last


def _is_paid_price(price):
    """是否「明确观测到的付费价」：— / 未知 / 0 价都不算付费轨迹证据。"""
    p = (price or "").strip()
    return bool(IAP_PRICE_RE.match(p)) and not is_free(p)


def _last_paid_price(rec):
    """最近一次付费价：changes 与 same_day_paid 合并，按日期取最新（同日优先留证）。"""
    candidates = []
    for d, p in (rec.get("changes") or {}).items():
        if _is_paid_price(p):
            candidates.append((str(d), 0, p))
    for d, p in (rec.get("same_day_paid") or []):
        if _is_paid_price(p):
            candidates.append((str(d), 1, p))
    if not candidates:
        return rec.get("first_price") or ""
    return max(candidates)[2]


def record_price_change(rec, date, price):
    """把某日价格写入 changes，并把「同日先付费后免费」被覆盖的付费价留证到 same_day_paid。

    播种器（seed_iap_from_apprcn）与采集器（update_history）共用此函数，避免两边
    各写一套导致同日翻转证据再次丢失。返回是否有价格变化。
    """
    changes = rec.setdefault("changes", {})
    prev = changes.get(date)
    if prev == price:
        return False
    if prev is not None and _is_paid_price(prev) and is_free(price):
        # 同一天先记了付费价、后记 0 价：changes 以日期为键只能存一个，付费价另存留证
        trace = rec.setdefault("same_day_paid", [])
        entry = [date, prev]
        if entry not in trace:
            trace.append(entry)
    changes[date] = price
    return True


def update_history(hist, region, app_id, app_name, today, iaps):
    items = hist["items"]
    for (name, price) in iaps:
        key = f"{app_id}::{name}"
        free = is_free(price)
        rec = items.get(key)
        if rec is None:
            rec = {
                "app_id": app_id, "app_name": app_name, "name": name, "region": region,
                "first_date": today, "first_price": price,
                "last_date": today, "last_price": price,
                "last_change_date": today,
                "ever_paid": not free,
                "last_paid_date": (today if not free else None),
                "free_since": None,
                "changes": {today: price},
            }
            items[key] = rec
            continue
        # 已存在：仅在价格变化时记录
        if rec["last_price"] != price:
            # 同日先付费后免费：changes 以日期为键，后到的 0 会覆盖当天早些时候的
            # 付费价，使真限免看起来像「订阅免费试用」误报（changes 全 0）。
            # 统一由 record_price_change 把被覆盖的付费价另存 same_day_paid，
            # detect_events 与 changes 同等采信（播种器也走同一函数）。
            record_price_change(rec, today, price)
            rec["last_change_date"] = today
            rec["last_date"] = today
            rec["last_price"] = price
            if not free:
                rec["ever_paid"] = True
                rec["last_paid_date"] = today
                rec["free_since"] = None          # 促销结束
            else:
                # 付费 → 免费 跳变
                if rec["ever_paid"] or rec.get("last_paid_date"):
                    rec["free_since"] = today
        else:
            rec["last_date"] = today  # 仅刷新新鲜度，不记变价


def detect_events(hist, region, today):
    events, current_free = [], []
    for key, rec in hist["items"].items():
        if not is_free(rec["last_price"]):
            continue
        if is_trial_iap(rec.get("name", "")):
            continue                      # 试用/试玩/体验版等只是免费试用，不算内购限免
        permanent = not rec["ever_paid"]
        # 付费轨迹校验（2026-10-28 加，同时清理存量污染）——仅对「声称曾经付费」的条目：
        #   真·限免必然在 changes 里留下「付费价 → 0」的可观测轨迹，如
        #   PDF Scanner Pro: {10-27: ¥8.00, 10-28: ¥0.00}。
        #   而订阅的「免费试用 intro offer」会让 Apple 在同一内购名下同时列出原价与
        #   试用期 ¥0.00，采集器同批次内两次写入同一复合键，付费价被 0 覆盖掉，
        #   结果 changes 里从头到尾只有 0（first_price 却残留着付费价）——这是误报。
        #   实测误报样本：Currency Pro(cn/us)、Offline Pages Pro、永久会员、
        #   Bonus Workout Pack 1~4(us)。故 changes 中查不到任何付费价的一律不认。
        #   常驻免费（permanent）条目本就一直 0、由 permanent_free 标记区分，不受此约束。
        #   2026-12-02 补充：同日首次发现付费价后转 0 的真限免，付费价被 changes[date]
        #   覆盖，另有 same_day_paid 留证（见 update_history），此处同等采信；存量记录
        #   无该字段仍按旧规则拒绝，不回填，避免放回历史试用期误报。
        if not permanent:
            changes = rec.get("changes") or {}
            paid_ok = any(_is_paid_price(p) for p in changes.values()) or any(
                _is_paid_price(p) for _, p in (rec.get("same_day_paid") or []))
            # 2026-12-29 用户拍板：反斗 iap_became_free 告警本身是「付费价 → 0」的
            # 跳变信号，缺 old_price_text 且自家未观测到付费价时也可作为付费证据；
            # 不伪造具体原价（last_paid_price 为空，卡片不显示省 ¥X）。要求告警日
            # 落在 7 天事件窗口内，避免陈旧告警复活旧记录。
            if not paid_ok:
                for d in (rec.get("became_free_dates") or []):
                    try:
                        dd = (datetime.strptime(today, "%Y-%m-%d") -
                              datetime.strptime(d, "%Y-%m-%d")).days
                    except Exception:
                        continue
                    if 0 <= dd <= FREE_WINDOW:
                        paid_ok = True
                        break
            if not paid_ok:
                continue                  # 从未观测到付费价 → 试用期价格误报
        entry = {
            "app_id": rec["app_id"], "app_name": rec.get("app_name", ""),
            "iap": rec["name"], "price": rec["last_price"],
            "permanent_free": permanent,
            # since 优先用真实免费起始日（free_since），last_date 每天刷新不能当起始日
            "since": rec.get("free_since") or rec["last_date"],
        }
        current_free.append(entry)
        if permanent:
            continue  # 永久免费噪声，不进限免事件
        fs = rec.get("free_since")
        if not fs:
            continue
        try:
            d_free = (datetime.strptime(today, "%Y-%m-%d") -
                      datetime.strptime(fs, "%Y-%m-%d")).days
        except Exception:
            d_free = 0
        if 0 <= d_free <= FREE_WINDOW:
            events.append({
                "app_id": rec["app_id"], "app_name": rec.get("app_name", ""),
                "iap": rec["name"], "price": rec["last_price"],
                "free_since": fs, "days_free": d_free,
                "last_paid_date": rec.get("last_paid_date"),
                "last_paid_price": _last_paid_price(rec),
                "url": f"https://apps.apple.com/{region}/app/id{rec['app_id']}",
            })
    return events, current_free


def is_blacklisted(name):
    """App 名称是否命中黑名单（盗版 / 外挂 / 破解类）。大小写不敏感子串匹配。"""
    if not name:
        return False
    low = name.lower()
    return any(k in low for k in NAME_BLACKLIST)


def enrich_events_itunes(region, events, current_free=None):
    """给限免事件补 App 元数据（评分/图标/开发者/分类），并剔除无评分事件。

    背景：detect_events 直接产出的事件只有价格字段、没有 rating；前端首页的
    「无评分不收录」过滤（rating !== 0）对缺字段（undefined）会失效，无评分
    事件会漏进首页。iTunes lookup 与 apps.apple.com 商品页不同，无地域跳转，
    GitHub runner（美国）双区均可直查，100 id/批。

    规则（2026-10-23 起，2026-11-30 收紧）：评分 >= MIN_APP_RATING(3.5) 且
    评分人数 >= MIN_RATING_COUNT(10) 才收录，否则剔除。
    站内独立页 app/{region}-{id}.html 由 generate.py 每 6h 班次写入（D 架构，
    全站唯一写页人）；此处仅当文件已存在才给 page 字段——新事件在采集器运行后、
    generate 出页前的窗口期内回退 App Store 外链，避免 404。
    """
    if not events and not current_free:
        return events, (current_free or [])
    ids = sorted({e["app_id"] for e in events} |
                 {it["app_id"] for it in (current_free or [])})
    meta = {}
    for i in range(0, len(ids), 100):
        batch = ids[i:i + 100]
        url = ITUNES_LOOKUP.format(ids=",".join(batch), region=region)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except Exception as e:
            print(f"[warn] iTunes lookup({region}, {len(batch)} ids) 失败: {e}")
            continue
        for r in (data.get("results") or []):
            aid = str(r.get("trackId") or "")
            if not aid:
                continue
            g = r.get("genres")
            meta[aid] = {
                "name": r.get("trackName") or "",
                "dev": r.get("artistName") or "",
                "genre": (g[0] if isinstance(g, list) and g
                          else (r.get("primaryGenreName") or "")),
                "rating": r.get("averageUserRating") or 0,
                "rating_count": r.get("userRatingCount") or 0,
                "icon": r.get("artworkUrl512") or r.get("artworkUrl100") or "",
                "url": r.get("trackViewUrl") or "",
                "app_price": r.get("formattedPrice") or "",  # App 本体价（可 0=免费 或非 0）
            }
        time.sleep(1)
    # 「当前免费内购」(current_free)：与 events 同规则——补全元数据 + 无评分不收录。
    # 此前只写 app_price、不补 rating/icon，导致前端「内购限免」板块全部显示
    # 「暂无评分」+ 占位图标（数据其实已在 meta 里，因 ids 合并查询，无需额外 API）。
    # 2026-11-30 用户反馈修复：无评分（rating<=0）一律剔除，与 events / 本体限免一致。
    # 2026-11-30 门槛：评分人数 >= MIN_RATING_COUNT(10) 且评分 >= MIN_APP_RATING(3.5)。
    cur_out = []
    if current_free:
        for it in current_free:
            m = meta.get(it["app_id"]) or {}
            if is_blacklisted(m.get("name") or it.get("app_name")):
                continue  # 名称命中黑名单（外挂 / 破解 / 私服类）
            rating = m.get("rating") or 0
            if rating < MIN_APP_RATING:
                continue  # 无评分或评分过低（含外挂/破解类低分）不收录
            if (m.get("rating_count") or 0) < MIN_RATING_COUNT:
                continue  # 评分人数不足，疑似刷评/极冷门，不收录
            it["rating"] = rating
            it["rating_count"] = m.get("rating_count") or 0
            it["icon"] = m.get("icon", "")
            it["dev"] = m.get("dev", "")
            it["genre"] = m.get("genre", "")
            if m.get("app_price"):
                it["app_price"] = m["app_price"]
            if m.get("url"):
                it["url"] = m["url"]
            if not it.get("app_name") and m.get("name"):
                it["app_name"] = m["name"]
            page_rel = "app/%s-%s.html" % (region, it["app_id"])
            if os.path.exists(os.path.join(REPO, page_rel)):
                it["page"] = page_rel
            cur_out.append(it)
    out = []
    for e in events:
        m = meta.get(e["app_id"]) or {}
        if is_blacklisted(m.get("name") or e.get("app_name")):
            continue  # 名称命中黑名单（外挂 / 破解 / 私服类）
        rating = m.get("rating") or 0
        if rating < MIN_APP_RATING:
            continue  # 无评分或评分过低（<3.5）不收录
        if (m.get("rating_count") or 0) < MIN_RATING_COUNT:
            continue  # 评分人数不足（<10），疑似刷评/极冷门，不收录
        e["rating"] = rating
        e["rating_count"] = m.get("rating_count") or 0
        e["icon"] = m.get("icon", "")
        e["dev"] = m.get("dev", "")
        e["genre"] = m.get("genre", "")
        if m.get("app_price"):
            e["app_price"] = m["app_price"]
        if m.get("url"):
            e["url"] = m["url"]
        if not e.get("app_name") and m.get("name"):
            e["app_name"] = m["name"]
        page_rel = "app/%s-%s.html" % (region, e["app_id"])
        if os.path.exists(os.path.join(REPO, page_rel)):
            e["page"] = page_rel
        out.append(e)
    return out, cur_out


def run(region, limit, delay, min_ok_ratio=MIN_OK_RATIO):
    # 按北京时间（UTC+8）翻日：内购限免的 NEW 角标与「已免费 N 天」在北京时间凌晨 0 点更新，
    # 而非 CI runner 的 UTC 午夜（=北京时间 16:00），避免用户感知到的「今天」滞后。
    today = (datetime.now(timezone.utc) + timedelta(hours=8)).strftime("%Y-%m-%d")
    print(f"[*] IAP 采集 region={region} limit={limit} today={today}")
    hist = load_history(region)
    pool = load_pool(region, limit)
    print(f"[*] 池大小 {len(pool)}")
    ok = skip = 0
    for i, app_id in enumerate(pool, 1):
        url = f"https://apps.apple.com/{region}/app/id{app_id}"
        body, err = fetch_with_retry(url, region)
        if err:
            skip += 1
            if i <= 3 or i % 100 == 0:
                print(f"  [{i}] {app_id} 跳过({err})")
            continue
        try:
            app_name = parse_app_name(body)
            iaps = parse_iap(body)
        except Exception:
            skip += 1
            continue
        update_history(hist, region, app_id, app_name, today, iaps)
        ok += 1
        if i % 50 == 0:
            print(f"  ... {i}/{len(pool)} 已处理 {ok}，跳过 {skip}")
        time.sleep(delay)

    # ---- 产出闸门（防静默失败）：判定放在写盘之前 ----
    # 不通过就整班不落盘：meta.updated / collected_at 都不刷新，
    # iap-free 也不会被冲成空数组，check_seed_health.py 能据陈旧度报警。
    n = len(pool)
    if n == 0:
        print(f"::error::[{region}] 候选池为空（limit={limit}）："
              f"history-{region}.json 可能缺失或播种失败，本班不写盘")
        sys.exit(2)
    ratio = ok / n
    if ratio < min_ok_ratio:
        print(f"::error::[{region}] 产出闸门拦下：处理 {ok}/{n} = {ratio:.1%}，"
              f"低于下限 {min_ok_ratio:.0%}（跳过 {skip}）。疑似接口限流/页面改版，"
              f"本班不写盘以保留旧数据")
        sys.exit(2)
    if ratio < WARN_OK_RATIO:
        print(f"::warning::[{region}] 处理率偏低 {ok}/{n} = {ratio:.1%}"
              f"（跳过 {skip}），数据可能不全，请留意本班日志")

    hist["meta"].update({"updated": today, "pool_size": n,
                         "processed": ok, "skipped": skip,
                         "collected_at": datetime.now(timezone.utc)
                                         .strftime("%Y-%m-%dT%H:%M:%SZ")})
    save_json(f"iap-history-{region}.json", hist)
    events, current_free = detect_events(hist, region, today)
    events, current_free = enrich_events_itunes(region, events, current_free)  # 补评分富化+App本体价；无评分不收录
    save_json(f"iap-free-{region}.json",
              {"updated": today, "region": region, "count": len(events), "events": events})
    save_json(f"iap-current-free-{region}.json",
              {"updated": today, "region": region,
               "count": len(current_free), "items": current_free})
    # 30 天滚动归档（方案 3）：7 天窗口一过事件会从 iap-free 消失，
    # 这里把当期富化事件并入 iap-archive，供 generate.py 出「近 30 天精选」页。
    try:
        from iap_archive import update_archive
        update_archive(region, events, today)
    except Exception as e:
        print(f"[warn] 30 天归档更新失败（非致命，不阻断当期数据）: {e}")
    print(f"[*] 完成：处理 {ok}，跳过 {skip}")
    print(f"    当前免费内购 {len(current_free)}（含永久），真·限免事件 {len(events)}")
    print(f"    历史 iap-history-{region}.json 条目 {len(hist['items'])}")
    return events


def check_pool_capacity():
    """selftest 附加检查：监控"有 IAP 的 app 数"是否逼近播种班 limit（AGENTS.md 铁律 7 安全阀）。

    只读 data/iap-history-{region}.json，不改任何文件；仅打印告警，不使 selftest 失败。
    在 CI（GITHUB_ACTIONS=true）下用 ::warning::/::error:: 注解，便于在 Actions 日志里高亮。
    """
    gh = os.environ.get("GITHUB_ACTIONS") == "true"
    print("  -- 池规模容量检查（铁律 7 安全阀）--")
    for region in ("cn", "us"):
        fp = os.path.join(REPO, "data", f"iap-history-{region}.json")
        if not os.path.exists(fp):
            print(f"    [{region}] 未找到 iap-history，跳过容量检查")
            continue
        try:
            hist = json.load(open(fp, encoding="utf-8")).get("items", {})
        except Exception as e:
            print(f"    [{region}] 读 iap-history 失败，跳过（{e}）")
            continue
        iap_apps = {str(r.get("app_id")) for r in hist.values() if r.get("app_id")}
        n = len(iap_apps)
        headroom = SEED_LIMIT - n
        if n > SEED_LIMIT:
            msg = (f"[{region}] 有 IAP 的 app 数={n} 已超过播种班 limit={SEED_LIMIT}！"
                   f"播种班将裁掉变价较旧的 IAP-app，可能漏检限免。请按 AGENTS.md 铁律 7 调大 limit。")
            print(("::error::" if gh else "  [池规模-超限] ") + msg)
        elif headroom <= POOL_WARN_HEADROOM:
            msg = (f"[{region}] 有 IAP 的 app 数={n}，距播种班 limit={SEED_LIMIT} 仅剩 {headroom} 名额，"
                   f"已逼近安全阀。请准备按 AGENTS.md 铁律 7 调大 limit。")
            print(("::warning::" if gh else "  [池规模-临近] ") + msg)
        else:
            print(f"    [{region}] 有 IAP 的 app 数={n}，距 limit={SEED_LIMIT} 余量 {headroom}（安全）")


def selftest():
    fake = {"meta": {}, "items": {
        "123::礼包A": {"app_id": "123", "app_name": "测试游戏", "name": "礼包A",
            "region": "cn", "first_date": "2026-10-20", "first_price": "¥6.00",
            "last_date": "2026-10-22", "last_price": "免费", "last_change_date": "2026-10-22",
            "ever_paid": True, "last_paid_date": "2026-10-21", "free_since": "2026-10-22",
            "changes": {"2026-10-20": "¥6.00", "2026-10-22": "免费"}},
        "123::常驻免费": {"app_id": "123", "app_name": "测试游戏", "name": "常驻免费",
            "region": "cn", "first_date": "2026-10-20", "first_price": "免费",
            "last_date": "2026-10-22", "last_price": "免费", "last_change_date": "2026-10-20",
            "ever_paid": False, "last_paid_date": None, "free_since": None,
            "changes": {"2026-10-20": "免费"}},
    }}
    events, cur = detect_events(fake, "cn", "2026-10-22")
    assert any(e["iap"] == "礼包A" for e in events), "应检测到 礼包A 限免事件"
    assert not any(e["iap"] == "常驻免费" for e in events), "永久免费不应进事件"

    # 同日翻转（2026-12-02 A 修复）：changes[today] 被 0 覆盖，靠 same_day_paid 留证。
    same_day = {"meta": {}, "items": {
        "456::终身会员": {
            "app_id": "456", "app_name": "同日测试", "name": "终身会员",
            "region": "cn", "first_date": "2026-12-02", "first_price": "¥12.00",
            "last_date": "2026-12-02", "last_price": "¥0.00",
            "last_change_date": "2026-12-02", "ever_paid": True,
            "last_paid_date": "2026-12-02", "free_since": "2026-12-02",
            "changes": {"2026-12-02": "¥0.00"},
            "same_day_paid": [["2026-12-02", "¥12.00"]],
        },
        # 误报指纹：first_price 付费但 changes 全 0、无同日留证 → 仍必须拒绝
        "456::Yearly": {
            "app_id": "456", "app_name": "同日测试", "name": "Yearly",
            "region": "cn", "first_date": "2026-12-02", "first_price": "¥98.00",
            "last_date": "2026-12-02", "last_price": "¥0.00",
            "last_change_date": "2026-12-02", "ever_paid": True,
            "last_paid_date": "2026-12-02", "free_since": "2026-12-02",
            "changes": {"2026-12-02": "¥0.00"},
        },
    }}
    ev2, _ = detect_events(same_day, "cn", "2026-12-02")
    assert any(e["iap"] == "终身会员" and e["last_paid_price"] == "¥12.00"
               for e in ev2), "同日付费→免费应被识别，且原价取 same_day_paid"
    assert not any(e["iap"] == "Yearly" for e in ev2), "无付费轨迹的误报指纹仍须拒绝"

    # 端到端：update_history 先记付费、同日再记 0，应自动留下 same_day_paid
    h = {"meta": {}, "items": {}}
    update_history(h, "cn", "789", "同日采集", "2026-12-02", [("终身会员", "¥6.00")])
    update_history(h, "cn", "789", "同日采集", "2026-12-02", [("终身会员", "¥0.00")])
    assert h["items"]["789::终身会员"]["same_day_paid"] == [["2026-12-02", "¥6.00"]]
    ev3, _ = detect_events(h, "cn", "2026-12-02")
    assert any(e["app_id"] == "789" and e["last_paid_price"] == "¥6.00"
               for e in ev3), "采集器写入的同日留证应能进入事件流"

    check_pool_capacity()
    print("SELFTEST PASS：付费→免费被识别为限免事件；同日翻转留证生效；"
          "永久免费与无付费轨迹误报被正确排除。")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--region", choices=["cn", "us"], default="cn")
    ap.add_argument("--limit", type=int, default=2000)
    ap.add_argument("--delay", type=float, default=0.3)
    ap.add_argument("--min-ok-ratio", type=float, default=MIN_OK_RATIO,
                    help=f"产出闸门：本班处理率低于此值则不写盘并 exit 2（默认 {MIN_OK_RATIO}）")
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()
    if args.selftest:
        selftest()
        return
    run(args.region, args.limit, args.delay, args.min_ok_ratio)


if __name__ == "__main__":
    main()
