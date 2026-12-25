# -*- coding: utf-8 -*-
"""
科技新闻抓取 —— 只读各家媒体公开提供的 RSS，生成 data/news.json。

三条原则：
1. 只订阅媒体自己公开的 RSS 地址，不抓网页、不绕任何限制；
2. 只留标题、来源、时间、链接和一句短摘要，全文让读者点回原站；
3. 某个源抓取失败时沿用上一次的缓存，不让整页开天窗。

用法：双击「更新网站.bat」，或者命令行 python build.py（build.py 会自动调用这里）。
单独测试：python news.py
"""

import concurrent.futures
import html
import json
import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

BASE = os.path.dirname(os.path.abspath(__file__))
SOURCES_PATH = os.path.join(BASE, "data", "news_sources.json")
NEWS_PATH = os.path.join(BASE, "data", "news.json")
TZ_CN = timezone(timedelta(hours=8))

UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/125.0 Safari/537.36"
)
MAX_ITEMS = 60       # 一共存多少条
TITLE_LEN = 96       # 标题最多留多少字
EXCERPT_LEN = 88     # 摘要最多留多少字


def _clean(text, limit=None):
    """去掉 HTML 标签、实体、多余空白，按需截断。"""
    if not text:
        return ""
    text = re.sub(r"<[^>]+>", " ", str(text))
    text = html.unescape(text)
    text = text.replace("\u200b", "").replace("\ufeff", "")
    text = re.sub(r"\s+", " ", text).strip()
    if limit and len(text) > limit:
        text = text[:limit].rstrip("，,。.、；;：: ") + "…"
    return text


def _parse_date(raw):
    raw = (raw or "").strip()
    if not raw:
        return None
    dt = None
    try:
        dt = parsedate_to_datetime(raw)
    except Exception:
        dt = None
    if dt is None:
        try:
            dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except Exception:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(TZ_CN)


def _parse_feed(raw_bytes):
    """兼容 RSS 2.0 与 Atom，返回 [(title, link, date, summary), ...]。"""
    text = raw_bytes.decode("utf-8", "ignore")
    text = text.lstrip("\ufeff \t\r\n")
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text)
    root = ET.fromstring(text)
    entries = []

    if root.tag.endswith("feed"):
        ns = "{http://www.w3.org/2005/Atom}"
        for e in root.findall(ns + "entry"):
            title = e.findtext(ns + "title") or ""
            link = ""
            for l in e.findall(ns + "link"):
                if not l.get("rel") or l.get("rel") == "alternate":
                    link = l.get("href") or ""
                    if link:
                        break
            date = e.findtext(ns + "published") or e.findtext(ns + "updated") or ""
            summary = e.findtext(ns + "summary") or e.findtext(ns + "content") or ""
            entries.append((title, link, date, summary))
    else:
        ns_dc = "{http://purl.org/dc/elements/1.1/}"
        ns_atom = "{http://www.w3.org/2005/Atom}"
        for e in root.iter("item"):
            title = e.findtext("title") or ""
            link = e.findtext("link") or ""
            if not link:
                for l in e.findall(ns_atom + "link"):
                    if l.get("href"):
                        link = l.get("href")
                        break
            date = (
                e.findtext("pubDate")
                or e.findtext(ns_dc + "date")
                or e.findtext("published")
                or ""
            )
            summary = e.findtext("description") or e.findtext("summary") or ""
            entries.append((title, link, date, summary))
    return entries


