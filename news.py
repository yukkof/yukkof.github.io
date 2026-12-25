# -*- coding: utf-8 -*-
"""
科技新闻抓取 —— 只读各家媒体公开提供的 RSS，生成 data/news.json。

三条原则：
1. 只订阅媒体自己公开的 RSS 地址，不抓网页列表、不绕任何限制；
2. 只留标题、作者、来源、时间、一句短摘要和配图地址；全文和图片都指回原站，
   图片直接引用对方 CDN 上的原地址（热链），不下载、不转存；抓不到配图的条目不上页面；
3. 某个源抓取失败时沿用上一次的缓存，不让整页开天窗。

每条还会带：
  · id      —— 原链接的短哈希，用来生成站内详情页 news.html?id=xxx；
  · excerpt —— 比首页卡片更长一点的摘要（仍只是 RSS 自带的 description 截短，不抓原文全文）；
  · video   —— RSS 里自带的视频（YouTube / Vimeo / Bilibili 嵌入或直链 mp4/webm），没有就不带。
视频只认 RSS 里出现的官方嵌入或直链，本站不下载视频、不转存。

配图从哪来（按顺序找，找到就停）：
  a. RSS 里自带的图：media:content / media:thumbnail / enclosure（type=image/*）/ Atom 的 link rel=enclosure；
  b. RSS 的 description / content 里的第一张 <img>（跳过表情、图标、头像这类小图）；
  c. 上面都没有时，打开这篇文章自己的网页，读它公开的 og:image / twitter:image 分享图；
  d. 仍没有（或站点拒绝）就丢弃该条：没有配图的新闻不上页面。
  c 这一步的结果缓存在 news.json 的 imgCache 里，不会每次重复请求。

用法：双击「更新网站.bat」，或者命令行 python build.py（build.py 会自动调用这里）。
单独测试：python news.py
"""

import concurrent.futures
import hashlib
import html
import json
import os
import re
import threading
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

import zh_conv  # ZH-MERGE-CONVERT-V1：中文条目另存一份「另一种文字」的标题/摘要，供简繁两个版本共用

BASE = os.path.dirname(os.path.abspath(__file__))
SOURCES_PATH = os.path.join(BASE, "data", "news_sources.json")
NEWS_PATH = os.path.join(BASE, "data", "news.json")
TZ_CN = timezone(timedelta(hours=8))

UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/125.0 Safari/537.36"
)
MAX_ITEMS = 1000      # 一共存多少条（硬上限，超出按来源轮流截断）
MAX_AGE_DAYS = 14     # 超过这么多天的旧闻自动清掉
TITLE_LEN = 96        # 标题最多留多少字
EXCERPT_LEN = {
    "zh": 84, "en": 118, "ja": 76, "ko": 68, "es": 118,
    "fr": 118, "de": 118, "pt": 118, "ru": 110, "ar": 100,
}  # 摘要最多留多少字（按语言）
DEFAULT_EXCERPT = 88
# 详情页用的「稍长摘要」：仍然只截 RSS 自带的 description，不抓原文全文、不转载全文
DETAIL_LEN = {
    "zh": 300, "en": 420, "ja": 220, "ko": 200, "es": 380,
    "fr": 380, "de": 380, "pt": 380, "ru": 360, "ar": 300,
}
DEFAULT_DETAIL = 280
IMG_CACHE_MAX = 900   # 配图缓存最多留多少条（只留仍在用的条目）
ARCHIVE_PATH = os.path.join(BASE, "data", "news_archive.json")   # 旧版单文件（已迁移到 data/archive/，只读不写）
ARCHIVE_DIR = os.path.join(BASE, "data", "archive")              # ARCHIVE-SHARD-V2：按月分片的归档
ARCHIVE_INDEX_PATH = os.path.join(ARCHIVE_DIR, "index.json")
ARCHIVE_DAYS = 365    # 归档保留一年（用户要求：只是链接/短文，留一年）
MAX_ARCHIVE = 200000  # 硬上限（按新的优先），防止极端情况把仓库撑爆
ARCHIVE_EXCERPT_LEN = 100  # 归档条目摘要截短，压体积（详情页还能看到开头）

# 摘要尾巴上的「查看全文 / 阅读原文 / Read more」这类按钮文案，去掉
TAIL_JUNK = re.compile(
    r"(?:查看全文|阅读全文|查看原文|阅读原文|点击查看|点击阅读|继续阅读|展开全文"
    r"|Read more|Read the full story|Continue reading|The post .{0,80}? appeared first on .{0,60}?)\.?\s*$",
    re.I,
)

# 看起来像表情、图标、头像、统计像素的图，一律不要
IMG_JUNK = (
    "emoji", "smiley", "avatar", "icon", "logo", "spacer", "blank", "pixel",
    "1x1", "badge", "s.w.org", "gravatar", "feedburner", "doubleclick",
    "stat.", "analytics", ".svg", "data:image", "loading.gif", "placeholder",
)
# 正文容器常见的 class / id，用于从文章页找第一张正文图
CONTENT_MARKERS = (
    'id="paragraph"', "class=\"post_content", "class=\"article-content",
    "class=\"entry-content", "class=\"post-body", "class=\"article_body",
    "class=\"article-body", "class=\"content-body", "class=\"rich_media_content",
)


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


