# -*- coding: utf-8 -*-
"""
外语新闻 → 简体中文 机翻层（PLAN-A-TR-V1）

目标（方案 A）：所有非中文新闻（英/日/韩/西/法/德/葡/俄/阿）在抓取时翻译成简体中文，
存到条目的 title_zh / excerpt_zh；繁體中文版在构建时用 OpenCC 转字（不额外调用翻译）。
其它外语版本（English / 日本語 …）仍显示各自原文，不做反向翻译。

三条硬约束：
  1) 免费：不依赖付费 key。引擎按顺序尝试：
        azure（仅当环境变量 AZURE_TR_KEY / AZURE_TR_REGION 存在时优先，F0 免费 200 万字符/月）
        gtx   （Google 翻译公开网页接口，免 key；在 GitHub Actions 海外机器上可用）
        mymemory（MyMemory 免费接口，免 key，带 de=邮箱 时约 5 万字符/天）
     都没有就自动跳过，条目保留原文，抓取/构建不受影响。
  2) 自动：随 build.py → news.refresh() 在 GitHub Actions 里跑（每 3 小时），
     用户电脑不用开机；本地跑时若接口不通也只是不翻。
  3) 不超支：每条文本按哈希缓存在 data/tr_cache.json，翻过不再翻；
     每月累计送翻字符数有硬上限（MONTH_CAP_CHARS），到上限本月就停、显示原文；
     每次刷新最多处理 RUN_CAP_ITEMS 条，避免单次构建过慢。

只翻 RSS 自带的标题 + 短摘要（不翻全文），卡片上标「机器翻译」并保留原文链接。
玩家可在 news_sources.json 给某个来源加 "noTranslate": true 跳过翻译。
"""

import concurrent.futures
import hashlib
import html as _html
import json
import os
import re
import threading
import time
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

BASE = os.path.dirname(os.path.abspath(__file__))
CACHE_PATH = os.path.join(BASE, "data", "tr_cache.json")
APPS_PATH = os.path.join(BASE, "data", "apps.json")

MONTH_CAP_CHARS = 600000   # 每月最多送翻字符数（免费额度内；到上限本月停翻）
RUN_CAP_ITEMS = 160        # 每次刷新最多处理多少条外语新闻
EXCERPT_MAX = 260          # 摘要最多翻多少字符（RSS 摘要本来就短）
TIMEOUT = 12
WORKERS = 3

TZ_CN = timezone(timedelta(hours=8))
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"
)

# 本站语言代码 → 各翻译接口的源语言代码
SRC_CODES = {
    "en": "en", "ja": "ja", "ko": "ko", "es": "es", "fr": "fr",
    "de": "de", "pt": "pt", "ru": "ru", "ar": "ar",
}

LOCK = threading.Lock()
FAIL = {}          # 本次运行里各引擎连续失败次数（失败 3 次就不再试它）
ENGINES_USED = {}


def _int_env(name, default):
    try:
        v = int(os.environ.get(name) or "")
        return v if v > 0 else default
    except Exception:
        return default


def _now_month():
    return datetime.now(TZ_CN).strftime("%Y-%m")


def _month_shift(month, delta):
    y, m = month.split("-")
    y, m = int(y), int(m)
    m2 = m + delta
    while m2 <= 0:
        m2 += 12
        y -= 1
    while m2 > 12:
        m2 -= 12
        y += 1
    return "%04d-%02d" % (y, m2)


def _key(lang, text):
    return hashlib.sha1((lang + "|" + text).encode("utf-8")).hexdigest()[:16]


def _http(url, data=None, headers=None, timeout=TIMEOUT):
    req = urllib.request.Request(url, data=data, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "ignore")


# ---------------- 翻译引擎 ----------------

