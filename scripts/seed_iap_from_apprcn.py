#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
从「反斗限免」(apprcn) 拉取「内购限免」清单，bootstrap 进 IAP 监控库（P2 配套种子器）
===================================================================================

设计原则（2026-10-22 用户拍板）
------------------------------
**只保留「限时内购免费」（有 became_free 促销证据 + 当前确实免费）。**
任何「一直免费 / 永久免费」的内购都不符合要求，一律不注入、不展示。

反斗限免 API（monitor-appstore.apprcn.com/api/v1/snapshot）自带两个金矿字段：
  - iap[]        : 当前正在搞「内购限免」的 App（全局 76 个，每条含 regions[].items[]
                  内购名 / 现价 / free 标志）。这是「哪个 App 的哪个内购现在免费」的权威源。
  - iap_alerts[] : 历史上「iap_became_free」告警（含 created_at + old_price→0 跳变证据），
                  能明确区分「促销限免（曾付费）」与「永久免费（噪声）」。

注意：iap[] 与 iap_alerts[] 都是**全局列表**（与请求时的 region 参数无关），需按子字段
      region 自行过滤。

本脚本做什么（D 架构，2026-10-23 起）
------------------------------------
1. 拉取 cn / us 两份 snapshot（带重试；可用 --cache-dir 复用本地缓存避免重复请求）。
2. 从 iap[] 抽取各 region「当前 free=True」的内购项，从 iap_alerts[] 抽取 became_free
   告警 → 促销限免证据（含原价锚点）。
3. bootstrap 进 data/iap-history-{region}.json（**只注入限时项**，manifest 管理自有键）：
   - 仅当某 (app_id, 内购名) 同时命中「当前 free」与「became_free 证据」才注入/合并；
     ever_paid=True、free_since=告警日、原价（有则显示，无则标「—」）。
   - 未命中 became_free 的「当前免费」内购 → 视为永久免费噪声，**一律跳过不注入**。
   - 反斗用合成条目「限时内购限免」标记正在促销的 App（不是真实内购名）：这类条目
     不写入 iap-history；其告警只作 App 级促销信号，匹配该 App 当前免费的真实内购。
     告警缺原价时，用自家 iap-history 里观测到的历史付费价补证（2026-12-29）；
     两者都缺时，把 became_free 告警日写入 became_free_dates，由采集器作为
     「曾付费→0」的独立证据采信（不伪造原价）。
   - 无评分（rating<=0）的 App 一律不收录（与本体限免规则一致，需先 iTunes lookup）。
   - **合并而非重建（2026-12-24 B 修复）**：不再删除 manifest 旧键，也不清空
     ever_paid=False 记录；命中条目走 _merge_seed_record 合并，保留采集器观测到的
     changes / same_day_paid / free_since / 原价，只补本轮 became_free 证据与今日价格。
   - **日期统一北京日（2026-12-24 B 修复）**：播种日与告警日都按 UTC+8 切日，与
     采集器一致；告警日==今日且今日已 0 价时，付费价自动落 same_day_paid 留证，
     不再被 changes[今日] 覆盖。
4. 把 became_free 涉及的 app_id 注入 data/history-{region}.json 监控池（幂等），
   让 iap_collector 后续持续跟踪促销结束、捕获「恢复原价」。

不再做的事（已移交，单一写入方原则）
----------------------------------
- iap-free / iap-current-free JSON 与事件判定 → iap_collector 独写；
- IAP 独立页生成 / 过期清理 / sitemap → generate.py 独写（每 6h 班次，全站唯一写页人）。
2026-12-29 起本脚本每班（4 次/天）在采集器之前运行（原仅 06:00 北京班）：反斗告警
多在白天产生，只等次日 06:00 播种会让新事件晚最多 24h 进事件流、白白消耗 7 天新鲜期；
本班播种后紧随其后的 iap_collector 即可判定事件、generate 即可出页。

安全
----
- 不覆盖 P1 iap_collector 真实爬取的数据（仅清理 ever_paid=False 噪声 + 管理自有键）。
- 全程不爬 Apple 商品页（apprcn 已给足双区数据；iTunes lookup 无地域限制）。