def _truncate(text, limit=None):
    if limit and text and len(text) > limit:
        return text[:limit].rstrip("，,。.、；;：: ") + "…"
    return text or ""


def _strip_tail(text):
    """去掉摘要末尾的「查看全文 / Read more」之类的按钮文案。"""
    t = (text or "").strip()
    for _ in range(4):
        m = TAIL_JUNK.search(t)
        if not m or m.start() == 0:
            break
        t = t[:m.start()].rstrip(" ，,。.、|｜-—·…")
    return t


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


def _int(v):
    try:
        return int(float(v))
    except Exception:
        return 0


# ---------------- 配图地址处理 ----------------

def _is_junk_img(url):
    low = url.lower()
    return any(k in low for k in IMG_JUNK)


def _optimize_image(url):
    """个别站点的图片地址可以做无损瘦身，让读者少下几 MB。"""
    try:
        host = urllib.parse.urlparse(url).netloc.lower()
    except Exception:
        return url
    if host.endswith("theverge.com"):
        # Verge 的图默认给原图（有时 4-5MB），加 ?w=800 让它出 800 宽的版本
        return url.split("?")[0] + "?w=800&quality=85&strip=all"
    if host.endswith("moguravr.com"):
        # WordPress 缩略图 -300x169.webp → 去掉尺寸后缀拿原图
        return re.sub(r"-\d+x\d+(?=\.(?:webp|jpe?g|png)$)", "", url)
    if host.endswith("ascii.jp"):
        # 小图 /s/ → 大图 /l/
        return url.replace("/s/", "/l/", 1)
    return url


def _is_placeholder_img(url):
    """站点级的占位图 / 默认分享图：不是文章配图，一律当没图（PLACEHOLDER-IMG-1225）。
    · 自由時報：没图的文章 RSS 和 og:image 都给站台 logo / 栏目默认图
      （…/assets/images/all/250_ltn.png、1200_ent.png、cache.ltn.com.tw/images/…）；
    · 钛媒体：RSS 给无图文章统一配二维码推广图（…/images/2023/tkrss/…），
      文章页 og:image 是固定 og_image.png。"""
    if not url:
        return False
    try:
        p = urllib.parse.urlparse(url)
    except Exception:
        return False
    host = (p.hostname or "").lower()
    path = (p.path or "").lower()
    if host.endswith("ltn.com.tw"):
        if "/assets/images/" in path or host.startswith("cache.ltn.com.tw"):
            return True
    if host.endswith("tmtpost.com"):
        if "/tkrss/" in path or "/nuxtpic/" in path:
            return True
    # Golem.de 的 RSS 配图给的是 1×1 统计像素（cpx.golem.de/cpx.php…），不是文章配图（IMG-FILTER-1225）
    if host.endswith("golem.de") and "cpx.php" in path:
        return True
    return False


def _clean_image_url(raw):
    u = html.unescape(str(raw or "")).strip().strip("\"'")
    if not u or u.startswith("data:"):
        return ""
    if u.startswith("//"):
        u = "https:" + u
    if u.startswith("http://"):
        u = "https://" + u[7:]
    if not u.startswith("https://"):
        return ""
    u = u.replace(" ", "%20")
    if _is_junk_img(u) or _is_placeholder_img(u):
        return ""
    return _optimize_image(u)


def _image_from_html(fragment):
    """从一段 HTML 里拿第一张像样的图。"""
    if not fragment:
        return ""
    urls = []
    for m in re.finditer(r'<img\b[^>]*?\bdata-(?:original|src)=["\']([^"\']+)["\']', fragment):
        urls.append(m.group(1))
    for m in re.finditer(r'<img\b[^>]*?\bsrc=["\']([^"\']+)["\']', fragment):
        urls.append(m.group(1))
    for u in urls:
        clean = _clean_image_url(u)
        if clean:
            return clean
    return ""


def _image_from_node(entry):
    """RSS / Atom 条目里自带的图片字段：media:content、media:thumbnail、enclosure。"""
    cands = []  # (url, width)
    for node in entry.iter():
        tag = node.tag.split("}")[-1]
        url = (node.get("url") or node.get("href") or "").strip()
        if not url:
            continue
        typ = (node.get("type") or "").lower()
        medium = (node.get("medium") or "").lower()
        if tag == "content":  # media:content
            if medium in ("video", "audio") or (typ and not typ.startswith("image")):
                continue
            cands.append((url, _int(node.get("width"))))
        elif tag == "thumbnail":  # media:thumbnail
            cands.append((url, _int(node.get("width"))))
        elif tag == "enclosure" and typ.startswith("image"):
            cands.append((url, _int(node.get("width"))))
        elif tag == "link" and (node.get("rel") or "") == "enclosure" and typ.startswith("image"):
            cands.append((url, _int(node.get("width"))))
    if not cands:
        return ""
    wide = [c for c in cands if c[1] >= 600]
    if wide:
        # 够用就好：挑 ≥600 宽里最小的那张，省读者流量
        wide.sort(key=lambda c: c[1] if c[1] else 10 ** 6)
        pick = wide[0][0]
    else:
        cands.sort(key=lambda c: c[1], reverse=True)
        pick = cands[0][0]
    return _clean_image_url(pick)


