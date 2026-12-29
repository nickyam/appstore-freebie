#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""近 30 天内购限免滚动归档 + 精选口径（与首页前端同口径）。

背景
----
iap_collector 产出的 data/iap-free-{region}.json 只保留「连续免费 ≤7 天」的事件；
7 天窗口一过，事件会从该文件消失，首页当天的内购板块很快只剩 1~2 张卡。
本模块把每班富化后的事件按 (app_id, iap) 合并进 data/iap-archive-{region}.json，
滚动保留 30 天，供 generate.py 生成「近 30 天内购限免精选」静态页。

写盘边界
--------
常规班次：仅由 iap_collector.run() 在写完 iap-free 之后调用 update_archive()，
保持「采集器独写数据、generate 独写页面」的单一写入方原则。
冷启动：--backfill 从 git 历史回溯近 30 天的 iap-free 快照一次性回填，只手工跑一次。

精选口径（与 assets/js/app.js 的 iapIsFeatured / iapScore 保持一致）
------------------------------------------------------------------
· 原价折人民币（美区 ×7.2）≥¥50 且评分 ≥4.0；或评分 ≥4.3 且 ≥50 人评价。
· 价值分 = 原价(÷2, 35 封顶) + 评分(3.5~5.0→0~20) + 评分人数(对数, 5000→25)
           + 终身/买断(15) + 新鲜度(今日 +6 / 2 天内 +3)。