用法
----
  python3 seed_iap_from_apprcn.py                 # 双区播种（cn+us）
  python3 seed_iap_from_apprcn.py --regions cn    # 仅 cn
  python3 seed_iap_from_apprcn.py --cache-dir /tmp # 复用 /tmp/apprcn_{region}.json
  python3 seed_iap_from_apprcn.py --dry-run        # 只打印，不写文件
"""
import sys
import os
import json
import time
import datetime
import argparse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
DATA_DIR = os.path.join(REPO, "data")
sys.path.insert(0, HERE)

from iap_collector import (save_json, record_price_change,  # noqa: E402
                           _is_paid_price, _last_paid_price)
from iap_probe import is_trial_iap, is_free  # noqa: E402
from seed_from_apprcn import seed_entry  # noqa: E402

# 反斗限免在 iap[] / iap_alerts[] 里用「限时内购限免」这一合成条目表示「该 App 正在搞
# 内购限免」，它不是 App Store 上真实存在的内购名（我们爬商品页永远看不到它）。
# 2026-12-29 起：不把它当内购键入库（否则 iap-history 会留下一堆名为「限时内购限免」的
# 假条目）；它的告警只作 App 级促销信号（key="__app__"），用于给该 App 真实免费内购
# 提供告警日期；缺原价时再用自家 iap-history 的历史付费价补证。
PLACEHOLDER_IAP_NAME = "限时内购限免"
APP_LEVEL_ALERT = "__app__"


def is_placeholder_iap(name):
    return (name or "").strip() == PLACEHOLDER_IAP_NAME

# 2026-12-24 B 修复：日期口径与采集器统一为北京时间（UTC+8）。
# 此前用 UTC 日：北京 06:00 播种班对应 UTC 前一天，而采集器用北京日；一旦
# became_free 告警日与播种日撞在同一天，changes 以日期为键会互相覆盖，付费价
# 被 0 冲掉（真限免被付费轨迹校验误杀）。同时告警日期也按北京日切，保证
# free_since / 已免费天数与采集器一致。
BJ_TZ = datetime.timezone(datetime.timedelta(hours=8))


def bj_today():
    return datetime.datetime.now(BJ_TZ).date()

SNAPSHOT_URL = "https://monitor-appstore.apprcn.com/api/v1/snapshot?region={region}&type=free"
ITUNES_LOOKUP = "https://itunes.apple.com/lookup?id={ids}&country={region}&limit=200"
UA = "Mozilla/5.0 (compatible; AppFreebieBot/1.0; +https://appstore.nickyam.com)"
MANIFEST_PATH = os.path.join(DATA_DIR, ".seed_iap_apprcn_manifest.json")


def http_get_json(url, timeout=60):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def esc_html(s):
    return (s or "").replace("&", "&amp;").replace("<", "&lt;") \
                      .replace(">", "&gt;").replace('"', "&quot;")


def fetch_snapshot(region, cache_dir=None):
    cache = os.path.join(cache_dir, f"apprcn_{region}.json") if cache_dir else None
    if cache and os.path.exists(cache):
        try:
            return json.load(open(cache, encoding="utf-8"))
        except Exception:
            pass
    last_err = None
    for attempt in range(5):
        try:
            data = http_get_json(SNAPSHOT_URL.format(region=region))
            if data.get("ok"):
                return data
        except Exception as e:
            last_err = e
        time.sleep(3 + attempt * 2)
    raise RuntimeError("snapshot(%s) 拉取失败: %s" % (region, last_err))


def ts_to_date(ts):
    """告警时间戳 → 北京日（与采集器翻日口径一致，不能用 UTC）。"""
    try:
        return datetime.datetime.fromtimestamp(int(ts), BJ_TZ).strftime("%Y-%m-%d")
    except Exception:
        return bj_today().isoformat()


def collect_current_free(data, region):
    """从 iap[] 抽取本 region 当前 free=True 的内购项。返回 list of dict。"""
    out = []
    for app in (data.get("iap") or []):
        aid = str(app.get("app_id"))
        app_name = app.get("name") or ""
        for r in (app.get("regions") or []):
            if r.get("region") != region:
                continue
            for it in (r.get("items") or []):
                if not it.get("free"):
                    continue
                if is_trial_iap(it.get("name") or ""):
                    continue                      # 试用/试玩/体验版等只是免费试用，不算内购限免
                if is_placeholder_iap(it.get("name") or ""):
                    continue                      # 反斗合成的占位条目，不是真实内购
                out.append({
                    "app_id": aid,
                    "app_name": app_name,
                    "iap_name": it.get("name") or "",
                    "price_text": it.get("price_text") or "免费",
                    "base_price": app.get("base_price"),
                })
    return out


def collect_became_free(data, region):
    """从 iap_alerts[] 抽取本 region 的 became_free 告警。返回 {app_id: {name_lower: {...}}}。"""
    m = {}
    for a in (data.get("iap_alerts") or []):
        if a.get("kind") != "iap_became_free":
            continue
        if a.get("region") != region:
            continue
        aid = str(a.get("app_id"))
        raw_name = (a.get("item_name") or "").strip()
        # 占位告警（item_name=「限时内购限免」，old_price_text 常为空）只作 App 级促销信号，
        # 匹配该 App 下所有「当前免费的真实内购」；真实告警仍按内购名精确匹配。
        name = APP_LEVEL_ALERT if is_placeholder_iap(raw_name) else raw_name.lower()
        rec = {
            "date": ts_to_date(a.get("created_at")),
            "old_price_text": a.get("old_price_text"),
        }
        # iap_alerts 按时间倒序（最新在前）：同一 (app, 内购) 多次转免时保留最新一条，
        # 此前无条件覆盖会让最老的一条胜出，free_since 被写成上一轮促销的日期。
        app_map = m.setdefault(aid, {})
        prev = app_map.get(name)
        if prev is None or rec["date"] >= prev["date"]:
            app_map[name] = rec
    return m


def collect_active_iap_ids(data, region):
    """iap[] 中本 region 当前有内购促销的 app_id 集合（双驱动候选集，B 方案）。

    2026-10-25 用户拍板：反斗 cn 区 48 条 became_free 告警中 47 条 App 不在
    榜单池——内购限免主力是榜外小工具/相机类 App，光靠 became_free 注入不够，
    把当前所有内购活跃 App 一并注入监控池，采集器持续跟踪其 IAP 价格变化
    （价格仍由我们自己爬、事件仍由我们自己的规则判定，只是候选集对路）。
    """
    ids = set()
    for app in (data.get("iap") or []):
        regions = [r.get("region") for r in (app.get("regions") or [])]
        if region not in regions:
            continue
        aid = str(app.get("app_id") or "")
        if aid:
            ids.add(aid)
    return ids


def pick_alert(became, aid, iap_name):
    """为某 (app_id, iap) 选一个 became_free 证据。优先精确名匹配；否则若 App 仅一条告警则复用。"""
    app_map = became.get(aid)
    if not app_map:
        return None
    exact = app_map.get(iap_name.strip().lower())
    if exact:
        return exact
    if APP_LEVEL_ALERT in app_map:
        return app_map[APP_LEVEL_ALERT]
    if len(app_map) == 1:
        return next(iter(app_map.values()))
    return None


def load_manifest():
    if os.path.exists(MANIFEST_PATH):
        try:
            return json.load(open(MANIFEST_PATH, encoding="utf-8"))
        except Exception:
            pass
    return {}


def save_manifest(m):
    os.makedirs(DATA_DIR, exist_ok=True)
    json.dump(m, open(MANIFEST_PATH, "w", encoding="utf-8"), ensure_ascii=False,
              separators=(",", ":"))


def _utc_now_iso():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _write_seed_meta(region, **fields):
    """往 data/iap-history-{region}.json 的 meta 写播种健康字段（A 方案：防静默失败）。

    心跳落在 iap-history meta：该文件由采集器每班刷新但只动 updated/pool_size 等
    字段，seed_* 字段会被保留；文件每日被 CI 提交，陈旧状态在 git 历史里也可见。
    """
    p = os.path.join(DATA_DIR, f"iap-history-{region}.json")
    hist = {"meta": {"region": region, "version": 1}, "items": {}}
    if os.path.exists(p):
        try:
            hist = json.load(open(p, encoding="utf-8"))
        except Exception:
            pass
    hist.setdefault("meta", {})["region"] = region
    hist["meta"].update(fields)
    try:
        save_json(f"iap-history-{region}.json", hist)
    except Exception as e:
        print(f"[warn] 写 seed 健康字段失败: {e}")


def mark_seed_ok(region):
    _write_seed_meta(region, seed_last_ok=_utc_now_iso(), seed_last_error="")


def mark_seed_fail(region, err):
    _write_seed_meta(region, seed_last_fail=_utc_now_iso(),
                     seed_last_error=str(err)[:200])


def _add_paid_evidence(rec, date, price):
    """把告警原价补记到 date 日：该日已是 0 价（同日碰撞）则进 same_day_paid 留证。"""
    changes = rec.setdefault("changes", {})
    if date in changes and is_free(changes[date]):
        trace = rec.setdefault("same_day_paid", [])
        entry = [date, price]
        if entry not in trace:
            trace.append(entry)
    else:
        record_price_change(rec, date, price)


def _add_alert_evidence(rec, date):
    """记录反斗 became_free 告警日，作为「曾付费 → 0」的独立信号（不伪造原价）。

    2026-12-29 用户拍板：反斗 iap_became_free 按定义是价格从付费跳到 0 的告警，
    即使告警没带 old_price_text、自家采集器也没观测到付费价，也应承认这轮促销
    是「付费 → 免费」而非永久免费；具体原价未知时留空，前端不显示「省 ¥X」。
    只保留近 30 天告警日，避免历史文件无限膨胀。
    """
    trace = rec.setdefault("became_free_dates", [])
    if date not in trace:
        trace.append(date)
    cutoff = (bj_today() - datetime.timedelta(days=30)).isoformat()
    rec["became_free_dates"] = sorted(d for d in trace if d >= cutoff)


def _merge_seed_record(existing, cf, alert, region, today, first_price,
                       paid_from_alert=True):
    """把反斗「当前免费 + became_free 告警」合并进 iap-history 单条记录。

    2026-12-24 B 修复：不再「整键删除后重建」。既有记录（采集器观测到的 changes /
    same_day_paid / free_since / 原价）全部保留并合并，只补本轮告警证据与今日价格：
      · 告警带有效原价（如 ¥12.00）→ 记到告警日；若告警日==今天且今日已是 0 价，
        走 record_price_change 自动落到 same_day_paid，不再被 0 覆盖。
      · 告警原价缺失（"—"）→ 优先用自家 iap-history 的历史付费价补证（2026-12-29）；
        两者都没有则不伪造付费价，等采集器观测。
      · free_since 原本就有且仍是同一轮促销 → 保留（不会每天重播重置成今天）。
    paid_from_alert=False 表示 first_price 来自自家历史（非本轮告警）：只补
    first_price / 不重复写付费证据、不用告警日覆盖已知付费日、不凭它重置 free_since。
    """
    aid = cf["app_id"]
    iap_name = cf["iap_name"]
    price = cf["price_text"]
    alert_date = alert["date"]
    if alert_date > today:
        alert_date = today
    paid_valid = _is_paid_price(first_price)
    add_evidence = paid_valid and paid_from_alert

    if existing is None:
        rec = {
            "app_id": aid, "app_name": cf["app_name"], "name": iap_name,
            "region": region, "first_date": alert_date, "first_price": first_price,
            "last_date": today, "last_price": price, "last_change_date": today,
            "ever_paid": True, "last_paid_date": alert_date, "free_since": alert_date,
            "changes": {}, "source": "apprcn",
        }
        if add_evidence:
            _add_paid_evidence(rec, alert_date, first_price)
        _add_alert_evidence(rec, alert_date)
        record_price_change(rec, today, price)
        return rec

    rec = existing
    if cf.get("app_name") and not rec.get("app_name"):
        rec["app_name"] = cf["app_name"]
    rec.setdefault("changes", {})
    if add_evidence:
        _add_paid_evidence(rec, alert_date, first_price)
    _add_alert_evidence(rec, alert_date)
    old_price = rec.get("last_price")
    was_free = is_free(old_price or "")
    old_free_since = rec.get("free_since")
    # 仅变价日写 changes（与采集器「changes 仅记变价日」口径一致，避免每天重播膨胀）；
    # 同日先付费后免费的告警必须补记今日 0 价，把付费价挤进 same_day_paid 留证。
    if old_price != price or (add_evidence and alert_date == today):
        record_price_change(rec, today, price)
    if old_price != price:
        rec["last_change_date"] = today
    rec["last_date"] = today
    rec["last_price"] = price
    rec["ever_paid"] = True
    # 同一轮促销保留原起点；仅当出现更新的 became_free 告警（新一轮促销）才重置。
    if was_free and old_free_since and not (
            add_evidence and alert_date > old_free_since):
        rec["free_since"] = old_free_since
    else:
        rec["free_since"] = alert_date
    if not rec.get("first_price") or rec["first_price"] == "—":
        rec["first_price"] = first_price
    lpd = rec.get("last_paid_date")
    if paid_from_alert:
        rec["last_paid_date"] = max(filter(None, [lpd, alert_date])) if (lpd or alert_date) else None
    else:
        # 付费价来自自家历史：保留已知付费日，不被本轮告警日覆盖
        rec["last_paid_date"] = lpd or alert_date
    if not rec.get("source"):
        rec["source"] = "apprcn"
    return rec


def bootstrap_iap_history(region, current_free, became, today, manifest, appmeta=None):
    """只注入/合并「当前免费 + became_free 证据」的限时内购；不再删除任何既有记录。

    无评分（rating<=0）的 App 一律不收录——与本体限免「无评分不收录」规则一致
    （2026-10-23 用户拍板）。appmeta 由 iTunes lookup 提供，缺省时不过滤（兼容旧调用）。

    2026-12-24 B 修复：不再删除 manifest 里的旧键，也不再在首轮清空 ever_paid=False
    记录；所有命中条目走 _merge_seed_record 合并，保留采集器写下的价格历史与付费
    证据（此前每次播种先删后建，会把 changes/same_day_paid 整段冲掉）。

    返回 (hist, added, manifest, skipped_unrated)。
    """
    appmeta = appmeta or {}
    hist_path = os.path.join(DATA_DIR, f"iap-history-{region}.json")
    hist = {"meta": {"region": region, "version": 1}, "items": {}}
    if os.path.exists(hist_path):
        try:
            hist = json.load(open(hist_path, encoding="utf-8"))
        except Exception:
            pass
    hist.setdefault("items", {})
    items = hist["items"]

    # 注入/合并当前限时项（仅 became_free 命中 + 有评分）
    new_keys = []
    added = 0
    skipped_unrated = 0
    for cf in current_free:
        aid = cf["app_id"]
        iap_name = cf["iap_name"]
        if is_placeholder_iap(iap_name):
            continue  # 占位条目不是真实内购（collect_current_free 已滤，这里兜底）
        key = f"{aid}::{iap_name}"
        alert = pick_alert(became, aid, iap_name)
        if not alert:
            continue  # 无促销证据 → 视为永久免费，跳过
        if (appmeta.get(aid, {}).get("rating") or 0) <= 0:
            skipped_unrated += 1   # 无评分不收录（与本体限免规则一致）
            continue
        old = alert["old_price_text"]
        first_price = old if old else "—"  # 无原价锚点：用 — 表示原价未知
        existing = items.get(key)
        paid_from_alert = _is_paid_price(first_price)
        if not paid_from_alert and existing is not None:
            # 告警缺原价（含反斗占位告警）：用自家 iap-history 观测到的历史付费价补证，
            # 否则 ever_paid=True 却无付费轨迹，会被 detect_events 的付费轨迹校验拒绝。
            hist_paid = _last_paid_price(existing)
            if _is_paid_price(hist_paid):
                first_price = hist_paid
        items[key] = _merge_seed_record(
            existing, cf, alert, region, today, first_price,
            paid_from_alert=paid_from_alert)
        new_keys.append(key)
        added += 1

    hist["meta"].update({"updated": today, "seeded_from": "apprcn",
                         "seed_added": added, "seed_total": len(items)})
    manifest[region] = new_keys
    return hist, added, manifest, skipped_unrated


def seed_pool(region, became, today, extra_ids=None):
    """把 became_free + 内购活跃(iap[]) 的 app_id 注入 history-{region}.json 监控池（幂等）。

    extra_ids：collect_active_iap_ids 产出的内购活跃 App 集合（B 方案，2026-10-25）。
    返回 (hist, hist_path, added_became, added_active)。
    """
    hist_path = os.path.join(DATA_DIR, f"history-{region}.json")
    hist = {}
    if os.path.exists(hist_path):
        try:
            hist = json.load(open(hist_path, encoding="utf-8"))
        except Exception:
            hist = {}
    added_became = 0
    for aid in became:  # became 的 keys 即 app_id（字符串）
        if aid in hist:
            continue
        hist[aid] = seed_entry(0.0, today, today - datetime.timedelta(days=1))
        hist[aid]["ec"] = False   # 主应用价格未知：不谎称"曾收费"（防误入本体限免；
        added_became += 1          # 观测到付费价后 update_history 会自动自愈为 True）
    added_active = 0
    for aid in sorted(extra_ids or []):
        aid = str(aid)
        if aid and aid not in hist:
            hist[aid] = seed_entry(0.0, today, today - datetime.timedelta(days=1))
            hist[aid]["ec"] = False  # 同上：IAP 注入 ≠ 本体曾收费
            added_active += 1

    # 可达性保证：采集器 load_pool 按字典序取前 limit(2000)，池尾注入可能永远
    # 轮不到复查。每次把「热点集」（became_free + 内购活跃）重排到池前部。
    hot = [str(a) for a in became if str(a) in hist]
    for aid in sorted(extra_ids or []):
        aid = str(aid)
        if aid in hist and aid not in hot:
            hot.append(aid)
    if hot:
        # ec 自愈（2026-10-26 补）：旧代码注入的假 ec=True（主应用价格未知却声称
        # "曾收费"）会把"主应用从未收费"的 App 误列进本体限免（显示 免费→免费）。
        # 判据：无任何价格证据（mx=0 且 anchor=0）→ ec 重置 False；有真实价格
        # 历史的条目不动（update_history 观测到付费价也会自动置 True）。
        healed = 0
        for aid in hot:
            e = hist.get(aid) or {}
            if e.get("ec") and not (e.get("mx") or 0) and not (e.get("anchor") or 0):
                e["ec"] = False
                healed += 1
        if healed:
            print(f"[history-{region}] ec 自愈：{healed} 个无价格证据的注入条目重置 ec=False")
        reordered = {aid: hist[aid] for aid in hot}
        for k, v in hist.items():
            if k not in reordered:
                reordered[k] = v
        hist = reordered
    return hist, hist_path, added_became, added_active


def lookup_apps(region, app_ids):
    """iTunes lookup 批量补 App 元数据（图标/开发者/分类/评分/官方链接）。

    iTunes API 无地域跳转（与 apps.apple.com 商品页不同），本地双区均可直查。
    返回 {app_id: {name, dev, genre, rating, icon, url}}。
    """
    meta = {}
    ids = sorted(app_ids)
    for i in range(0, len(ids), 100):
        batch = ids[i:i + 100]
        url = ITUNES_LOOKUP.format(ids=",".join(batch), region=region)
        try:
            data = http_get_json(url, timeout=30)
        except Exception as e:
            print(f"[warn] iTunes lookup({region}, {len(batch)} ids) 失败: {e}")
            continue
        for r in (data.get("results") or []):
            aid = str(r.get("trackId") or "")
            if not aid:
                continue
            g = r.get("genres")
            genre = g[0] if isinstance(g, list) and g else (r.get("primaryGenreName", "") or "")
            meta[aid] = {
                "name": r.get("trackName") or "",
                "dev": r.get("artistName") or "",
                "genre": genre,
                "rating": r.get("averageUserRating") or 0,
                "icon": r.get("artworkUrl512") or r.get("artworkUrl100") or "",
                "url": r.get("trackViewUrl") or "",
            }
        time.sleep(1)
    return meta


def main():
    ap = argparse.ArgumentParser(
        description="从反斗限免播种「限时」内购 IAP history（D 架构：只播种，不写页）")
    ap.add_argument("--regions", default="cn,us", help="逗号分隔，默认 cn,us")
    ap.add_argument("--cache-dir", default="", help="复用本地 snapshot 缓存目录")
    ap.add_argument("--dry-run", action="store_true", help="只打印，不写文件")
    args = ap.parse_args()
    regions = [r.strip() for r in args.regions.split(",") if r.strip()]

    today = bj_today()
    today_str = today.isoformat()
    manifest = load_manifest()
    failures = []

    for region in regions:
        print(f"\n=== region={region} ===")
        try:
            data = fetch_snapshot(region, args.cache_dir or None)
        except Exception as e:
            # A 方案：拉取失败必须留痕（seed_last_fail），否则 continue-on-error 会静默吞掉
            print(f"[error] snapshot({region}) 拉取失败: {e}")
            mark_seed_fail(region, e)
            failures.append(region)
            continue
        current_free = collect_current_free(data, region)
        became = collect_became_free(data, region)
        active_ids = collect_active_iap_ids(data, region)  # B 方案：内购活跃候选集
        n_became = sum(len(v) for v in became.values())
        print(f"[info] 当前免费内购项: {len(current_free)} | became_free 告警: {n_became} "
              f"| 内购活跃 App: {len(active_ids)}")

        # 先 lookup 拿评分（无评分 App 不收录，需在注入前知道评分）
        appmeta = lookup_apps(region,
                              {cf["app_id"] for cf in current_free} | set(became.keys()))

        hist, added, manifest, skipped_unrated = bootstrap_iap_history(
            region, current_free, became, today_str, manifest, appmeta)
        if not args.dry_run:
            save_json(f"iap-history-{region}.json", hist)
            mark_seed_ok(region)  # A 方案：成功心跳（dry-run 不写）
        print(f"[iap-history-{region}] 新增限时 {added}（无评分跳过 {skipped_unrated}），"
              f"现有 {len(hist['items'])} 条（仅限时）")

        # 注入监控池（became_free + 内购活跃 App，幂等）
        pooled, hist_path, padd_became, padd_active = seed_pool(
            region, became, today, extra_ids=active_ids)
        if not args.dry_run:
            os.makedirs(DATA_DIR, exist_ok=True)
            json.dump(pooled, open(hist_path, "w", encoding="utf-8"),
                      ensure_ascii=False, separators=(",", ":"))
        print(f"[history-{region}] 监控池新增 App: became_free {padd_became} + "
              f"内购活跃 {padd_active}（池总量 {len(pooled)}）")

    if failures:
        # 工作流该步骤带 continue-on-error，此处 exit 1 仅作标记；
        # 真正的报警由后续 check_seed_health.py 步骤完成（防静默失败）。
        print(f"\n[error] 以下 region 播种失败: {failures}")
        sys.exit(1)

    if not args.dry_run:
        save_manifest(manifest)
        print(f"\n[manifest] 已更新 {MANIFEST_PATH}")
        print("[info] 本班内 iap_collector 判定事件、generate 出页（每班播种后即生效）")
    else:
        print("\n[dry-run] 未写任何文件")


if __name__ == "__main__":
    main()