def _attrs(tag):
    return dict(
        (k.lower(), v)
        for k, v in re.findall(r'([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*["\']([^"\']*)["\']', tag)
    )


def _extract_page_image(html_text, base_url):
    """文章页里公开的分享图：og:image / twitter:image / image_src，兜底正文首图。"""
    head = html_text[:160000]
    og = ""
    for tag in re.findall(r"<meta\b[^>]*>", head):
        a = _attrs(tag)
        key = (a.get("property") or a.get("name") or a.get("itemprop") or "").lower()
        if key in ("og:image", "og:image:secure_url", "twitter:image", "twitter:image:src"):
            val = (a.get("content") or "").strip()
            if val and not og:
                og = val
    if og:
        cleaned = _clean_image_url(urllib.parse.urljoin(base_url, og))
        if cleaned:
            return cleaned
    for tag in re.findall(r"<link\b[^>]*>", head):
        a = _attrs(tag)
        if (a.get("rel") or "").lower() == "image_src" and a.get("href"):
            return _clean_image_url(urllib.parse.urljoin(base_url, a["href"]))
    # 没有 og:image 的站（比如 IT之家），从正文容器里拿第一张图
    for marker in CONTENT_MARKERS:
        i = head.find(marker)
        if i > 0:
            img = _image_from_html(head[i:i + 40000])
            if img:
                return img
    return ""


def _page_image(url):
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": UA,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=8) as resp:
        raw = resp.read(170000)
        final_url = resp.geturl()
    text = raw.decode("utf-8", "ignore")
    return _extract_page_image(text, final_url)


_IMG_OK_MEMO = {}
_IMG_OK_LOCK = threading.Lock()


MIN_IMG_W = 200      # 卡片缩略图最小宽（再小放上去就是马赛克）
MIN_IMG_H = 110      # 最小高（挡住 728×90 这类横幅广告图）
MAX_IMG_RATIO = 5.0  # 长宽比超过这个的（超宽横幅）也不要


def _img_dims(b):
    """从图片文件头读出宽高（PNG / GIF / JPEG / WebP）；读不出返回 (0, 0)。"""
    try:
        n = len(b)
        if n >= 24 and b[:8] == b"\x89PNG\r\n\x1a\n":
            return int.from_bytes(b[16:20], "big"), int.from_bytes(b[20:24], "big")
        if n >= 10 and b[:6] in (b"GIF87a", b"GIF89a"):
            return int.from_bytes(b[6:8], "little"), int.from_bytes(b[8:10], "little")
        if n >= 4 and b[:2] == b"\xff\xd8":
            i = 2
            while i + 9 < n:
                if b[i] != 0xFF:
                    i += 1
                    continue
                while i < n and b[i] == 0xFF:
                    i += 1
                if i >= n:
                    break
                m = b[i]
                i += 1
                if m in (0xD8, 0xD9) or 0xD0 <= m <= 0xD7:
                    continue
                if m == 0xDA:
                    break
                if i + 2 > n:
                    break
                seglen = int.from_bytes(b[i:i + 2], "big")
                if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    if i + 7 <= n:
                        return int.from_bytes(b[i + 5:i + 7], "big"), int.from_bytes(b[i + 3:i + 5], "big")
                    break
                if seglen < 2:
                    break
                i += seglen
            return 0, 0
        if n >= 30 and b[:4] == b"RIFF" and b[8:12] == b"WEBP":
            ck = b[12:16]
            if ck == b"VP8 ":
                return (int.from_bytes(b[26:28], "little") & 0x3FFF,
                        int.from_bytes(b[28:30], "little") & 0x3FFF)
            if ck == b"VP8L":
                v = int.from_bytes(b[21:25], "little")
                return (v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1
            if ck == b"VP8X":
                return (int.from_bytes(b[24:27], "little") + 1,
                        int.from_bytes(b[27:30], "little") + 1)
    except Exception:
        pass
    return 0, 0


def _image_ok(url):
    """真去把图片地址开个头：不是 200/206、不是图片、太小 / 1×1 像素 / 横幅广告、
    或者尺寸畸形（小图标、超宽条），一律当没图（IMG-FILTER-1225）。"""
    if not url or not url.startswith("http") or _is_placeholder_img(url):
        return False
    with _IMG_OK_LOCK:
        if url in _IMG_OK_MEMO:
            return _IMG_OK_MEMO[url]
    ok = False
    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": UA,
            "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
            "Range": "bytes=0-16383",
        })
        with urllib.request.urlopen(req, timeout=8) as resp:
            ct = (resp.headers.get("Content-Type") or "").lower()
            chunk = resp.read(16384)
        if ct.startswith("image/svg"):
            ok = False
        elif ct.startswith("image/") and len(chunk) >= 400:
            w, h = _img_dims(chunk)
            if w and h:
                ok = (w >= MIN_IMG_W and h >= MIN_IMG_H
                      and max(w, h) / float(min(w, h)) <= MAX_IMG_RATIO)
            else:
                # avif 等暂不解析尺寸的格式：至少要有 1KB 以上的真实数据
                ok = len(chunk) >= 1024
    except Exception:
        ok = False
    with _IMG_OK_LOCK:
        _IMG_OK_MEMO[url] = ok
    return ok