def _tr_gtx(text, lang):
    """Google 翻译公开网页接口（免 key）。返回非 JSON（被拦）时重试；连续失败抛异常。"""
    q = urllib.parse.urlencode({"q": text}).encode("utf-8")
    url = (
        "https://translate.googleapis.com/translate_a/single"
        "?client=gtx&dt=t&ie=UTF-8&oe=UTF-8&sl=%s&tl=zh-CN" % SRC_CODES.get(lang, "auto")
    )
    last = None
    for attempt in range(3):
        try:
            raw = _http(url, q, {
                "User-Agent": UA,
                "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
                "Accept": "*/*",
            })
            if not raw.lstrip().startswith("["):
                raise RuntimeError("gtx 非 JSON 响应（可能被拦截/限流）")
            data = json.loads(raw)
            segs = data[0] if data and isinstance(data[0], list) else []
            out = "".join(s[0] for s in segs if isinstance(s, list) and s and isinstance(s[0], str))
            if not out.strip():
                raise RuntimeError("gtx 空结果")
            return out
        except Exception as e:  # noqa: BLE001
            last = e
            if attempt < 2:
                time.sleep(1.2 * (attempt + 1) + 0.4 * attempt)  # 限流了退一步，等会儿再试
    raise last


def _tr_mymemory(text, lang):
    """MyMemory 免费接口（免 key）；单次查询上限 500 字节，长摘要按句切块。"""
    src = SRC_CODES.get(lang, "en")
    de = (os.environ.get("MYMEMORY_EMAIL") or "").strip() or _site_email()
    chunks = _split_chunks(text, 450)
    out = []
    for ch in chunks:
        q = {"q": ch, "langpair": "%s|zh-CN" % src}
        if de:
            q["de"] = de
        raw = _http(
            "https://api.mymemory.translated.net/get?" + urllib.parse.urlencode(q),
            None, {"User-Agent": UA},
        )
        d = json.loads(raw)
        if d.get("quotaFinished"):
            raise RuntimeError("mymemory 当日额度已用完")
        t = (d.get("responseData") or {}).get("translatedText") or ""
        st = str(d.get("responseStatus") or "")
        if st != "200" or not t:
            raise RuntimeError("mymemory 状态 %s %s" % (st, d.get("responseDetails") or ""))
        if "MYMEMORY WARNING" in t.upper():
            raise RuntimeError("mymemory 限流")
        out.append(_html.unescape(t))
    return "".join(out)


def _tr_azure(text, lang):
    """Azure AI 翻译（F0 免费层 200 万字符/月）；需要 AZURE_TR_KEY（和区域）。"""
    key = (os.environ.get("AZURE_TR_KEY") or "").strip()
    region = (os.environ.get("AZURE_TR_REGION") or "").strip()
    if not key:
        raise RuntimeError("未配置 AZURE_TR_KEY")
    url = (
        "https://api.cognitive.microsofttranslator.com/translate"
        "?api-version=3.0&from=%s&to=zh-Hans" % SRC_CODES.get(lang, "en")
    )
    headers = {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/json; charset=UTF-8",
        "User-Agent": UA,
    }
    if region:
        headers["Ocp-Apim-Subscription-Region"] = region
    raw = _http(url, json.dumps([{"Text": text}], ensure_ascii=False).encode("utf-8"), headers)
    d = json.loads(raw)
    out = d[0]["translations"][0]["text"]
    if not (out or "").strip():
        raise RuntimeError("azure 空结果")
    return out


_ENGINES = {"gtx": _tr_gtx, "mymemory": _tr_mymemory, "azure": _tr_azure}


def _engine_order():
    order = []
    if (os.environ.get("AZURE_TR_KEY") or "").strip():
        order.append("azure")
    order += ["gtx", "mymemory"]
    forced = (os.environ.get("TR_PROVIDER") or "").strip().lower()
    if forced in _ENGINES:
        order = [forced]
    return order


def _no_translate_ids():
    """news_sources.json 里标了 "noTranslate": true 的来源（条款不允许翻译的媒体）直接跳过。"""
    try:
        with open(os.path.join(BASE, "data", "news_sources.json"), "r", encoding="utf-8") as f:
            return set(x.get("id") for x in (json.load(f).get("sources") or []) if x.get("noTranslate"))
    except Exception:
        return set()


