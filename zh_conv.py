# -*- coding: utf-8 -*-
"""
繁简转换（ZH-MERGE-CONVERT-V1）

背景：中文新闻源里既有大陆的简体媒体，也有台湾 / 香港的繁体媒体。
单独按地区拆成两个版本时，各自的来源都太少；改成两个版本共用全部中文源，
显示时按用户选的版本统一文字：
  · 简体中文版（zh-hans）→ 全部转成简体（OpenCC t2s）
  · 繁體中文版（zh-hant）→ 全部转成繁體（OpenCC s2t，只换字不换词）
只做字对字的繁简转换，不改原意、不替换地区用词；原文标题仍保留在 news.json 里。

依赖：opencc-python-reimplemented（pip install opencc-python-reimplemented）
没装时 convert() 原样返回，网站照样能构建，只是不能自动转字。
"""

import threading

_lock = threading.Lock()
_cc = {}
_ok = None

CONFIGS = {"zh-hans": "t2s", "zh-hant": "s2t"}


def available():
    """opencc 是否可用（只探测一次）。"""
    global _ok
    if _ok is not None:
        return _ok
    with _lock:
        if _ok is None:
            try:
                import opencc  # noqa: F401
                _ok = True
            except Exception:
                _ok = False
    return _ok


def _converter(target):
    cfg = CONFIGS.get(target)
    if not cfg:
        return None
    with _lock:
        cc = _cc.get(target)
        if cc is None:
            try:
                from opencc import OpenCC
                cc = OpenCC(cfg)
            except Exception:
                cc = False
            _cc[target] = cc
        return cc or None


def convert(text, target):
    """把 text 转到 target 文字：target = 'zh-hans'（简体）或 'zh-hant'（繁體）。
    非中文字符、空串、没装 opencc 时原样返回。"""
    text = text or ""
    if not text or target not in CONFIGS:
        return text
    cc = _converter(target)
    if not cc:
        return text
    try:
        return cc.convert(text)
    except Exception:
        return text


def script_of(lang):
    """条目的原文文字：'hans' / 'hant' / ''（非中文）。"""
    lg = (lang or "").split("-")[0]
    if lg != "zh":
        return ""
    return "hant" if (lang or "").lower() == "zh-hant" else "hans"