def _fill_images(items, src, img_cache):
    """给 RSS 里没配图的条目补图：先看缓存，再读一次文章页的分享图。"""
    if src.get("page_image") is False:
        return
    todo = [it for it in items if not it.get("image") and it.get("url")]
    if not todo:
        return

    def work(it):
        u = it["url"]
        if u in img_cache:
            return
        try:
            img = _page_image(u)
        except Exception:
            img = ""
        if img:
            img_cache[u] = img

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(work, todo))

    for it in todo:
        if not it.get("image") and img_cache.get(it["url"]):
            it["image"] = img_cache[it["url"]]


# ---------------- 视频（只认 RSS 里自带的官方嵌入 / 直链，不下载、不转存） ----------------

YT_RE = re.compile(
    r"(?:youtube(?:-nocookie)?\.com/(?:watch\?(?:[^#\s\"'<>]*&)?v=|embed/|shorts/|live/)|youtu\.be/)"
    r"([A-Za-z0-9_-]{11})"
)
VIMEO_RE = re.compile(r"(?:player\.)?vimeo\.com/(?:video/)?(\d{6,12})")
BILI_RE = re.compile(
    r"(?:player\.)?bilibili\.com/(?:player\.html\?(?:[^#\s\"'<>]*&)?bvid=|video/)(BV[0-9A-Za-z]{10})"
)
VIDEO_FILE_RE = re.compile(r"\.(?:mp4|webm|m4v|mov|ogv)(?:[?#]|$)", re.I)


def _parse_video_ref(raw):
    """把一条地址认成视频：YouTube / Vimeo / Bilibili 嵌入，或直链视频文件。"""
    u = html.unescape(str(raw or "")).strip().strip("\"'")
    if not u:
        return None
    if u.startswith("//"):
        u = "https:" + u
    m = YT_RE.search(u)
    if m:
        return {"kind": "youtube", "vid": m.group(1)}
    m = VIMEO_RE.search(u)
    if m:
        return {"kind": "vimeo", "vid": m.group(1)}
    m = BILI_RE.search(u)
    if m:
        return {"kind": "bilibili", "vid": m.group(1)}
    if u.startswith("http://"):
        u = "https://" + u[7:]
    if u.startswith("https://") and VIDEO_FILE_RE.search(u.split("#")[0]):
        return {"kind": "file", "url": u.replace(" ", "%20")}
    return None


def _video_from_node(entry):
    """RSS 自带的视频字段：media:content medium=video / type=video/*、enclosure、Atom link rel=enclosure。"""
    for node in entry.iter():
        tag = node.tag.split("}")[-1]
        if tag not in ("content", "enclosure", "link"):
            continue
        typ = (node.get("type") or "").lower()
        medium = (node.get("medium") or "").lower()
        url = (node.get("url") or node.get("href") or "").strip()
        if not url:
            continue
        if tag == "link" and (node.get("rel") or "") != "enclosure":
            continue
        is_video = medium == "video" or typ.startswith("video/")
        if not is_video:
            continue
        v = _parse_video_ref(url)
        if v:
            return v
    return None


def _video_from_html(fragment):
    """RSS 正文里的 <video>、<iframe>、<embed>，以及正文提到的 YouTube / Vimeo / Bilibili 链接。"""
    if not fragment:
        return None
    # 1) <video ...><source src=...></video> 或 <video src=...>
    for m in re.finditer(r"<video\b([^>]*)>(.*?)</video>", fragment, re.I | re.S):
        attrs = _attrs("<video " + m.group(1) + ">")
        poster = _clean_image_url(attrs.get("poster") or "")
        cands = []
        for sm in re.finditer(r"<source\b[^>]*>", m.group(2), re.I):
            cands.append(_attrs(sm.group(0)).get("src", ""))
        if attrs.get("src"):
            cands.append(attrs["src"])
        for c in cands:
            v = _parse_video_ref(c)
            if v:
                if v["kind"] == "file" and poster:
                    v["poster"] = poster
                return v
    # 2) <iframe src> / <embed src>
    for m in re.finditer(r"<(?:iframe|embed)\b[^>]*?\bsrc=[\"']([^\"']+)[\"']", fragment, re.I):
        v = _parse_video_ref(m.group(1))
        if v:
            return v
    # 3) 正文里的裸链接（有些日文 / 葡语站只贴一个 YouTube 链接）
    for m in re.finditer(r"https?://[^\s\"'<>]+", fragment):
        v = _parse_video_ref(m.group(0))
        if v:
            return v
    return None


# ---------------- 解析 RSS / Atom ----------------