def _site_email():
    """MyMemory 的 de= 参数填站点联系邮箱可把免费额度提到约 5 万字符/天（data/apps.json 里本来就有）。"""
    try:
        with open(APPS_PATH, "r", encoding="utf-8") as f:
            return (json.load(f).get("site") or {}).get("email") or ""
    except Exception:
        return ""


def _split_chunks(text, max_bytes):
    """按句末标点切块，保证每块 UTF-8 字节数 ≤ max_bytes。"""
    parts = re.split(r"(?<=[。！？!?.;；\n])", text)
    chunks, cur = [], ""
    for p in parts:
        if not p:
            continue
        if len((cur + p).encode("utf-8")) <= max_bytes:
            cur += p
            continue
        if cur:
            chunks.append(cur)
            cur = ""
        # 单句仍超长：按字符硬切
        buf = ""
        for ch in p:
            if len((buf + ch).encode("utf-8")) > max_bytes:
                chunks.append(buf)
                buf = ""
            buf += ch
        cur = buf
    if cur:
        chunks.append(cur)
    return chunks or [text[:max_bytes]]


def _translate_one(key, text, lang):
    """按引擎顺序试；全部失败抛最后一个异常。成功的引擎记入 ENGINES_USED。"""
    last = None
    with LOCK:
        order = [n for n in _engine_order() if FAIL.get(n, 0) < 6]
    for name in order:
        try:
            out = _ENGINES[name](text, lang)
            out = re.sub(r"\s+", " ", out).strip()
            if not out:
                raise RuntimeError("%s 空结果" % name)
            with LOCK:
                FAIL[name] = 0
                ENGINES_USED[name] = ENGINES_USED.get(name, 0) + 1
            return out, name
        except Exception as e:  # noqa: BLE001
            last = e
            with LOCK:
                FAIL[name] = FAIL.get(name, 0) + 1
            continue
    raise last or RuntimeError("没有可用的翻译引擎")


def _probe(lang):
    """先试翻一个词，确认有引擎可用；全不通就整轮跳过（不浪费时间）。"""
    try:
        _translate_one("", "News", lang if lang in SRC_CODES else "en")
        return True
    except Exception:
        return False


# ---------------- 缓存 ----------------

def _load_cache():
    try:
        with open(CACHE_PATH, "r", encoding="utf-8") as f:
            d = json.load(f)
    except Exception:
        d = {}
    if not isinstance(d, dict):
        d = {}
    if not isinstance(d.get("map"), dict):
        d["map"] = {}
    d["v"] = 1
    return d


def _save_cache(c):
    try:
        os.makedirs(os.path.dirname(CACHE_PATH), exist_ok=True)
        tmp = CACHE_PATH + ".tmp"
        with open(tmp, "w", encoding="utf-8", newline="\n") as f:
            json.dump(c, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, CACHE_PATH)
    except Exception:
        pass


# ---------------- 对外入口 ----------------