"""
import argparse
import datetime
import json
import math
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
DATA_DIR = os.path.join(REPO, "data")

ARCHIVE_WINDOW = 30
USD_CNY = 7.2
LIFETIME_RE = re.compile(r"终身|永久|lifetime|forever|unlock all|解锁全部|买断", re.I)
SUB_RE = re.compile(r"月订阅|年订阅|周订阅|monthly|annual|yearly|weekly|subscription", re.I)
NUM_RE = re.compile(r"([0-9]+(?:\.[0-9]+)?)")

# 归档记录中需要从当期富化事件刷新的字段（非空才覆盖）
ENRICH_FIELDS = ("app_name", "icon", "dev", "genre", "app_price", "url", "page")


def bj_today():
    return (datetime.datetime.now(datetime.timezone.utc) +
            datetime.timedelta(hours=8)).strftime("%Y-%m-%d")


def archive_path(region):
    return os.path.join(DATA_DIR, f"iap-archive-{region}.json")


def free_path(region):
    return os.path.join(DATA_DIR, f"iap-free-{region}.json")


def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def save_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, path)


def parse_price_cny(s, region):
    if not s:
        return 0.0
    m = NUM_RE.search(str(s))
    if not m:
        return 0.0
    v = float(m.group(1))
    return v * USD_CNY if region == "us" else v


def is_lifetime(iap_name):
    s = iap_name or ""
    if SUB_RE.search(s):
        return False
    return bool(LIFETIME_RE.search(s))


def is_featured(item, region):
    orig = parse_price_cny(item.get("last_paid_price"), region)
    rating = item.get("rating") or 0
    rc = item.get("rating_count") or 0
    return (rating >= 4.3 and rc >= 50) or (orig >= 50 and rating >= 4.0)


def value_score(item, region, today):
    """与前端 iapScore 同口径（新鲜度按 free_since 计算）。"""
    orig = parse_price_cny(item.get("last_paid_price"), region)
    price_score = min(orig / 2, 35)
    rating = item.get("rating") or 0
    rating_score = max(0.0, min((rating - 3.5) / 1.3, 1.0)) * 20
    rc = item.get("rating_count") or 0
    count_score = max(0.0, min(math.log(max(rc, 1)) / math.log(5000), 1.0)) * 25
    life_score = 15 if is_lifetime(item.get("iap") or "") else 0
    try:
        days = (datetime.datetime.strptime(today, "%Y-%m-%d") -
                datetime.datetime.strptime(item["free_since"], "%Y-%m-%d")).days
    except Exception:
        days = 999
    fresh = 6 if days == 0 else (3 if days <= 2 else 0)
    return price_score + rating_score + count_score + life_score + fresh


def _days_between(a, b):
    try:
        return (datetime.datetime.strptime(b, "%Y-%m-%d") -
                datetime.datetime.strptime(a, "%Y-%m-%d")).days
    except Exception:
        return 9999


def merge_events(region, events, today, existing=None, seen_date=None):
    """把当期富化事件并入归档，按 (app_id, iap) 去重并裁剪到 30 天窗口。"""
    seen_date = seen_date or today
    items = {}
    for rec in (existing or {}).get("items", []):
        key = f"{rec.get('app_id')}::{rec.get('iap')}"
        items[key] = dict(rec)

    for ev in (events or []):
        aid = str(ev.get("app_id") or "")
        iap = (ev.get("iap") or "").strip()
        fs = ev.get("free_since")
        if not aid or not iap or not fs or ev.get("permanent_free"):
            continue
        key = f"{aid}::{iap}"
        rec = items.get(key)
        if rec is None:
            rec = {
                "app_id": aid, "iap": iap, "free_since": fs,
                "first_seen": seen_date, "last_seen": seen_date,
            }
            items[key] = rec
        else:
            rec["first_seen"] = min(rec.get("first_seen") or seen_date, seen_date)
            rec["last_seen"] = max(rec.get("last_seen") or seen_date, seen_date)
            # 同一轮促销保留较早起点；新一轮促销（free_since 更晚）由事件本身带入
            if fs < rec.get("free_since", fs):
                rec["free_since"] = fs
        # 原价：优先非空非「—」的新值
        orig = ev.get("last_paid_price")
        if orig and orig != "—":
            rec["last_paid_price"] = orig
        elif not rec.get("last_paid_price"):
            rec["last_paid_price"] = "—"
        for k in ENRICH_FIELDS:
            v = ev.get(k)
            if v and (k not in ("rating", "rating_count") or v > 0):
                rec[k] = v
        for k in ("rating", "rating_count"):
            if ev.get(k) is not None:
                rec[k] = ev[k]

    cutoff = (datetime.datetime.strptime(today, "%Y-%m-%d") -
              datetime.timedelta(days=ARCHIVE_WINDOW)).strftime("%Y-%m-%d")
    kept = []
    for rec in items.values():
        anchor = max(rec.get("last_seen") or "", rec.get("free_since") or "")
        if anchor < cutoff:
            continue
        kept.append(rec)
    # 稳定排序：优先级从低到高 = 名称 → 最近出现日 → 价值分
    kept.sort(key=lambda r: r.get("app_name") or "")
    kept.sort(key=lambda r: r.get("last_seen") or "", reverse=True)
    kept.sort(key=lambda r: -value_score(r, region, today))
    return {
        "updated": today, "region": region, "window_days": ARCHIVE_WINDOW,
        "count": len(kept), "items": kept,
    }


def update_archive(region, events=None, today=None):
    """合并当期 iap-free 事件并写盘；返回归档 dict。"""
    today = today or bj_today()
    if events is None:
        cur = load_json(free_path(region), {}) or {}
        events = cur.get("events") or []
        seen_date = cur.get("updated") or today
    else:
        seen_date = today
    existing = load_json(archive_path(region), {})
    data = merge_events(region, events, today, existing=existing, seen_date=seen_date)
    save_json(archive_path(region), data)
    print(f"[info] 内购归档 {region}：合并 {len(events or [])} 条事件，"
          f"近 {ARCHIVE_WINDOW} 天累计 {data['count']} 条")
    return data


def backfill_from_git(region, today=None):
    """从 git 历史回溯近 30 天的 iap-free 快照，一次性冷启动归档。"""
    today = today or bj_today()
    cutoff = (datetime.datetime.strptime(today, "%Y-%m-%d") -
              datetime.timedelta(days=ARCHIVE_WINDOW)).strftime("%Y-%m-%d")
    rel = f"data/iap-free-{region}.json"
    try:
        out = subprocess.check_output(
            ["git", "log", f"--since={cutoff}", "--format=%H", "--", rel],
            cwd=REPO, stderr=subprocess.DEVNULL).decode()
    except Exception as e:
        print(f"[warn] git log 读取失败：{e}")
        return None
    commits = [c for c in out.split() if c]
    print(f"[*] 回溯 {region}：{len(commits)} 个提交涉及 {rel}")
    existing = load_json(archive_path(region), {})
    merged = existing
    for c in reversed(commits):  # 旧 → 新，保证富化字段以最新为准
        try:
            raw = subprocess.check_output(
                ["git", "show", f"{c}:{rel}"], cwd=REPO, stderr=subprocess.DEVNULL)
            d = json.loads(raw.decode("utf-8"))
        except Exception:
            continue
        seen = d.get("updated") or today
        merged = merge_events(region, d.get("events") or [], today,
                              existing=merged, seen_date=seen)
    # 最后再并入当前磁盘 iap-free，避免遗漏未提交或最新一轮
    cur = load_json(free_path(region), {}) or {}
    merged = merge_events(region, cur.get("events") or [], today,
                          existing=merged, seen_date=cur.get("updated") or today)
    save_json(archive_path(region), merged)
    print(f"[ok] 回填完成 {region}：近 {ARCHIVE_WINDOW} 天 {merged['count']} 条，"
          f"其中精选 {len(select_featured(region, merged, today))} 条")
    return merged


def select_featured(region, archive=None, today=None):
    today = today or bj_today()
    archive = archive if archive is not None else load_json(archive_path(region), {})
    items = [r for r in (archive or {}).get("items", []) if is_featured(r, region)]
    items.sort(key=lambda r: (-value_score(r, region, today), r.get("app_name") or ""))
    return items


def main():
    ap = argparse.ArgumentParser(description="内购限免 30 天滚动归档")
    ap.add_argument("--backfill", action="store_true", help="从 git 历史回溯 30 天冷启动回填")
    ap.add_argument("--region", choices=["cn", "us"], help="只处理指定区（默认两区）")
    ap.add_argument("--today", default=None, help="指定基准日期 YYYY-MM-DD（测试用）")
    args = ap.parse_args()
    for region in ([args.region] if args.region else ["cn", "us"]):
        if args.backfill:
            backfill_from_git(region, args.today)
        else:
            update_archive(region, today=args.today)


if __name__ == "__main__":
    main()