def _parse_feed(raw_bytes):
    """兼容 RSS 2.0 与 Atom，返回 [{title, link, date, summary, image, author}, ...]。"""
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
                if (not l.get("rel") or l.get("rel") == "alternate") and l.get("href"):
                    link = l.get("href")
                    if link:
                        break
            date = e.findtext(ns + "published") or e.findtext(ns + "updated") or ""
            summary = e.findtext(ns + "summary") or ""
            content = e.findtext(ns + "content") or ""
            author = ""
            for a in e.findall(ns + "author"):
                author = (a.findtext(ns + "name") or "").strip()
                if author:
                    break
            image = (
                _image_from_node(e)
                or _image_from_html(content)
                or _image_from_html(summary)
            )
            video = (
                _video_from_node(e)
                or _video_from_html(content)
                or _video_from_html(summary)
                or _parse_video_ref(link)
            )
            entries.append(
                {"title": title, "link": link, "date": date, "summary": summary,
                 "image": image, "author": author, "video": video}
            )
    else:
        ns_dc = "{http://purl.org/dc/elements/1.1/}"
        ns_content = "{http://purl.org/rss/1.0/modules/content/}"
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
            summary = e.findtext("description") or ""
            content = e.findtext(ns_content + "encoded") or ""
            author = (e.findtext(ns_dc + "creator") or e.findtext("author") or "").strip()
            image = (
                _image_from_node(e)
                or _image_from_html(content)
                or _image_from_html(summary)
            )
            video = (
                _video_from_node(e)
                or _video_from_html(content)
                or _video_from_html(summary)
                or _parse_video_ref(link)
            )
            entries.append(
                {"title": title, "link": link, "date": date, "summary": summary,
                 "image": image, "author": author, "video": video}
            )
    return entries


def _fetch_source(src, img_cache):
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

    lang = src.get("lang", "zh")
    base_lang = lang.split("-")[0]
    excerpt_len = EXCERPT_LEN.get(lang, EXCERPT_LEN.get(base_lang, DEFAULT_EXCERPT))
    detail_len = DETAIL_LEN.get(lang, DETAIL_LEN.get(base_lang, DEFAULT_DETAIL))
    out = []
    limit = int(src.get("limit") or 12)
    for ent in entries:
        title_c = _clean(ent["title"], TITLE_LEN)
        link = (ent["link"] or "").strip()
        if not title_c or not link.startswith("http"):
            continue
        dt = _parse_date(ent["date"])
        if dt is None:
            continue
        full = _clean(ent["summary"])
        full = re.sub(r"^本文来自微信公众号[：:].*?作者[：:]\s*\S+\s*", "", full)
        # 去掉「出品 | xxx 作者 | xxx 编辑 | xxx 头图 | xxx」这类署名开头，最多剥 8 段
        for _ in range(8):
            m = re.match(
                r"^(?:出品|作者|编辑|头图|题图|监制|排版|校对|来源|出品方|文|图|撰文|设计)"
                r"\s*[|｜:：]\s*[^\s|｜]+\s*",
                full,
            )
            if not m:
                break
            full = full[m.end():]
        full = _strip_tail(full)
        if full.lower() in ("comments", "read more", "continue reading"):
            full = ""
        if full and full.startswith(title_c.rstrip("…")):
            full = ""
        summ = _truncate(full, excerpt_len)
        excerpt = _truncate(full, detail_len) if full else ""
        author = _clean(ent.get("author"), 26)
        if "@" in author or author.lower() in ("admin", "editor", "wordpress"):
            author = ""
        item = {
            "id": hashlib.sha1(link.encode("utf-8")).hexdigest()[:10],
            "title": title_c,
            "url": link,
            "source": src["id"],
            "sourceName": src.get("name", src["id"]),
            "ts": int(dt.timestamp()),
            "date": dt.strftime("%Y-%m-%d %H:%M"),
            "summary": summ,
            "excerpt": excerpt,
            "author": author,
            "image": ent.get("image") or "",
            "lang": lang,
        }
        if ent.get("video"):
            item["video"] = ent["video"]
        out.append(item)
        if len(out) >= limit:
            break

    _fill_images(out, src, img_cache)

    # 只留「配图真的打得开」的条目：没图、图挂了（404 / 403 防盗链 / 返回的压根不是图片）的一律不要
    # （_fix_news_archive）
    kept = []
    for it in out:
        img = it.get("image") or ""
        if img and _image_ok(img):
            kept.append(it)
            continue
        # RSS 带的图打不开：再试一次文章页的分享图；还不行就丢掉这一条
        alt = ""
        if src.get("page_image") is not False and it.get("url"):
            alt = img_cache.get(it["url"]) or ""
            if not alt:
                try:
                    alt = _page_image(it["url"])
                except Exception:
                    alt = ""
                if alt:
                    img_cache[it["url"]] = alt
        if alt and alt != img and _image_ok(alt):
            it["image"] = alt
            kept.append(it)
    return kept


def load_sources():
    with open(SOURCES_PATH, "r", encoding="utf-8") as f:
        return json.load(f).get("sources", [])


def load_editions():
    """语言版本列表，顺序就是页面上的 tab 顺序；没配就按来源语言自动凑。"""
    try:
        with open(SOURCES_PATH, "r", encoding="utf-8") as f:
            conf = json.load(f)
    except Exception:
        return [{"id": "zh", "label": "中文"}]
    eds = conf.get("editions") or []
    if not eds:
        seen = []
        for s in conf.get("sources", []):
            lg = s.get("lang", "zh")
            if lg not in seen:
                seen.append(lg)
        label = {
            "zh": "中文", "en": "English", "ja": "日本語", "ko": "한국어",
            "es": "Español", "fr": "Français", "de": "Deutsch",
            "pt": "Português", "ru": "Русский", "ar": "العربية",
        }
        eds = [{"id": lg, "label": label.get(lg, lg)} for lg in seen]
    return eds