def _fetch_source(src):
    req = urllib.request.Request(
        src["feed"],
        headers={
            "User-Agent": UA,
            "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        raw = resp.read()
    entries = _parse_feed(raw)

    out = []
    limit = int(src.get("limit") or 8)
    for title, link, date, summary in entries:
        title_c = _clean(title, TITLE_LEN)
        link = (link or "").strip()
        if not title_c or not link.startswith("http"):
            continue
        dt = _parse_date(date)
        if dt is None:
            continue
        summ = _clean(summary, EXCERPT_LEN)
        summ = re.sub(r"^本文来自微信公众号[：:].*?作者[：:]\s*\S+\s*", "", summ)
        # 去掉「出品 | xxx 作者 | xxx 编辑 | xxx 头图 | xxx」这类署名开头，最多剥 8 段
        for _ in range(8):
            m = re.match(
                r"^(?:出品|作者|编辑|头图|题图|监制|排版|校对|来源|出品方|文|图|撰文|设计)"
                r"\s*[|｜:：]\s*[^\s|｜]+\s*",
                summ,
            )
            if not m:
                break
            summ = summ[m.end():]
        if summ.lower() in ("comments", "read more", "continue reading"):
            summ = ""
        if summ and summ.startswith(title_c.rstrip("…")):
            summ = ""
        out.append(
            {
                "title": title_c,
                "url": link,
                "source": src["id"],
                "sourceName": src.get("name", src["id"]),
                "ts": int(dt.timestamp()),
                "date": dt.strftime("%Y-%m-%d %H:%M"),
                "summary": summ,
                "lang": src.get("lang", "zh"),
            }
        )
        if len(out) >= limit:
            break
    return out


def load_sources():
    with open(SOURCES_PATH, "r", encoding="utf-8") as f:
        return json.load(f).get("sources", [])


def load_cache():
    try:
        with open(NEWS_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"updatedAt": "", "items": []}


def refresh(verbose=True):
    """抓一遍所有源，合并旧缓存，写回 data/news.json。永不抛异常。"""
    sources = load_sources()
    cache = load_cache()
    old_items = cache.get("items") or []
    fresh = []
    failed = set()

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, min(8, len(sources)))) as pool:
        futs = {pool.submit(_fetch_source, s): s for s in sources}
        for fut in concurrent.futures.as_completed(futs):
            src = futs[fut]
            try:
                got = fut.result()
                if not got:
                    raise ValueError("没有解析到条目")
                fresh.extend(got)
                if verbose:
                    print("  新闻源 %-12s %d 条" % (src.get("name", src["id"]), len(got)))
            except Exception as e:
                failed.add(src["id"])
                if verbose:
                    print("  新闻源 %-12s 失败（%s），沿用缓存" % (src.get("name", src["id"]), e))

    merged = list(fresh)
    for it in old_items:
        if it.get("source") in failed:
            merged.append(it)

    merged.sort(key=lambda x: x.get("ts", 0), reverse=True)
    seen = set()
    deduped = []
    for it in merged:
        key = re.sub(r"[^0-9a-z\u4e00-\u9fff]+", "", (it.get("title") or "").lower())[:30]
        if not key or key in seen:
            continue
        seen.add(key)
        deduped.append(it)

    # 按来源轮流交错排，避免被更新最勤的那一家刷屏
    buckets = {}
    for it in deduped:
        buckets.setdefault(it.get("source"), []).append(it)
    items = []
    while len(items) < MAX_ITEMS:
        added = False
        for s in sources:
            bucket = buckets.get(s["id"])
            if bucket:
                items.append(bucket.pop(0))
                added = True
                if len(items) >= MAX_ITEMS:
                    break
        if not added:
            break

    if not items:
        return {"updatedAt": cache.get("updatedAt", ""), "items": []}

    now = datetime.now(TZ_CN)
    updated_at = now.strftime("%Y-%m-%d %H:%M")
    updated_ts = int(now.timestamp())
    if not fresh and cache.get("updatedAt"):
        # 一个源都没抓到时，保留上次的更新时间，别假装刚更新过
        updated_at = cache.get("updatedAt", updated_at)
        updated_ts = cache.get("updatedTs", updated_ts)

    data = {"updatedAt": updated_at, "updatedTs": updated_ts, "items": items}
    tmp = NEWS_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, NEWS_PATH)
    return data


if __name__ == "__main__":
    t0 = time.time()
    d = refresh()
    print("共 %d 条，更新于 %s（%.1f 秒）" % (len(d.get("items", [])), d.get("updatedAt", "?"), time.time() - t0))
