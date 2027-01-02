# -*- coding: utf-8 -*-
"""
软件站生成器 —— 读取 data/apps.json，生成整站静态页面。

用法：双击「更新网站.bat」，或者命令行 python build.py
每次改了 apps.json 之后都要重新跑一次，改动才会出现在网页上。
"""

import hashlib
import json
import os
import re
import shutil
import sys
import urllib.parse
from datetime import datetime, timedelta, timezone

import zh_conv  # ZH-MERGE-CONVERT-V1：中文简繁按用户所选版本转换文字

BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(BASE, "data", "apps.json")
TPL = os.path.join(BASE, "templates")

STATUS_LABEL = {
    "released": ("已发布", "Released"),
    "beta": ("测试版", "Beta"),
    "coming": ("即将上线", "Coming soon"),
}

ICON_GRADIENTS = [
    ("#7b8cff", "#4451c9"),
    ("#45d69b", "#128f63"),
    ("#f0b429", "#c07a12"),
    ("#ff7ea8", "#c4356b"),
    ("#7ad0ff", "#2f7fd6"),
    ("#c69bff", "#7b46d6"),
    ("#ff9d6b", "#c9552b"),
]


def esc(text):
    if text is None:
        return ""
    return (
        str(text)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def render(tpl, mapping):
    out = tpl
    for key, val in mapping.items():
        out = out.replace("{{" + key + "}}", str(val))
    return out


def icon_html(app, size_class=""):
    icon = (app.get("icon") or "").strip()
    cls = "app-icon " + size_class
    if icon:
        name = app.get("name", "?")
        return '<img class="%s" src="{{ASSETS}}%s" alt="%s">' % (
            cls.strip(),
            esc(icon),
            esc(name),
        )
    letter = (app.get("name") or "?")[:1].upper()
    seed = sum(ord(c) for c in (app.get("name") or "?"))
    c1, c2 = ICON_GRADIENTS[seed % len(ICON_GRADIENTS)]
    return '<div class="%s ph" style="background:linear-gradient(155deg,%s,%s)">%s</div>' % (
        cls.strip(),
        c1,
        c2,
        esc(letter),
    )


def pills_html(app, with_status=True, with_version=True):
    parts = []
    if with_status:
        st = app.get("status", "released")
        zh, en = STATUS_LABEL.get(st, (st, st))
        cls = "pill accent" if st == "released" else ("pill warn" if st == "beta" else "pill")
        parts.append(
            '<span class="%s" data-zh="%s" data-en="%s">%s</span>' % (cls, esc(zh), esc(en), esc(zh))
        )
    for p in app.get("platforms", []):
        parts.append('<span class="pill">%s</span>' % esc(p))
    ver = (app.get("version") or "").strip()
    if ver and with_version:
        parts.append('<span class="pill">v%s</span>' % esc(ver))
    return "".join(parts)


STORE_ICONS = {
    "apple": (
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
        '<path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014'
        "-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 "
        "2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 "
        "1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 "
        "2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 "
        "1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818"
        "-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
        '"/></svg>'
    ),
    "google": (
        '<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
        '<path d="M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 '
        "0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6"
        "l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946"
        "-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23"
        "-3.21z"
        '"/></svg>'
    ),
    "microsoft": (
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
        '<rect x="2" y="2" width="9.2" height="9.2"/><rect x="12.8" y="2" width="9.2" height="9.2"/>'
        '<rect x="2" y="12.8" width="9.2" height="9.2"/><rect x="12.8" y="12.8" width="9.2" height="9.2"/>'
        "</svg>"
    ),
    "extension": (
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<path d="M10 4a2 2 0 1 1 4 0v1h2.6A1.4 1.4 0 0 1 18 6.4V9h1a2 2 0 1 1 0 4h-1v2.6'
        'a1.4 1.4 0 0 1-1.4 1.4H14v1a2 2 0 1 1-4 0v-1H7.4A1.4 1.4 0 0 1 6 15.6V13H5a2 2 0 1 1 0-4h1V6.4'
        'A1.4 1.4 0 0 1 7.4 5H10V4z"/></svg>'
    ),
    "generic": (
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M8 4v5"/></svg>'
    ),
}

STORE_META = {
    "apple": ("Download on the", "App Store"),
    "google": ("GET IT ON", "Google Play"),
    "microsoft": ("Get it from", "Microsoft Store"),
    "extension": ("Add to", "扩展商店"),
    "generic": ("", "应用市场"),
}


def store_kind(name):
    n = (name or "").lower()
    if "chrome" in n or "edge" in n or "扩展" in n or "加载项" in n or "extension" in n:
        return "extension"
    if "app store" in n or "apple" in n or "ios" in n:
        return "apple"
    if "google" in n or "play" in n or "安卓" in n or "android" in n:
        return "google"
    if "microsoft" in n or "windows" in n or "微软" in n:
        return "microsoft"
    return "generic"


def store_btn(name, url, soon=False):
    kind = store_kind(name)
    small, big = STORE_META[kind]
    label = name if kind == "generic" else big
    if kind == "extension":
        label = name
    if kind == "generic":
        small = "前往"
    if soon:
        return (
            '<span class="btn-store soon" aria-disabled="true">'
            '<span class="si">%s</span>'
            '<span class="txt"><span class="small">Coming soon</span><span class="big">%s</span></span>'
            "</span>"
        ) % (STORE_ICONS[kind], esc(label))
    return (
        '<a class="btn-store" href="%s" target="_blank" rel="noopener">'
        '<span class="si">%s</span>'
        '<span class="txt"><span class="small">%s</span><span class="big">%s</span></span>'
        "</a>"
    ) % (esc(url), STORE_ICONS[kind], esc(small), esc(label))


def download_html(app):
    dl = app.get("download") or {}
    kind = (dl.get("type") or "none").lower()
    note = dl.get("note") or ""
    note_en = dl.get("noteEn") or note
    btns = []

    if kind == "github" and dl.get("url"):
        btns.append(
            '<a class="btn btn-primary" href="%s" target="_blank" rel="noopener">'
            "%s<span data-i18n=\"download\">下载</span></a>"
            % (esc(dl["url"]), DOWNLOAD_ICON)
        )
        if not note:
            note = "从 GitHub Releases 下载，免费使用。"
            note_en = "Download from GitHub Releases. Free to use."
    elif kind == "store":
        web = dl.get("web") or {}
        if web.get("url"):
            wlabel = web.get("label") or "打开网页版"
            wlabel_en = web.get("labelEn") or "Open web app"
            btns.append(
                '<a class="btn btn-primary" href="%s" target="_blank" rel="noopener">'
                '<span data-zh="%s" data-en="%s">%s</span>%s</a>'
                % (esc(web["url"]), esc(wlabel), esc(wlabel_en), esc(wlabel), ARROW_ICON)
            )
        stores = dl.get("stores") or []
        for s in stores:
            btns.append(store_btn(s.get("name", ""), s.get("url", "#"), s.get("soon")))
        if not note:
            note = "在应用市场安装，更新由市场自动推送。"
            note_en = "Install from the store — updates are pushed automatically."
    elif kind == "direct" and dl.get("url"):
        btns.append(
            '<a class="btn btn-primary" href="{{ASSETS}}%s" download>'
            '%s<span data-i18n="download">下载</span></a>'
            % (esc(dl["url"]), DOWNLOAD_ICON)
        )
    else:
        btns.append(
            '<span class="btn btn-ghost" aria-disabled="true" data-i18n="notYet">暂未发布</span>'
        )
        if not note:
            note = "还在做，做好了会放在这里。"
            note_en = "Still in the works — it will show up here when it's ready."

    return (
        '<div class="dl-box">'
        '<h3 data-i18n="getApp">获取这个软件</h3>'
        '<p class="dl-note" data-zh="%s" data-en="%s">%s</p>'
        "%s"
        "</div>" % (esc(note), esc(note_en), esc(note), "".join(btns))
    )


DOWNLOAD_ICON = (
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    '<path d="M12 3v12M7 11l5 5 5-5M5 21h14"/></svg>'
)

ARROW_ICON = (
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    '<path d="M5 12h14M13 6l6 6-6 6"/></svg>'
)


def spec_rows(app):
    rows = []
    rows.append((("平台", "Platform"), " / ".join(app.get("platforms", [])) or "—"))
    rows.append((("版本", "Version"), ("v" + app["version"]) if app.get("version") else "—"))
    rows.append((("体积", "Size"), app.get("size") or "—"))
    rows.append((("更新", "Updated"), app.get("updated") or "—"))
    return "".join(
        '<div class="spec"><dt data-zh="%s" data-en="%s">%s</dt><dd>%s</dd></div>'
        % (esc(k[0]), esc(k[1]), esc(k[0]), esc(v))
        for k, v in rows
    )


LANDING_ICONS = {
    "web": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c2.6 2.6 3.9 5.8 3.9 9.2s-1.3 6.6-3.9 9.2c-2.6-2.6-3.9-5.8-3.9-9.2s1.3-6.6 3.9-9.2z"/></svg>',
    "google": STORE_ICONS["google"],
    "apple": STORE_ICONS["apple"],
    "microsoft": STORE_ICONS["microsoft"],
}


def _dx(s):
    """拆成 (中文, 英文) 对，方便 data-zh / data-en 切换语言。"""
    return s, s


def features_html(app):
    lp = app.get("landing") or {}
    cards = lp.get("cards") or []
    if cards:
        items = []
        for c in cards:
            t, te = c.get("title", ""), c.get("titleEn") or c.get("title", "")
            b, be = c.get("body", ""), c.get("bodyEn") or c.get("body", "")
            items.append(
                '<div class="lp-card">'
                '<div class="lp-ico" aria-hidden="true">%s</div>'
                '<h3 data-zh="%s" data-en="%s">%s</h3>'
                '<p data-zh="%s" data-en="%s">%s</p>'
                "</div>" % (c.get("icon", "◆"), esc(t), esc(te), esc(t), esc(b), esc(be), esc(b))
            )
        return (
            '<section><h2 class="sec" data-zh="功能一览" data-en="What it does">功能一览</h2>'
            '<div class="lp-cards">%s</div></section>' % "".join(items)
        )
    feats = app.get("features") or []
    if not feats:
        return ""
    feats_en = app.get("featuresEn") or []
    items = []
    for i, f in enumerate(feats):
        en = feats_en[i] if i < len(feats_en) and feats_en[i] else f
        items.append('<li data-zh="%s" data-en="%s">%s</li>' % (esc(f), esc(en), esc(f)))
    return (
        '<section><h2 class="sec" data-i18n="features">功能</h2>'
        '<ul class="feature-list">%s</ul></section>' % "".join(items)
    )


def shots_html(app):
    shots = app.get("screenshots") or []
    if not shots:
        return ""
    cells = []
    for s in shots:
        if isinstance(s, dict):
            img = s.get("img", "")
            c, ce = s.get("title", ""), s.get("titleEn") or s.get("title", "")
            cells.append(
                '<figure class="lp-shot"><img src="{{ASSETS}}%s" alt="%s" loading="lazy">'
                '<figcaption data-zh="%s" data-en="%s">%s</figcaption></figure>'
                % (esc(img), esc(app.get("name", "") + " " + c), esc(c), esc(ce), esc(c))
            )
        else:
            cells.append('<img src="{{ASSETS}}%s" alt="%s" loading="lazy">' % (esc(s), esc(app.get("name", ""))))
    return (
        '<section><h2 class="sec" data-zh="界面截图" data-en="Screenshots">界面截图</h2>'
        '<div class="shots lp-shots">%s</div></section>' % "".join(cells)
    )


PV_PLAY_ICON = (
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18.5 13.2v21.6L37 24z"/></svg>'
)
PV_BILI_ICON = (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" '
    'stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.6" width="18" height="14" rx="3.6"/>'
    '<path d="M8 2.8l3.1 2.8M16 2.8l-3.1 2.8"/><circle cx="8.7" cy="12.3" r="1" fill="currentColor" stroke="none"/>'
    '<circle cx="15.3" cy="12.3" r="1" fill="currentColor" stroke="none"/><path d="M8.9 15.9c1.8 1.4 4.4 1.4 6.2 0"/></svg>'
)
PV_YT_ICON = (
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23.5 6.2a3 3 0 0 0-2.1-2.1'
    'C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 '
    '2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 '
    '15.6V8.4l6.2 3.6-6.2 3.6z"/></svg>'
)
PV_PLATFORMS = [
    ("bilibili", "哔哩哔哩", "哔哩哔哩", PV_BILI_ICON),
    ("youtube", "YouTube", "YouTube", PV_YT_ICON),
]


def videos_html(app):
    """详情页的「宣传视频」区块：哔哩哔哩 / YouTube 两组，默认 YouTube 显示，
    site.js 按所在地区自动选中（国内 → 哔哩哔哩，国外 → YouTube），也可手动切换。
    配置在 apps.json → landing.videos.groups；每组 shape: wide（16:9）/ tall（竖屏）。"""
    v = (app.get("landing") or {}).get("videos") or {}
    groups = v.get("groups") or []
    if not groups:
        return ""
    panels = []
    for pid, _zl, _el, _ic in PV_PLATFORMS:
        ghtml = []
        for g in groups:
            shape = g.get("shape") or "wide"
            gl, gle = g.get("label", ""), g.get("labelEn") or g.get("label", "")
            gn, gne = g.get("note", ""), g.get("noteEn") or g.get("note", "")
            cards = []
            for it in (g.get("items") or []):
                vid = (it.get(pid) or "").strip()
                if not vid:
                    continue
                lb, lbe = it.get("label", ""), it.get("labelEn") or it.get("label", "")
                ilang = "zh" if str(it.get("lang") or "zh").lower().startswith("zh") else "en"
                attr = "data-pv-bv" if pid == "bilibili" else "data-pv-yt"
                cards.append(
                    '<figure class="pv-card" data-pv-lang="%s"><div class="pv-frame" role="button" tabindex="0" %s="%s" '
                    'aria-label="%s">'
                    '<img src="{{ASSETS}}%s" alt="" loading="lazy" decoding="async">'
                    '<span class="pv-badge" data-zh="%s" data-en="%s">%s</span>'
                    '<span class="pv-play" aria-hidden="true">%s</span>'
                    "</div></figure>"
                    % (ilang, attr, esc(vid), esc(gl + " · " + lb), esc(it.get("poster", "")),
                       esc(lb), esc(lbe), esc(lb), PV_PLAY_ICON)
                )
            if not cards:
                continue
            note_html = ""
            if gn:
                note_html = '<span class="pv-gn" data-zh="%s" data-en="%s">%s</span>' % (esc(gn), esc(gne), esc(gn))
            ghtml.append(
                '<div class="pv-group"><div class="pv-gh"><b data-zh="%s" data-en="%s">%s</b>%s</div>'
                '<div class="pv-grid pv-%s">%s</div></div>'
                % (esc(gl), esc(gle), esc(gl), note_html, esc(shape), "".join(cards))
            )
        hidden = "" if pid == "youtube" else " hidden"
        panels.append(
            '<div class="pv-panel" data-pv-panel="%s" role="tabpanel"%s>%s</div>'
            % (pid, hidden, "".join(ghtml))
        )
    tabs = []
    for pid, zl, el, icon in PV_PLATFORMS:
        sel = "true" if pid == "youtube" else "false"
        tabs.append(
            '<button class="pv-tab" type="button" role="tab" data-pv-tab="%s" aria-selected="%s">%s'
            '<span data-zh="%s" data-en="%s">%s</span></button>'
            % (pid, sel, icon, esc(zl), esc(el), esc(zl))
        )
    return (
        '<section id="videos">'
        '<h2 class="sec" data-zh="宣传视频" data-en="Promo videos">宣传视频</h2>'
        '<div class="pv" data-pv>'
        '<div class="pv-bar"><div class="pv-tabs" role="tablist">%s</div>'
        '<span class="pv-note" data-zh="平台按所在地区自动选择；视频语言跟随页面语言" '
        'data-en="Platform auto-selected for your region · Videos follow the page language">'
        '平台按所在地区自动选择；视频语言跟随页面语言</span></div>'
        "%s</div></section>" % ("".join(tabs), "".join(panels))
    )


def head_actions_html(app):
    """详情页头部的一排主操作：主按钮 + 商店徽章 + 即将上架的灰色占位。"""
    acts = (app.get("landing") or {}).get("actions") or []
    if not acts:
        return ""
    out = []
    for a in acts:
        k = a.get("kind")
        if k == "primary":
            lb, lbe = a.get("label", ""), a.get("labelEn") or a.get("label", "")
            out.append(
                '<a class="btn btn-primary" href="%s" target="_blank" rel="noopener">'
                '<span data-zh="%s" data-en="%s">%s</span>%s</a>'
                % (esc(a.get("url", "#")), esc(lb), esc(lbe), esc(lb), ARROW_ICON)
            )
        elif k == "store":
            out.append(store_btn(a.get("name", ""), a.get("url", "#")))
        elif k == "soon":
            out.append(store_btn(a.get("name", ""), "#", True))
    return '<div class="lp-actions">%s</div>' % "".join(out)


def platforms_html(app):
    plats = (app.get("landing") or {}).get("platforms") or []
    if not plats:
        return ""
    cells = []
    for pl in plats:
        key = pl.get("key", "generic")
        icon = LANDING_ICONS.get(key, STORE_ICONS["generic"])
        n, ne = pl.get("name", ""), pl.get("nameEn") or pl.get("name", "")
        d, de = pl.get("desc", ""), pl.get("descEn") or pl.get("desc", "")
        soon = (pl.get("status") or "ready") != "ready" or not pl.get("url")
        if soon:
            badge = '<span class="lp-badge soon" data-zh="即将上架" data-en="Coming soon">即将上架</span>'
            cta = '<span class="lp-cta soon" aria-disabled="true"><span data-zh="%s" data-en="%s">%s</span></span>' % (
                esc(pl.get("cta") or "即将上架"), esc(pl.get("ctaEn") or "Coming soon"), esc(pl.get("cta") or "即将上架"))
            cls = "lp-plat soon"
        else:
            badge = '<span class="lp-badge" data-zh="已上架" data-en="Available">已上架</span>'
            cta = '<a class="lp-cta" href="%s" target="_blank" rel="noopener"><span data-zh="%s" data-en="%s">%s</span>%s</a>' % (
                esc(pl["url"]), esc(pl.get("cta") or "前往"), esc(pl.get("ctaEn") or pl.get("cta") or "Open"),
                esc(pl.get("cta") or "前往"), ARROW_ICON)
            cls = "lp-plat"
        cells.append(
            '<div class="%s"><div class="lp-plat-head"><span class="lp-plat-ico">%s</span>'
            '<h3 data-zh="%s" data-en="%s">%s</h3>%s</div>'
            '<p data-zh="%s" data-en="%s">%s</p>%s</div>'
            % (cls, icon, esc(n), esc(ne), esc(n), badge, esc(d), esc(de), esc(d), cta)
        )
    return (
        '<section id="download"><h2 class="sec" data-zh="下载与平台" data-en="Download &amp; platforms">下载与平台</h2>'
        '<div class="lp-plats">%s</div></section>' % "".join(cells)
    )


def plans_html(app):
    plans = (app.get("landing") or {}).get("plans") or []
    if not plans:
        return ""
    cells = []
    for pl in plans:
        n, ne = pl.get("name", ""), pl.get("nameEn") or pl.get("name", "")
        price, price_en = pl.get("price", ""), pl.get("priceEn") or pl.get("price", "")
        pts, pts_en = pl.get("points") or [], pl.get("pointsEn") or pl.get("points") or []
        lis = []
        for i, pt in enumerate(pts):
            pe = pts_en[i] if i < len(pts_en) else pt
            lis.append('<li data-zh="%s" data-en="%s">%s</li>' % (esc(pt), esc(pe), esc(pt)))
        cls = "lp-plan pro" if pl.get("highlight") else "lp-plan"
        cells.append(
            '<div class="%s"><div class="lp-plan-head"><h3 data-zh="%s" data-en="%s">%s</h3>'
            '<span class="lp-price" data-zh="%s" data-en="%s">%s</span></div>'
            '<ul>%s</ul></div>' % (cls, esc(n), esc(ne), esc(n), esc(price), esc(price_en), esc(price), "".join(lis))
        )
    foot = ""
    if (app.get("landing") or {}).get("plansNote"):
        note = app["landing"]["plansNote"]
        note_en = app["landing"].get("plansNoteEn") or note
        foot = '<p class="lp-plans-note" data-zh="%s" data-en="%s">%s</p>' % (esc(note), esc(note_en), esc(note))
    return (
        '<section><h2 class="sec" data-zh="免费与进阶" data-en="Free &amp; Pro">免费与进阶</h2>'
        '<div class="lp-plans">%s</div>%s</section>' % ("".join(cells), foot)
    )


def faq_html(app):
    faqs = (app.get("landing") or {}).get("faq") or []
    if not faqs:
        return ""
    rows = []
    for f in faqs:
        q, qe = f.get("q", ""), f.get("qEn") or f.get("q", "")
        a, ae = f.get("a", ""), f.get("aEn") or f.get("a", "")
        rows.append(
            '<details class="lp-faq"><summary data-zh="%s" data-en="%s">%s</summary>'
            '<p data-zh="%s" data-en="%s">%s</p></details>'
            % (esc(q), esc(qe), esc(q), esc(a), esc(ae), esc(a))
        )
    return (
        '<section><h2 class="sec" data-zh="常见问题" data-en="FAQ">常见问题</h2>'
        '<div class="lp-faqs">%s</div></section>' % "".join(rows)
    )


def description_html(app):
    zh = app.get("description", "")
    en = app.get("descriptionEn") or zh
    zps = [x.strip() for x in zh.split("\n") if x.strip()]
    eps = [x.strip() for x in en.split("\n") if x.strip()]
    if len(zps) == len(eps) and len(zps) > 1:
        return "".join(
            '<p class="prose" data-zh="%s" data-en="%s">%s</p>' % (esc(a), esc(b), esc(a))
            for a, b in zip(zps, eps)
        )
    return '<p class="prose" data-zh="%s" data-en="%s">%s</p>' % (esc(zh), esc(en), esc(zh))


def changelog_html(app):
    logs = app.get("changelog") or []
    if not logs:
        return ""
    items = []
    for log in logs:
        notes = "".join("<li>%s</li>" % esc(n) for n in (log.get("notes") or []))
        items.append(
            '<div class="log-item">'
            '<div class="log-head"><span class="log-ver">v%s</span>'
            '<span class="log-date">%s</span></div>'
            "<ul>%s</ul></div>"
            % (esc(log.get("version", "")), esc(log.get("date", "")), notes)
        )
    return (
        '<section><h2 class="sec" data-i18n="logs">更新记录</h2><div class="log">%s</div></section>'
        % "".join(items)
    )


def app_row_html(app):
    """右侧软件栏的一行：图标 + 名字 + 一句介绍（文案走前端 10 语种字典）。
    带 direct=true + href 的网页版软件：点一下直接打开对应网页（新窗口）。"""
    slug = app["slug"]
    name = app.get("name", "")
    tagline = app.get("tagline", "")
    if app.get("direct"):
        # 网页版：桌面端显示全名（Curvora 网页版），手机端窄条只留短名（Curvora）
        short = app.get("shortName") or name
        nm = (
            '<b class="sapp-nm">'
            '<span class="sapp-nm-full" data-i18n="app_%s_name">%s</span>'
            '<span class="sapp-nm-short" data-i18n="app_%s_short">%s</span>'
            "</b>"
        ) % (esc(slug), esc(name), esc(slug), esc(short))
    else:
        nm = '<b class="sapp-nm" data-i18n="app_%s_name">%s</b>' % (esc(slug), esc(name))
    body = (
        "%s"
        '<span class="sapp-txt">'
        '%s'
        '<span class="sapp-tag" data-i18n="app_%s_tag">%s</span>'
        "</span>"
    ) % (icon_html(app, "sm"), nm, esc(slug), esc(tagline))
    if app.get("direct") and app.get("href"):
        # data-sso：已登录 yukkof 账号时，site.js 先换一张一次性登录码再带 ?oauth= 跳过去（免再登）
        sso = (' data-sso="%s"' % esc(app["sso"])) if app.get("sso") else ""
        return (
            '<a class="sapp sapp-direct" href="%s"%s target="_blank" rel="noopener">'
            '%s<span class="sapp-go" aria-hidden="true">↗</span></a>'
        ) % (esc(app["href"]), sso, body)
    return '<a class="sapp" href="apps/%s/index.html">%s</a>' % (esc(slug), body)


def _clip_text(s, n):
    s = re.sub(r"\s+", " ", (s or "")).strip()
    return s if len(s) <= n else s[: n - 1].rstrip("，,。.；; ") + "…"


def app_overview_card_html(app):
    """「我的软件」总览页（apps.html）里的原生 App 大卡片：
    封面截图 + 图标 + 名字 + 一句话（10 语种）+ 一段简介（中/英）+ 平台标签 + 查看详情。"""
    slug = app["slug"]
    name = app.get("name", "")
    tagline = app.get("tagline", "")
    zh = (app.get("description") or "").strip()
    en = (app.get("descriptionEn") or zh).strip()
    zh1 = _clip_text(zh.split("\n")[0] if zh else tagline, 88)
    en_lines = [x.strip() for x in en.split("\n") if x.strip()]
    en1 = _clip_text(en_lines[0] if en_lines else zh1, 160)
    # 繁體版也有一份繁体简介（OpenCC s2t；没装 OpenCC 时退回简体）
    try:
        import zh_conv
        zh1_hant = zh_conv.convert(zh1, "zh-hant")
    except Exception:
        zh1_hant = zh1
    shots = []
    for x in (app.get("screenshots") or []):
        if isinstance(x, str) and x:
            shots.append(x)
        elif isinstance(x, dict) and x.get("img"):
            shots.append(x["img"])       # 带说明文字的截图：{"img": ..., "title": ...}
    shot = shots[0] if shots else ""
    if shot:
        media = '<div class="appc-media"><img src="%s" alt="" loading="lazy" decoding="async"></div>' % esc(shot)
    else:
        media = '<div class="appc-media appc-media-empty" aria-hidden="true"></div>'
    icon = app.get("icon") or ""
    ico = (
        '<img class="appc-ico" src="%s" alt="" decoding="async" width="46" height="46">' % esc(icon)
        if icon
        else ""
    )
    plats = "".join('<span class="appc-plat">%s</span>' % esc(p) for p in (app.get("platforms") or []))
    return (
        '<a class="appc" href="apps/%s/index.html">'
        "%s"
        '<div class="appc-body">'
        '<div class="appc-head">%s<div class="appc-ttl">'
        '<h3 class="appc-name" data-i18n="app_%s_name">%s</h3>'
        '<p class="appc-tag" data-i18n="app_%s_tag">%s</p>'
        "</div></div>"
        '<p class="appc-desc" data-zh="%s" data-zh-hant="%s" data-en="%s">%s</p>'
        '<div class="appc-foot"><span class="appc-plats">%s</span>'
        '<span class="appc-more"><span data-i18n="appMore">查看详情</span>'
        '<span class="appc-arrow" aria-hidden="true">→</span></span></div>'
        "</div></a>"
    ) % (
        esc(slug),
        media,
        ico,
        esc(slug),
        esc(name),
        esc(slug),
        esc(tagline),
        esc(zh1),
        esc(zh1_hant),
        esc(en1),
        esc(zh1),
        plats,
    )


def web_overview_card_html(app):
    """总览页里的网页版小卡片（点开直接进对应网页版；已登录时 data-sso 免登录）。"""
    slug = app["slug"]
    name = app.get("name", "")
    tagline = app.get("tagline", "")
    sso = (' data-sso="%s"' % esc(app["sso"])) if app.get("sso") else ""
    icon = app.get("icon") or ""
    ico = (
        '<img class="appw-ico" src="%s" alt="" decoding="async" width="42" height="42">' % esc(icon)
        if icon
        else ""
    )
    return (
        '<a class="appw" href="%s"%s target="_blank" rel="noopener">'
        "%s"
        '<span class="appw-txt">'
        '<b class="appw-name" data-i18n="app_%s_name">%s</b>'
        '<span class="appw-tag" data-i18n="app_%s_tag">%s</span>'
        "</span>"
        '<span class="appw-go"><span data-i18n="appOpen">打开</span>'
        '<span aria-hidden="true">↗</span></span></a>'
    ) % (esc(app.get("href") or "#"), sso, ico, esc(slug), esc(name), esc(slug), esc(tagline))


def nav_user_html(direct_apps):
    """顶栏右上角的账号头像入口。未登录 = 细线人像圆钮；已登录 = 渐变圆形头像（首字母）+ 绿点。
    登录弹层 / 账号菜单的内容由 site.js 按状态现画（文案走它自己的 10 语种字典）。
    data-web：三个网页版的直达配置（href 普通打开用，sso 已登录免登录跳转用），
    统一从 data/apps.json 的 direct 条目来，避免前端再抄一份地址。"""
    web = []
    for a in direct_apps:
        web.append({
            "slug": a["slug"],
            "name": a.get("name", ""),
            "href": a.get("href", ""),
            "sso": a.get("sso") or "",
            "icon": ("{{ASSETS}}" + a["icon"]) if a.get("icon") else "",
        })
    web_attr = esc(json.dumps(web, ensure_ascii=False, separators=(",", ":")))
    return (
        '<div class="nav-user" id="nav-user" data-web="%s">'
        '<button class="user-btn" id="user-btn" type="button" aria-haspopup="dialog" aria-expanded="false"'
        ' aria-label="登录 / 账号" title="登录 / 账号">'
        '<svg class="user-ico" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
        ' stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.6-3.5 3.7-6 7.5-6s6.9 2.5 7.5 6"/></svg>'
        '<span class="user-av" id="user-av" aria-hidden="true" hidden></span>'
        "</button>"
        "</div>"
    ) % web_attr


def nav_web_html(direct_apps):
    """顶栏的网页版登录入口：3 个直达链接（图标 + 短名，窄屏只留图标）。"""
    if not direct_apps:
        return ""
    links = []
    for a in direct_apps:
        slug = a["slug"]
        name = a.get("name", "")
        sso = (' data-sso="%s"' % esc(a["sso"])) if a.get("sso") else ""
        links.append(
            '<a class="nw" href="%s"%s target="_blank" rel="noopener" title="%s">'
            '%s<span class="nw-nm" data-i18n="app_%s_short">%s</span></a>'
            % (esc(a.get("href", "")), sso, esc(name), icon_html(a, "nw-ic"), esc(slug), esc(name))
        )
    return (
        '<div class="nav-web" role="group" aria-label="网页版登录">'
        '<span class="nav-web-label" data-i18n="navWeb">网页登录</span>'
        + "".join(links)
        + "</div>"
    )


# ---------------- 科技新闻 ----------------

TZ = timezone(timedelta(hours=8))


def news_id(it):
    """每条新闻的稳定短 id（原链接的 sha1 前 10 位）；详情页地址 news.html?id=xxx。"""
    nid = (it.get("id") or "").strip()
    if nid:
        return nid
    return hashlib.sha1((it.get("url") or "").encode("utf-8")).hexdigest()[:10]


def news_card_html(it, src_by_id, variant="grid"):
    """一条新闻卡片（variant: lead 头条大卡 / side 副稿 / grid 三列流）。
    配图直接引用原站图片地址；来源标签压在图片左上角；标题 + 作者/时间（头条另带一句摘要）。"""
    ts = int(it.get("ts") or 0)
    if not ts:
        return ""
    src = src_by_id.get(it.get("source"), {})
    tint = src.get("tint") or "#5b6472"
    short = src.get("short") or (it.get("sourceName") or "?")[:2]
    name = src.get("name") or it.get("sourceName") or ""
    dt = datetime.fromtimestamp(ts, TZ)
    date_text = dt.strftime("%m-%d %H:%M")
    iso = dt.isoformat()
    img = (it.get("image") or "").strip()
    thumb = '<span class="nthumb-fb" aria-hidden="true">%s</span>' % esc(short)
    if img.startswith("http"):
        thumb += (
            '<img src="%s" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
            % esc(img)
        )
    if variant == "lead":
        summary = (it.get("summary") or "").strip()
        exc = '<p class="nexc">%s</p>' % esc(summary) if summary else ""
    else:
        exc = ""
    author = (it.get("author") or "").strip()
    by = '<span class="nby">%s</span>' % esc(author) if author else ""
    mt_html = ""
    ttl_attr = ""
    if it.get("video"):
        thumb += '<span class="nvid" aria-hidden="true">▶</span>'
    # TTS-1225 / TTS-META-1225：每张卡片「来源 · 时间」右手边一个「朗读这条」小喇叭
    # （用户 12-25 晚改：从缩略图左下角挪到时间右边）；
    # 点它不会打开文章链接（由 site.js 拦截冒泡）；朗读文本 = 标题 + 短摘要（data-exc）。
    spk = (
        '<span class="nspk" role="button" tabindex="0" aria-label="朗读这条新闻" title="朗读这条新闻">'
        '<svg class="spk-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<path d="M4 9.5v5h3.6l4.4 3.6V5.9L7.6 9.5H4z" fill="currentColor" stroke="none"/>'
        '<path d="M15.5 8.6a4.8 4.8 0 0 1 0 6.8"/><path d="M18.2 6a8.3 8.3 0 0 1 0 12"/></svg>'
        '<svg class="spk-p" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
        '<rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>'
        "</span>"
    )
    speak_exc = re.sub(r"\s+", " ", (it.get("excerpt") or it.get("summary") or "")).strip()[:160]
    # DIRECT-ORIGINAL-1225：点卡片直接在新标签页打开原媒体文章，不再绕站内详情页中转
    orig = (it.get("url") or "").strip()
    return (
        '<a class="ncard ncard-%s" href="%s" target="_blank" rel="noopener nofollow" data-source="%s" data-topic="%s" data-exc="%s">'
        '<figure class="nthumb" style="--tint:%s">%s</figure>'
        '<div class="nbody">'
        '<h3 class="ntitle"%s>%s</h3>%s'
        '<div class="nmeta"><span class="ntag">%s</span>%s%s'
        '<time class="news-time" datetime="%s" data-ts="%d" data-fallback="%s">%s</time>%s'
        "</div></div></a>"
    ) % (
        variant,
        esc(orig),
        esc(it.get("source", "")),
        esc(src.get("topic") or "tech"),
        esc(speak_exc),
        esc(tint),
        thumb,
        ttl_attr,
        esc(it.get("title", "")),
        exc,
        esc(name),
        mt_html,
        by,
        esc(iso),
        ts,
        esc(date_text),
        esc(date_text),
        spk,
    )


# 中文两个版本（简体中文 / 繁體中文）共用全部中文源，只按所选版本转换文字  /* ZH-MERGE-CONVERT-V1 */
ZH_EDITIONS = ("zh-hans", "zh-hant")
ZH_ALT_PAIRS = (
    ("title", "title_alt"), ("summary", "summary_alt"),
    ("excerpt", "excerpt_alt"), ("sourceName", "sourceName_alt"),
)


def edition_item(it, eid):
    """按版本给出要显示的条目：
    · 中文条目：简体版统一用简体文本、繁體版统一用繁體文本（另一份文字存在 title_alt 等）；
    · 外语条目不进中文版（REVERT-TR-1225：机翻方案撤回，各版本只放本语种新闻）。"""
    if eid not in ZH_EDITIONS:
        return it
    script = zh_conv.script_of(it.get("lang") or "zh")
    if not script:
        return it
    want = "hant" if eid == "zh-hant" else "hans"
    if want == script:
        return it
    out = dict(it)
    for src_key, alt_key in ZH_ALT_PAIRS:
        if it.get(alt_key):
            out[src_key] = it[alt_key]
    return out


def edition_sources(src_by_id, eid):
    """来源名 / 短名也按版本转字（如简体版显示「自由时报」、繁體版显示「自由時報」）。"""
    if eid not in ZH_EDITIONS:
        return src_by_id
    out = {}
    for k, s in src_by_id.items():
        if zh_conv.script_of(s.get("lang") or "zh"):
            ns = dict(s)
            for f in ("name", "short"):
                if ns.get(f):
                    ns[f] = zh_conv.convert(ns[f], eid)
            out[k] = ns
        else:
            out[k] = s
    return out


def edition_panel_html(ed, items, src_by_id, first):
    """一个语言版本（Engadget 式）：头条大图 + 右侧 4 条副稿 → 最新报道三列流 → 展开更多。"""
    eid = ed.get("id", "zh")
    hid = "" if first else " hidden"
    attrs = ' lang="%s"' % esc(eid)
    if ed.get("dir"):
        attrs += ' dir="%s"' % esc(ed.get("dir"))
    if not items:
        return (
            '<div class="ed" data-ed="%s"%s>'
            '<p class="news-empty" data-i18n="empty">这个版本暂时没抓到新闻，稍后再来看看。</p>'
            "</div>" % (esc(eid), hid + attrs)
        )
    lead = news_card_html(items[0], src_by_id, "lead")
    side = "".join(news_card_html(it, src_by_id, "side") for it in items[1:5])
    rest = "".join(news_card_html(it, src_by_id, "grid") for it in items[5:])
    return (
        '<div class="ed" data-ed="%s"%s>'
        '<div class="ed-lead">%s<div class="ed-side">%s</div></div>'
        '<div class="ed-latest"><h3 class="ed-latest-title" data-i18n="latest">最新报道</h3></div>'
        '<div class="ed-grid">%s</div>'
        '<div class="ed-more-wrap"><button class="ed-more" type="button" data-i18n="more">展开更多</button></div>'
        "</div>"
    ) % (esc(eid), hid + attrs, lead, side, rest)


def lang_options_html(editions, first_id):
    """顶部语言下拉里的选项（10 个版本，原生语言名）。"""
    out = []
    for ed in editions:
        eid = ed.get("id", "")
        out.append(
            '<button class="lang-opt" type="button" role="option" data-lang="%s" lang="%s" aria-selected="%s">%s</button>'
            % (esc(eid), esc(eid), "true" if eid == first_id else "false", esc(ed.get("label") or eid))
        )
    return "".join(out)


# 品牌：不再用单独的 Y 字母图标（2026-12-25 第七轮）；导航里是等宽粗体字标 yukkof + 渐变光标块
BRAND_CURSOR_HTML = '<span class="brand-cursor" aria-hidden="true"></span>'


TOPIC_I18N = {
    "tech": "topicTech", "biz": "topicBiz", "science": "topicSci", "auto": "topicAuto",
    "game": "topicGame", "health": "topicHealth", "sport": "topicSport",
    "culture": "topicCulture", "society": "topicSociety",
    # MORE-SRC-1226：新聚合的领域（旅游/美食/时尚/猎奇/生活/文学/历史/艺术/设计/音乐/自然/萌宠）
    "travel": "topicTravel", "food": "topicFood", "fashion": "topicFashion", "curious": "topicCurious",
    "life": "topicLife", "books": "topicBooks", "history": "topicHistory", "art": "topicArt",
    "design": "topicDesign", "music": "topicMusic", "nature": "topicNature", "pets": "topicPets",
}


def news_chips_html(sources, items, topics=None):
    """领域筛选 chips（TOPIC-PICK-1226，恢复单选 + 自选）。

    · 一行纯文字标签：最左「全部」（= 全部领域），后面是各领域（只是文字，没有勾选框）；
      再跟着一颗「自选」按钮（带滑杆小图标）——点开弹出「自选领域」面板：
      面板里每个领域都能勾选，带「全选 / 反选」，按「确定」后主行只留下选中的那几个领域，
      列表也只显示这几个领域的新闻；「全部」仍可随时看全部领域。
    · 面板骨架直接输出在行后面（#news-chips 里），选项由 site.js 按当前版本实际有的领域生成。
    """
    present = set(it.get("source") for it in items)
    topic_set = set((s.get("topic") or "tech") for s in sources if s["id"] in present)
    tchips = [
        '<button class="chip chip-topic chip-all" type="button" data-topic-filter="all" aria-pressed="true">'
        '<span class="chip-k" data-i18n="all">全部</span></button>'
    ]
    for t in (topics or []):
        tid = t.get("id")
        if tid not in topic_set:
            continue
        key = TOPIC_I18N.get(tid)
        label = t.get("label") or tid
        attrs = ' data-i18n="%s"' % esc(key) if key else ""
        tchips.append(
            '<button class="chip chip-topic" type="button" data-topic-filter="%s" aria-pressed="false">'
            '<span class="chip-k"%s>%s</span></button>'
            % (esc(tid), attrs, esc(label))
        )
    tchips.append(
        '<button class="chip chip-topic chip-pick" type="button" id="topic-pick-btn" data-topic-filter="pick" '
        'aria-pressed="false" aria-haspopup="dialog" aria-expanded="false" aria-controls="topic-pick">'
        '<svg class="chip-pick-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="2.1" stroke-linecap="round" aria-hidden="true">'
        '<path d="M4 7h8M17 7h3M4 12h2M11 12h9M4 17h10M19 17h1"/>'
        '<circle cx="14.5" cy="7" r="2.2"/><circle cx="8.5" cy="12" r="2.2"/><circle cx="16.5" cy="17" r="2.2"/>'
        '</svg>'
        '<span class="chip-k" data-i18n="pick">自选</span>'
        '<span class="chip-pick-n" id="chip-pick-n" hidden></span></button>'
    )
    picker = (
        '<div class="topic-pick" id="topic-pick" role="dialog" aria-modal="false" '
        'aria-labelledby="tp-title" hidden>'
        '<div class="tp-head">'
        '<span class="tp-title" id="tp-title" data-i18n="pickTitle">自选领域</span>'
        '<button class="tp-close" id="tp-close" type="button" aria-label="取消" data-i18n-label="cancel">'
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" '
        'stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
        '</div>'
        '<div class="tp-tools">'
        '<button class="tp-tool" id="tp-all" type="button" data-i18n="selectAll">全选</button>'
        '<button class="tp-tool" id="tp-inv" type="button" data-i18n="invert">反选</button>'
        '<span class="tp-count" id="tp-count" aria-live="polite"></span>'
        '</div>'
        '<div class="tp-grid" id="tp-grid" role="group"></div>'
        '<div class="tp-foot">'
        '<button class="tp-btn tp-cancel" id="tp-cancel" type="button" data-i18n="cancel">取消</button>'
        '<button class="tp-btn tp-ok" id="tp-ok" type="button" data-i18n="ok">确定</button>'
        '</div>'
        '</div>'
    )
    count = sum(1 for s in sources if s["id"] in present)
    # NOSRC-CHIPS-1225: 只输出领域这一行；「全部来源 + 各媒体」那一行不再出现在页面
    html = (
        '<div class="chips-row chips-topics" id="news-topics" role="group" aria-label="领域筛选">%s</div>%s'
        % ("".join(tchips), picker)
    )
    return html, count


def sources_body_html(editions, sources):
    """新闻来源与版权说明页：按语言版本列出每家媒体的官网 + 公开 RSS 地址。"""
    by_lang = {}
    for s in sources:
        by_lang.setdefault(s.get("lang", "zh"), []).append(s)
    blocks = []
    for ed in editions:
        lst = by_lang.get(ed.get("id")) or []
        if not lst:
            continue
        rows = []
        for s in lst:
            feed = s.get("feed", "")
            host = urllib.parse.urlparse(feed).netloc
            home = ("https://" + host) if host else feed
            rows.append(
                '<a class="src-row" href="%s" target="_blank" rel="noopener nofollow">'
                '<span class="src-dot" style="--tint:%s"></span>'
                '<span class="src-main"><b>%s</b><span class="src-feed">%s</span></span>'
                '<span class="src-go">RSS ↗</span></a>'
                % (esc(home), esc(s.get("tint", "#5b6472")), esc(s.get("name", s.get("id", ""))), esc(feed))
            )
        blocks.append(
            '<section class="src-group"%s><h2>%s<span class="src-count">%d</span></h2>'
            '<div class="src-list">%s</div></section>'
            % (
                (' dir="rtl"' if ed.get("dir") == "rtl" else ""),
                esc(ed.get("label") or ed.get("id")),
                len(lst),
                "".join(rows),
            )
        )
    return "".join(blocks)


# ---------------- 导航与页脚链接 ----------------

def nav_links_html(home, assets, github, email):
    # APPS-PAGE-1225：「我的软件」指向独立总览页 apps.html（不再跳首页右栏 #library）；定价入口已删除
    links = (
        '<a href="%s#news" data-i18n="navNews" data-zh="科技新闻" data-en="Tech News">科技新闻</a>'
        '<a href="%sapps.html" data-i18n="navApps" data-zh="我的软件" data-en="Apps">我的软件</a>'
        # CONTACT-1226：顶栏「联系」改成独立的「合作与联系」页（广告招租 / 商务合作 / 观点投稿 / 版权 / 软件支持）
        '<a href="%scontact.html" data-i18n="navContact" data-zh="联系" data-en="Contact">联系</a>'
    ) % (home, assets, assets)
    return links


def footer_links_html(home, assets, github, email):
    # APPS-PAGE-1225：页脚「我的软件」同样指向 apps.html；「定价」入口已删除
    links = (
        '<a href="%s#news" data-i18n="footerNews" data-zh="科技新闻" data-en="Tech News">科技新闻</a>'
        '<a href="%sapps.html" data-i18n="footerApps" data-zh="我的软件" data-en="Apps">我的软件</a>'
        '<a href="%spotato/" data-i18n="footerOne" data-zh="一件清单" data-en="OneTodo">一件清单</a>'
        '<a href="%sterms.html" data-i18n="footerTerms" data-zh="服务条款" data-en="Terms">服务条款</a>'
        '<a href="%sprivacy.html" data-i18n="footerPrivacy" data-zh="隐私政策" data-en="Privacy">隐私政策</a>'
        '<a href="%ssources.html" data-i18n="footerSources" data-zh="新闻来源" data-en="News sources">新闻来源</a>'
    ) % (home, assets, assets, assets, assets, assets)
    if email:
        links += '<a href="mailto:%s">%s</a>' % (esc(email), esc(email))
    return links


def read(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


_ASSET_VER = {}


def _asset_ver(rel):
    """ASSET-VER-1226：给 site.css / site.js / doc.css 带一个内容哈希 ?v=xxx，
    避免浏览器继续用旧缓存（改完样式用户那边要强刷才生效的问题）。"""
    if rel not in _ASSET_VER:
        try:
            with open(os.path.join(BASE, rel), "rb") as f:
                _ASSET_VER[rel] = hashlib.md5(f.read()).hexdigest()[:8]
        except Exception:
            _ASSET_VER[rel] = ""
    return _ASSET_VER[rel]


def bust_assets(html):
    def rep(m):
        rel = m.group(1)
        v = _asset_ver("assets/" + rel)
        return ('assets/%s?v=%s"' % (rel, v)) if v else m.group(0)

    return re.sub(r'assets/((?:site|doc)\.(?:css|js))"', rep, html)


def write(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if path.endswith(".html"):
        content = bust_assets(content)
    # 固定写 LF：Windows 本地 build 与 GitHub Actions（Linux）产出一致，避免整文件换行符来回改写  /* newline_always_lf */
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(content)


def main():
    if not os.path.exists(DATA):
        print("[错误] 找不到 data/apps.json")
        sys.exit(1)

    with open(DATA, "r", encoding="utf-8") as f:
        try:
            data = json.load(f)
        except json.JSONDecodeError as e:
            print("[错误] apps.json 格式有问题，第 %d 行第 %d 列：%s" % (e.lineno, e.colno, e.msg))
            print("       常见原因：少了逗号、多了一个逗号、引号用了中文引号。")
            sys.exit(1)

    site = data.get("site", {})
    apps = [a for a in data.get("apps", []) if a.get("slug")]
    page_apps = [a for a in apps if not a.get("direct")]
    year = datetime.now().year

    # ---- 科技新闻：只读各家公开 RSS，失败自动退回本地缓存 ----
    # 新闻领域（领域筛选 chips 用）：从 news_sources.json 的 topics 读
    news_topics = []
    sources = []
    news_data = {"updatedAt": "", "items": []}
    try:
        with open(os.path.join(BASE, "data", "news_sources.json"), "r", encoding="utf-8") as f:
            news_topics = json.load(f).get("topics") or []
    except Exception:
        news_topics = []
    try:
        import news as news_mod
        sources = news_mod.load_sources()
        if os.environ.get("YUKKOF_NO_REFRESH") == "1":
            # 只重排页面、不联网抓新闻（改模板 / 样式时用：YUKKOF_NO_REFRESH=1 python build.py）
            with open(os.path.join(BASE, "data", "news.json"), "r", encoding="utf-8") as f:
                news_data = json.load(f)
        else:
            news_data = news_mod.refresh()
    except Exception as e:
        print("[提示] 新闻更新失败，改用本地缓存：%s" % e)
        try:
            with open(os.path.join(BASE, "data", "news.json"), "r", encoding="utf-8") as f:
                news_data = json.load(f)
        except Exception:
            pass
        try:
            with open(os.path.join(BASE, "data", "news_sources.json"), "r", encoding="utf-8") as f:
                sources = json.load(f).get("sources", [])
        except Exception:
            sources = []

    src_by_id = dict((s["id"], s) for s in sources)
    # 没图的不上页面（news.py 已经过滤过一遍，这里再兜一道底）  /* _fix_news_archive */
    news_items = [it for it in (news_data.get("items") or []) if (it.get("image") or "").startswith("http")]
    news_chips, source_count = news_chips_html(sources, news_items, news_topics)

    # 分语言版本：每个版本一块面板（头条大卡 + 卡片流），tab 切换
    try:
        import news as news_mod
        editions = news_mod.load_editions()
    except Exception:
        editions = [{"id": "zh", "label": "中文"}]
    by_lang = {}
    for it in news_items:
        by_lang.setdefault(it.get("lang") or "zh", []).append(it)
    # ZH-MERGE-CONVERT-V1：全部中文源（大陆简体 + 台港繁体）合成一批，简体版 / 繁體版共用；
    # 选哪个版本，就把标题和摘要转成哪种文字显示（不改原文内容，只换字）。
    # REVERT-TR-1225：撤回机翻，每个语言版本只放本语种新闻（中文版只放中文源）。
    zh_all = sorted(
        [it for it in news_items if (it.get("lang") or "").startswith("zh")],
        key=lambda x: x.get("ts", 0),
        reverse=True,
    )

    def panel_items(ed):
        eid = ed.get("id")
        if eid in ZH_EDITIONS:
            return [edition_item(it, eid) for it in zh_all]
        return by_lang.get(eid, [])

    active_editions = [ed for ed in editions if panel_items(ed)]
    if not active_editions:
        active_editions = editions[:1] or [{"id": "zh", "label": "中文"}]
    lang_options = lang_options_html(active_editions, active_editions[0].get("id"))
    news_panels = "".join(
        edition_panel_html(ed, panel_items(ed), edition_sources(src_by_id, ed.get("id", "")), i == 0)
        for i, ed in enumerate(active_editions)
    )
    updated_raw = (news_data.get("updatedAt") or "").strip()
    news_updated = updated_raw[5:16] if len(updated_raw) >= 16 else (updated_raw or "—")

    index_tpl = read(os.path.join(TPL, "index.html"))
    app_tpl = read(os.path.join(TPL, "app.html"))

    platforms = []
    for a in apps:
        for p in a.get("platforms", []):
            if p not in platforms:
                platforms.append(p)
    platforms.sort()

    # hidden: 只生成自己的下载页（/apps/<slug>/），不上首页「我的软件」列表、不算进 APP_COUNT
    store_apps = [a for a in apps if not a.get("direct") and not a.get("hidden") and a.get("kind") != "extension"]
    ext_apps = [a for a in apps if not a.get("direct") and not a.get("hidden") and a.get("kind") == "extension"]
    direct_apps = [a for a in apps if a.get("direct")]
    # 右侧栏拆成两块：上面「网页版 · 直接登录」，下面「我的软件」（原生 App + 浏览器扩展），明确隔开
    side_apps = "".join(app_row_html(a) for a in store_apps + ext_apps).replace("{{ASSETS}}", "")
    if not side_apps:
        side_apps = '<p class="side-empty">还没有软件，去 data/apps.json 里加一个吧。</p>'
    web_apps = "".join(app_row_html(a) for a in direct_apps).replace("{{ASSETS}}", "")
    nav_web = nav_web_html(direct_apps).replace("{{ASSETS}}", "")

    github = (site.get("github") or "").strip()
    email = (site.get("email") or "").strip()

    def split_tag(text):
        for sep in ("，", ", "):
            if sep in text:
                a, b = text.split(sep, 1)
                return a + ("，" if sep == "，" else ","), b.strip()
        return text, ""

    t1, t2 = split_tag(site.get("tagline", ""))
    t1e, t2e = split_tag(site.get("taglineEn", "") or site.get("tagline", ""))

    common = {
        "SITE_NAME": esc(site.get("name", "我的软件")),
        "SITE_NAME_EN": esc(site.get("nameEn", "") or site.get("name", "我的软件")),
        "BRAND_LETTER": esc(site.get("brandLetter", "S")),
        "BRAND_CURSOR": BRAND_CURSOR_HTML,
        "BRAND_WORDMARK": esc((site.get("nameEn") or site.get("name") or "yukkof").lower()),
        "EDITION_COUNT": len(active_editions),
        "TAGLINE": esc(site.get("tagline", "")),
        "TAGLINE_EN": esc(site.get("taglineEn", "") or site.get("tagline", "")),
        "TAGLINE_1": esc(t1),
        "TAGLINE_2": esc(t2),
        "TAGLINE_1_EN": esc(t1e),
        "TAGLINE_2_EN": esc(t2e),
        "INTRO": esc(site.get("intro", "")),
        "INTRO_EN": esc(site.get("introEn", "") or site.get("intro", "")),
        "COPYRIGHT": esc(site.get("copyright", "")),
        "COPYRIGHT_EN": esc(site.get("copyrightEn", "") or site.get("copyright", "")),
        "EMAIL": esc(email),
        "GITHUB": esc(github),
        "YEAR": year,
        "APP_COUNT": len(store_apps) + len(ext_apps),
        "STORE_COUNT": len(store_apps),
        "EXT_COUNT": len(ext_apps),
        "WEB_COUNT": len(direct_apps),
        "PLATFORM_COUNT": len(platforms),
        "SOURCE_COUNT": source_count,
        "NAV_USER": nav_user_html(direct_apps),
    }

    index_html = render(
        index_tpl,
        dict(
            common,
            ASSETS="",
            NAV_LINKS=nav_links_html("", "", github, email),
            NAV_WEB=nav_web,
            FOOTER_LINKS=footer_links_html("", "", github, email),
            LANG_OPTIONS=lang_options,
            NEWS_CHIPS=news_chips,
            NEWS_PANELS=news_panels,
            NEWS_UPDATED=esc(news_updated),
            SIDE_APPS=side_apps,
            WEB_APPS=web_apps,
        ),
    )
    write(os.path.join(BASE, "index.html"), index_html)

    # 条款 / 隐私 / 新闻来源（放在根目录，路径不带前缀）；定价页已删除（APPS-PAGE-1225）
    doc_pages = []
    sources_body = sources_body_html(editions, sources)
    for name in ("terms", "privacy", "app-privacy", "arcuva-privacy", "sources", "contact", "news"):
        tpl_path = os.path.join(TPL, name + ".html")
        if not os.path.exists(tpl_path):
            continue
        doc = render(
            read(tpl_path),
            dict(
                common,
                ASSETS="",
                NAV_LINKS=nav_links_html("index.html", "", github, email),
                FOOTER_LINKS=footer_links_html("index.html", "", github, email),
                LANG_OPTIONS=lang_options,
                SOURCES_BODY=sources_body,
            ),
        )
        write(os.path.join(BASE, name + ".html"), doc)
        doc_pages.append(name + ".html")

    # 「我的软件」总览页（apps.html）：顶栏 / 页脚点「我的软件」打开这一页
    apps_tpl_path = os.path.join(TPL, "apps.html")
    if os.path.exists(apps_tpl_path):
        hero_plats = "".join('<span class="apps-plat-chip">%s</span>' % esc(p) for p in platforms)
        apps_doc = render(
            read(apps_tpl_path),
            dict(
                common,
                ASSETS="",
                NAV_LINKS=nav_links_html("index.html", "", github, email),
                FOOTER_LINKS=footer_links_html("index.html", "", github, email),
                LANG_OPTIONS=lang_options,
                APPS_GRID="".join(app_overview_card_html(a) for a in store_apps),
                EXT_GRID="".join(app_overview_card_html(a) for a in ext_apps),
                WEB_GRID="".join(web_overview_card_html(a) for a in direct_apps),
                HERO_PLATS=hero_plats,
            ),
        )
        write(os.path.join(BASE, "apps.html"), apps_doc)
        doc_pages.append("apps.html")

    for a in page_apps:
        body = render(
            app_tpl,
            dict(
                common,
                ASSETS="{{ASSETS}}",
                NAV_LINKS=nav_links_html("{{ASSETS}}index.html", "{{ASSETS}}", github, email),
                FOOTER_LINKS=footer_links_html("{{ASSETS}}index.html", "{{ASSETS}}", github, email),
                NAME=esc(a.get("name", "")),
                NAME_EN=esc(a.get("nameEn", "") or a.get("name", "")),
                APP_TAGLINE=esc(a.get("tagline", "")),
                APP_TAGLINE_EN=esc(a.get("taglineEn", "") or a.get("tagline", "")),
                ICON=icon_html(a),
                PILLS=pills_html(a),
                DESCRIPTION=esc(a.get("description", "")),
                DESCRIPTION_EN=esc(a.get("descriptionEn", "") or a.get("description", "")),
                DESC=description_html(a),
                VIDEOS=videos_html(a),
                HEAD_ACTIONS=head_actions_html(a),
                FEATURES=features_html(a),
                SHOTS=shots_html(a),
                PLATFORMS=platforms_html(a),
                PLANS=plans_html(a),
                FAQ=faq_html(a),
                SPEC=spec_rows(a),
                DL=download_html(a),
                CHANGELOG=changelog_html(a),
            ),
        )
        body = body.replace("{{ASSETS}}", "../../")
        body = body.replace("{{NAME}}", esc(a.get("name", "")))
        write(os.path.join(BASE, "apps", a["slug"], "index.html"), body)

    # 只清掉以前由本脚本生成、现在已不在 apps.json 里的软件目录；
    # 手工放的目录（例如 apps/quote-tool）不动。
    state_path = os.path.join(BASE, "data", "generated_apps.json")
    try:
        with open(state_path, "r", encoding="utf-8") as f:
            prev_generated = json.load(f)
        if not isinstance(prev_generated, list):
            prev_generated = []
    except Exception:
        prev_generated = []
    keep = set(a["slug"] for a in page_apps)
    apps_dir = os.path.join(BASE, "apps")
    if os.path.isdir(apps_dir):
        for d in os.listdir(apps_dir):
            full = os.path.join(apps_dir, d)
            if os.path.isdir(full) and d in prev_generated and d not in keep:
                shutil.rmtree(full, ignore_errors=True)
    try:
        write(state_path, json.dumps(sorted(keep), ensure_ascii=False, indent=2))
    except Exception:
        pass

    print("生成完成：%d 个软件页面 + 1 个首页（另有 %d 个网页版直达入口）；新闻 %d 条（%d 个来源，更新于 %s）" % (
        len(page_apps), len(direct_apps), len(news_items), source_count, news_updated))
    if doc_pages:
        print("文档页：" + "、".join(doc_pages))
    print("首页：%s" % os.path.join(BASE, "index.html"))


if __name__ == "__main__":
    main()