def translate_items(items, verbose=True):
    """把 items 里的外语条目翻成简体中文（改写 title_zh / excerpt_zh）。绝不抛异常。"""
    stats = {"new": 0, "cached": 0, "chars": 0, "failed": 0, "left": 0,
             "month_used": 0, "engines": {}, "off": False}
    try:
        cache = _load_cache()
        cmap = cache["map"]
        month = _now_month()
        keep_from = _month_shift(month, -4)
        dirty = False
        for k in [k for k, v in cmap.items()
                  if not isinstance(v, dict) or not v.get("z") or (v.get("m") or "") < keep_from]:
            cmap.pop(k, None)
            dirty = True
        used = sum(int(v.get("n") or 0) for v in cmap.values() if v.get("m") == month)
        stats["month_used"] = used
        cap_month = _int_env("TR_MONTH_CAP", MONTH_CAP_CHARS)
        cap_run = _int_env("TR_RUN_CAP", RUN_CAP_ITEMS)

        skip_src = _no_translate_ids()
        order_items = sorted(items, key=lambda x: int(x.get("ts") or 0), reverse=True)
        refs = []       # (item, field, key)
        jobs = {}       # key -> (lang, text)

        def add_ref(it, field, text, lang):
            key = _key(lang, text)
            refs.append((it, field, key))
            return key

        # 缓存命中的直接回填（不占名额）；真正要联网翻的条目才受「每次最多 RUN_CAP_ITEMS 条」限制
        wish = 0
        job_items = 0
        job_ids = set()
        for it in order_items:
            lang = (it.get("lang") or "").lower()
            if lang not in SRC_CODES:
                continue
            if it.get("noTranslate") or it.get("source") in skip_src:
                continue
            title = (it.get("title") or "").strip()
            if not title:
                continue
            fields = []
            if not it.get("title_zh"):
                fields.append(("title", title))
            ex = (it.get("excerpt") or it.get("summary") or "").strip()
            if ex and not it.get("excerpt_zh"):
                fields.append(("excerpt", ex[:EXCERPT_MAX]))
            for field, text in fields:
                key = add_ref(it, field, text, lang)
                if key in cmap or key in jobs:
                    continue
                if id(it) not in job_ids:
                    if job_items >= cap_run:
                        stats["left"] += 1
                        continue
                    job_ids.add(id(it))
                    job_items += 1
                if used + wish + len(text) > cap_month:
                    stats["left"] += 1
                    continue
                jobs[key] = (lang, text)
                wish += len(text)

        results = {}
        if jobs:
            first_lang = next(iter(jobs.values()))[0]
            if not _probe(first_lang):
                stats["off"] = True
                if verbose:
                    print("  [提示] 翻译引擎当前都不可用（可能被网络拦截），本轮跳过，条目显示原文")
                jobs = {}
        if jobs:
            with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
                fut_map = {pool.submit(_translate_one, k, t, lg): k for k, (lg, t) in jobs.items()}
                for fut in concurrent.futures.as_completed(fut_map):
                    k = fut_map[fut]
                    try:
                        zh, engine = fut.result()
                    except Exception:  # noqa: BLE001
                        stats["failed"] += 1
                        continue
                    lg, t = jobs[k]
                    results[k] = zh
                    cmap[k] = {"z": zh, "m": month, "n": len(t), "s": lg}
                    stats["new"] += 1
                    stats["chars"] += len(t)
                    stats["engines"][engine] = stats["engines"].get(engine, 0) + 1
                    used += len(t)
                    dirty = True

        # 把译文写到条目上（缓存命中的也写：旧条可能缺 excerpt_zh）
        for it, field, key in refs:
            zh = results.get(key) or ((cmap.get(key) or {}).get("z") if key in cmap else "")
            if not zh:
                continue
            tgt = "title_zh" if field == "title" else "excerpt_zh"
            if it.get(tgt) != zh:
                it[tgt] = zh
                dirty = True
                if key not in results:
                    stats["cached"] += 1

        stats["month_used"] = used
        if dirty:
            _save_cache(cache)
        if verbose:
            eng = "、".join("%s×%d" % (k, v) for k, v in stats["engines"].items()) or "无"
            print("  翻译（外语→中文）：新翻 %d 条 / %.1f 万字符 · 复用缓存 %d 条 · 本月已用 %.1f 万 / %.0f 万字符 · 引擎 %s%s" % (
                stats["new"], stats["chars"] / 10000.0, stats["cached"],
                used / 10000.0, cap_month / 10000.0, eng,
                (" · 失败 %d" % stats["failed"]) if stats["failed"] else ""))
    except Exception as e:  # noqa: BLE001
        if verbose:
            print("  [警告] 翻译步骤异常（已忽略，条目保留原文）：%s" % e)
    return stats


if __name__ == "__main__":
    import news  # 本地手动跑一遍：python translate.py
    d = news.refresh()
    print("翻译后：%d 条里有译文 %d 条" % (
        len(d.get("items") or []),
        len([i for i in (d.get("items") or []) if i.get("title_zh") and not (i.get("lang") or "").startswith("zh")]),
    ))