def load_cache():
    try:
        with open(NEWS_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"updatedAt": "", "items": []}


def load_archive_items():
    """读全部按月分片的归档（data/archive/news-YYYY-MM.json），并并入旧版单文件 news_archive.json（迁移用）。"""
    items = []
    try:
        if os.path.isdir(ARCHIVE_DIR):
            for fn in sorted(os.listdir(ARCHIVE_DIR)):
                if not (fn.startswith("news-") and fn.endswith(".json")):
                    continue
                try:
                    with open(os.path.join(ARCHIVE_DIR, fn), "r", encoding="utf-8") as f:
                        items.extend(json.load(f).get("items") or [])
                except Exception:
                    pass
    except Exception:
        pass
    try:
        with open(ARCHIVE_PATH, "r", encoding="utf-8") as f:
            items.extend(json.load(f).get("items") or [])
    except Exception:
        pass
    return items


# 中文条目「另一种文字」的对应字段：原字段 → 转换后的字段
ALT_PAIRS = (
    ("title", "title_alt"),
    ("summary", "summary_alt"),
    ("excerpt", "excerpt_alt"),
    ("sourceName", "sourceName_alt"),
)


def ensure_alt(it):
    """给中文条目补一份另一种文字的标题/摘要（简→繁 或 繁→简，只转字）。
    简体版、繁体版共用同一批中文源：简体版用简体字段、繁体版用繁体字段；
    非中文条目不动。已经存过就跳过，不重复转换。"""
    lang = (it.get("lang") or "zh").lower()
    script = zh_conv.script_of(lang)
    if not script:
        return it
    target = "zh-hant" if script == "hans" else "zh-hans"
    for src_key, alt_key in ALT_PAIRS:
        val = it.get(src_key) or ""
        if val and alt_key not in it:
            it[alt_key] = zh_conv.convert(val, target)
    return it


def _archive_slim(it):
    """归档条目只留详情页要用的字段并砍短摘要（体积能省一半多）。"""
    ensure_alt(it)
    out = {}
    for k in (
        "id", "title", "title_alt", "url", "source", "sourceName", "sourceName_alt",
        "ts", "author", "image", "lang", "video",
    ):
        v = it.get(k)
        if v:
            out[k] = v
    exc = it.get("excerpt") or it.get("summary") or ""
    if exc:
        out["excerpt"] = _truncate(exc, ARCHIVE_EXCERPT_LEN)
        if src_alt := it.get("excerpt_alt") or it.get("summary_alt"):
            out["excerpt_alt"] = _truncate(src_alt, ARCHIVE_EXCERPT_LEN)
    return out


def write_archive(arch):
    """按月写分片 + index.json（月份 → id 列表）；没变的分片不重写，删掉不再需要的月份文件与旧版单文件。"""
    os.makedirs(ARCHIVE_DIR, exist_ok=True)
    months = {}
    for it in arch:
        try:
            m = datetime.fromtimestamp(int(it.get("ts") or 0), TZ_CN).strftime("%Y-%m")
        except Exception:
            m = "0000-00"
        months.setdefault(m, []).append(it)
    old_files = set()
    try:
        old_files = set(fn for fn in os.listdir(ARCHIVE_DIR) if fn.startswith("news-") and fn.endswith(".json"))
    except Exception:
        pass
    new_files = set()
    index = {}
    total_kb = 0.0
    for m in sorted(months.keys(), reverse=True):
        group = months[m]
        fn = "news-%s.json" % m
        new_files.add(fn)
        path = os.path.join(ARCHIVE_DIR, fn)
        body = json.dumps({"m": m, "items": group}, ensure_ascii=False, separators=(",", ":"))
        try:
            old_body = ""
            if os.path.exists(path):
                with open(path, "r", encoding="utf-8") as f:
                    old_body = f.read()
            if old_body != body:
                tmp = path + ".tmp"
                with open(tmp, "w", encoding="utf-8", newline="\n") as f:
                    f.write(body)
                os.replace(tmp, path)
            total_kb += len(body.encode("utf-8")) / 1024.0
        except Exception as e:
            print("  [警告] 写归档分片 %s 失败：%s" % (fn, e))
        index[m] = ",".join(str(it.get("id") or "") for it in group)
    for fn in (old_files - new_files):
        try:
            os.remove(os.path.join(ARCHIVE_DIR, fn))
        except Exception:
            pass
    idx_body = json.dumps({"v": 1, "months": index}, ensure_ascii=False, separators=(",", ":"))
    try:
        old_idx = ""
        if os.path.exists(ARCHIVE_INDEX_PATH):
            with open(ARCHIVE_INDEX_PATH, "r", encoding="utf-8") as f:
                old_idx = f.read()
        if old_idx != idx_body:
            tmp = ARCHIVE_INDEX_PATH + ".tmp"
            with open(tmp, "w", encoding="utf-8", newline="\n") as f:
                f.write(idx_body)
            os.replace(tmp, ARCHIVE_INDEX_PATH)
    except Exception as e:
        print("  [警告] 写归档索引失败：%s" % e)
    # 旧版单文件已经并进分片了，删掉免得仓库里留两份
    try:
        if os.path.exists(ARCHIVE_PATH):
            os.remove(ARCHIVE_PATH)
    except Exception:
        pass
    return len(months), total_kb


def refresh(verbose=True):
    """抓一遍所有源，合并旧缓存，写回 data/news.json。永不抛异常。"""
    sources = load_sources()
    cache = load_cache()
    old_items = cache.get("items") or []
    old_archive = load_archive_items()
    img_cache = dict(cache.get("imgCache") or {})
    fresh = []
    failed = set()

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, min(10, len(sources)))) as pool:
        futs = {pool.submit(_fetch_source, s, img_cache): s for s in sources}
        for fut in concurrent.futures.as_completed(futs):
            src = futs[fut]
            try:
                got = fut.result()
                if not got:
                    raise ValueError("没有解析到条目")
                fresh.extend(got)
                if verbose:
                    with_img = len([g for g in got if g.get("image")])
                    print("  新闻源 %-12s %d 条（带图 %d）" % (src.get("name", src["id"]), len(got), with_img))
            except Exception as e:
                failed.add(src["id"])
                if verbose:
                    print("  新闻源 %-12s 失败（%s），沿用缓存" % (src.get("name", src["id"]), e))

    cutoff = int((datetime.now(TZ_CN) - timedelta(days=MAX_AGE_DAYS)).timestamp())

    def _dedupe(seq):
        """排好序、去重、砍掉超过 MAX_AGE_DAYS 天的旧闻。"""
        seq = sorted(seq, key=lambda x: x.get("ts", 0), reverse=True)
        seen = set()
        out, dropped = [], 0
        for it in seq:
            # 清理机制 1：超过 MAX_AGE_DAYS 天的旧闻直接丢掉
            if int(it.get("ts") or 0) < cutoff:
                dropped += 1
                continue
            # 保留所有语种的文字（韩文、俄文、阿拉伯文、假名…），别把非拉丁标题清成空串
            key = re.sub(r"[\W_]+", "", (it.get("title") or "").lower())[:40]
            if not key or key in seen:
                continue
            seen.add(key)
            out.append(it)
        return out, dropped

    # 这一次真正拿来排版的：本次抓到的 + 抓失败的源沿用旧缓存
    deduped, dropped_old = _dedupe(list(fresh) + [it for it in old_items if it.get("source") in failed])
    # 来源语言可能改过（例如中文拆成 zh-hans / zh-hant）：沿用旧缓存时也按当前配置纠正 lang  /* ZH-SPLIT-V1 */
    src_lang = dict((s["id"], s.get("lang", "zh")) for s in sources)
    for it in deduped:
        if it.get("source") in src_lang:
            new_lang = src_lang[it["source"]]
            if it.get("lang") != new_lang:
                for _sk, _ak in ALT_PAIRS:
                    it.pop(_ak, None)  # 文字方向变了，旧译文作废，下面重算
            it["lang"] = new_lang
        ensure_alt(it)  # ZH-MERGE-CONVERT-V1
    # IMG-FILTER-1225：抓取失败的源会沿用旧缓存，但旧配图可能已经失效（防盗链 / 限流 / 统计像素），
    # 再验一次，仍然打不开就别推出来
    keep_deduped, bad_img_urls = [], set()
    for it in deduped:
        img = it.get("image") or ""
        if it.get("source") in failed:
            if not img or _is_placeholder_img(img) or not _image_ok(img):
                if img:
                    bad_img_urls.add(img)
                continue
        keep_deduped.append(it)
    deduped = keep_deduped
    # PLACEHOLDER-IMG-1225：站台占位图（自由時報 logo / 钛媒体二维码推广图）当没图，旧缓存里的直接剔掉
    deduped = [it for it in deduped if not _is_placeholder_img(it.get("image") or "")]
    # 历史池（归档用，保留一年）：上次首页上的 + 上次归档的，按 1 年窗口去重（不受首页 14 天窗口限制）  /* ARCHIVE-SHARD-V2 */
    arch_cutoff = int((datetime.now(TZ_CN) - timedelta(days=ARCHIVE_DAYS)).timestamp())

    def _arch_dedupe(seq):
        seq = sorted(seq, key=lambda x: x.get("ts", 0), reverse=True)
        seen, out = set(), []
        for it in seq:
            if int(it.get("ts") or 0) < arch_cutoff:
                continue
            key = re.sub(r"[\W_]+", "", (it.get("title") or "").lower())[:40]
            if not key or key in seen:
                continue
            seen.add(key)
            out.append(it)
        return out

    active_ids = set(s["id"] for s in sources)
    history = _arch_dedupe(
        [it for it in (list(old_items) + list(old_archive)) if it.get("source") in active_ids]
    )

    # 按来源轮流交错排，避免被更新最勤的那一家刷屏；每家不超过自己的 limit
    limit_by_src = dict((s["id"], int(s.get("limit") or 12)) for s in sources)
    buckets = {}
    for it in deduped:
        sid = it.get("source")
        bucket = buckets.setdefault(sid, [])
        if len(bucket) < limit_by_src.get(sid, 12) * 2:
            bucket.append(it)
    items = []
    taken = {}
    while len(items) < MAX_ITEMS:
        added = False
        for s in sources:
            sid = s["id"]
            bucket = buckets.get(sid)
            cap = limit_by_src.get(sid, 12)
            if bucket and taken.get(sid, 0) < cap:
                items.append(bucket.pop(0))
                taken[sid] = taken.get(sid, 0) + 1
                added = True
                if len(items) >= MAX_ITEMS:
                    break
        if not added:
            break

    if not items:
        return {"updatedAt": cache.get("updatedAt", ""), "items": []}

    # PLAN-A-TR-V1：外语条目翻成简体中文（title_zh / excerpt_zh），免费接口 + 缓存 + 月度上限；
    # 繁體版在 build.py 里转字；翻不了就保持原文，不影响抓取。
    try:
        import translate as tr_mod
        tr_mod.translate_items(items, verbose=verbose)
    except Exception as e:
        if verbose:
            print("  [警告] 翻译步骤跳过：%s" % e)

    now = datetime.now(TZ_CN)
    updated_at = now.strftime("%Y-%m-%d %H:%M")
    updated_ts = int(now.timestamp())
    if not fresh and cache.get("updatedAt"):
        # 一个源都没抓到时，保留上次的更新时间，别假装刚更新过
        updated_at = cache.get("updatedAt", updated_at)
        updated_ts = cache.get("updatedTs", updated_ts)

    # 归档：进过首页 / 上次归档过、但这次掉出「每来源最新 limit 条」窗口的 —— 首页不显示，详情页还能打开（留一年）  /* ARCHIVE-SHARD-V2 */
    shown_ids = set(it.get("id") for it in items)
    arch, arch_seen = [], set()
    for it in history + deduped:
        iid = it.get("id")
        if not iid or iid in shown_ids or iid in arch_seen:
            continue
        if not isinstance(it.get("image"), str) or not it.get("image").startswith("http"):
            continue  # 没图的不要，归档也不要
        if _is_placeholder_img(it.get("image") or ""):
            continue  # PLACEHOLDER-IMG-1225：占位图也不进归档
        if (it.get("image") or "") in bad_img_urls:
            continue  # IMG-FILTER-1225：验过打不开的图不进归档
        if int(it.get("ts") or 0) < arch_cutoff:
            continue
        if it.get("source") in src_lang:
            new_lang = src_lang[it["source"]]
            if it.get("lang") != new_lang:
                for _sk, _ak in ALT_PAIRS:
                    it.pop(_ak, None)
            it["lang"] = new_lang
        ensure_alt(it)  # ZH-MERGE-CONVERT-V1：归档里的旧条也给详情页留一份另一种文字
        arch_seen.add(iid)
        arch.append(_archive_slim(it))
    arch.sort(key=lambda x: x.get("ts", 0), reverse=True)
    arch = arch[:MAX_ARCHIVE]

    # 清理机制 2：只保留还在用的配图缓存，别越滚越大
    keep_urls = set(it.get("url") for it in items) | set(it.get("url") for it in arch)
    img_cache = dict(
        (u, v) for u, v in img_cache.items()
        if u in keep_urls and v and not _is_placeholder_img(v)
    )
    if len(img_cache) > IMG_CACHE_MAX:
        img_cache = dict(list(img_cache.items())[-IMG_CACHE_MAX:])

    # 清理机制 3：整份新闻缓存体积上限（单文件约 0.8KB/条，1000 条 ≈ 0.8MB；图片全在外站，不占本机）
    data = {"updatedAt": updated_at, "updatedTs": updated_ts, "items": items, "imgCache": img_cache}
    tmp = NEWS_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, NEWS_PATH)
    n_months, arch_kb = write_archive(arch)
    # 归档容量守护：超过上限就从最老的月份开始删，删到低水位停（ARCHIVE-CAP-V1）
    pruned = None
    try:
        import archive_prune
        pruned = archive_prune.prune(verbose=verbose)
    except Exception as e:
        if verbose:
            print("  [警告] 归档容量检查失败：%s" % e)
    if verbose:
        try:
            kb = os.path.getsize(NEWS_PATH) / 1024.0
            print("  新闻缓存：%d 条（配图缓存 %d 条）· %.0f KB · 归档 %d 条（%d 个月份分片）· %.0f KB · 清掉过期 %d 条" % (
                len(items), len(img_cache), kb, len(arch), n_months, arch_kb, dropped_old))
        except Exception:
            pass
    return data


if __name__ == "__main__":
    t0 = time.time()
    d = refresh()
    items = d.get("items", [])
    have_img = len([i for i in items if i.get("image")])
    have_vid = len([i for i in items if i.get("video")])
    print("共 %d 条（带图 %d，带视频 %d），更新于 %s（%.1f 秒）" % (
        len(items), have_img, have_vid, d.get("updatedAt", "?"), time.time() - t0))
