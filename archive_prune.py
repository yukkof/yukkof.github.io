# -*- coding: utf-8 -*-
"""archive_prune.py — 归档容量守护（ARCHIVE-CAP-V1）

思路：
  · 给 data/archive 设一个容量上限（默认 180 MB）。
  · 没到上限：什么都不做（平时不删东西）。
  · 一旦超过上限：从最老的月份开始删，删到「低水位」（默认 120 MB）就停，
    不是一次全删光；永远保留最近 MIN_KEEP_MONTHS 个月（默认 2 个月）。
  · 万一最近几个月本身就超上限：再从最老那个月的分片里按时间删最早的条目，
    每个月至少留 MIN_KEEP_ITEMS 条（默认 30 条）。
  · 删除月份时同步更新 data/archive/index.json，前端详情页兜底查询不受影响。
  · 被 news.py 的 refresh() 自动调用（每次自动更新都顺手守一遍），
    也可以手动运行：python archive_prune.py [--cap 180 --low 120] [--dry-run]
"""

import argparse
import json
import os
import sys
from datetime import datetime

BASE = os.path.dirname(os.path.abspath(__file__))
ARCHIVE_DIR = os.path.join(BASE, "data", "archive")
INDEX_PATH = os.path.join(ARCHIVE_DIR, "index.json")

CAP_MB = 180.0          # 归档目录硬上限（MB）
LOW_MB = 120.0          # 超上限后删到多少 MB 停手（低水位）
MIN_KEEP_MONTHS = 2     # 无论多大，至少留最近几个月
MIN_KEEP_ITEMS = 30     # 单月兜底裁剪时，每个月至少留多少条

MB = 1024 * 1024


def _month_files(archive_dir):
    """返回 [(月份, 路径, 字节数)]，按月份从旧到新排。"""
    out = []
    if not os.path.isdir(archive_dir):
        return out
    for fn in os.listdir(archive_dir):
        if not (fn.startswith("news-") and fn.endswith(".json")):
            continue
        m = fn[len("news-"):-len(".json")]
        # 只认 YYYY-MM，避免误删别的文件
        if len(m) != 7 or m[4] != "-" or not (m[:4].isdigit() and m[5:].isdigit()):
            continue
        p = os.path.join(archive_dir, fn)
        try:
            out.append((m, p, os.path.getsize(p)))
        except OSError:
            pass
    out.sort(key=lambda x: x[0])
    return out


def _index_path(archive_dir):
    return os.path.join(archive_dir, "index.json")


def _read_index(archive_dir):
    try:
        with open(_index_path(archive_dir), "r", encoding="utf-8") as f:
            d = json.load(f)
        if isinstance(d, dict) and isinstance(d.get("months"), dict):
            return d
    except Exception:
        pass
    return {"v": 1, "months": {}}


def _write_index(archive_dir, months):
    """months: {月份: [id,...]} 或 {"月份": "id,id"}；按月份倒序写回。"""
    old = _read_index(archive_dir)
    out = {"v": old.get("v", 1), "months": {}}
    for m in sorted(months.keys(), reverse=True):
        v = months[m]
        if isinstance(v, list):
            out["months"][m] = ",".join(str(x) for x in v)
        else:
            out["months"][m] = v
    body = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    p = _index_path(archive_dir)
    try:
        with open(p, "r", encoding="utf-8") as f:
            if f.read() == body:
                return
    except Exception:
        pass
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write(body)
    os.replace(tmp, p)


def _trim_month(month, path, need_free, min_keep, dry_run=False):
    """把某个分片里最旧的条目删掉，直到释放 >= need_free 字节（至少留 min_keep 条）。
    返回 (释放字节数, 删除条数, 剩余条数)。"""
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception:
        return 0, 0, 0
    items = data.get("items") or []
    if len(items) <= min_keep:
        return 0, 0, len(items)
    items = sorted(items, key=lambda it: int(it.get("ts") or 0))  # 旧 → 新
    # 每条序列化后的真实字节数（含逗号）
    sizes = [len(json.dumps(it, ensure_ascii=False, separators=(",", ":")).encode("utf-8")) + 1 for it in items]
    drop = 0
    freed = 0
    while drop < len(items) - min_keep and freed < need_free:
        freed += sizes[drop]
        drop += 1
    if drop <= 0:
        return 0, 0, len(items)
    kept = items[drop:]
    freed_cut = sum(sizes[:drop])
    new_body = json.dumps({"m": month, "items": kept}, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if not dry_run:
        # 用实际新旧文件大小差修正估算
        try:
            olds = os.path.getsize(path)
        except OSError:
            olds = 0
        tmp = path + ".tmp"
        with open(tmp, "wb") as f:
            f.write(new_body)
            if not new_body.endswith(b"\n"):
                f.write(b"\n")
        os.replace(tmp, path)
        try:
            freed_cut = max(0, olds - os.path.getsize(path))
        except OSError:
            pass
        idx = _read_index(os.path.dirname(path))
        idx_months = idx.get("months") or {}
        idx_months[month] = ",".join(str(it.get("id") or "") for it in kept)
        _write_index(os.path.dirname(path), idx_months)
    return freed_cut, drop, len(kept)


def prune(cap_mb=CAP_MB, low_mb=LOW_MB, min_keep_months=MIN_KEEP_MONTHS,
          min_keep_items=MIN_KEEP_ITEMS, archive_dir=None, dry_run=False, verbose=False):
    """执行容量守护。永远不抛异常（出错只打印并返回结果）。"""
    archive_dir = archive_dir or ARCHIVE_DIR
    cap = max(0.0, float(cap_mb)) * MB
    low = max(0.0, min(float(low_mb), float(cap_mb))) * MB
    files = _month_files(archive_dir)
    before = sum(sz for _, _, sz in files)
    total = before
    res = {
        "before_kb": round(before / 1024.0, 1),
        "after_kb": round(before / 1024.0, 1),
        "changed": False,
        "dropped_months": [],
        "trimmed_months": [],
        "warn": "",
    }
    if not files or total <= cap:
        if verbose:
            print("  归档容量 %.1f KB，未超过上限 %g MB，无需清理" % (before / 1024.0, float(cap_mb)))
        return res

    month_list = [m for m, _, _ in files]
    size_by_m = dict((m, sz) for m, _, sz in files)
    path_by_m = dict((m, p) for m, p, _ in files)
    # 最近 N 个月无论如何不整月删
    protected = set(month_list[-max(1, int(min_keep_months)):])

    # 1) 整月删除：从最老开始，删到低水位就停，不动受保护月份
    for m in month_list:
        if total <= low:
            break
        if m in protected:
            continue
        sz = size_by_m.get(m, 0)
        res["dropped_months"].append(m)
        total -= sz
        if not dry_run:
            try:
                os.remove(path_by_m[m])
            except OSError as e:
                res["warn"] = "删除 %s 失败：%s" % (m, e)
        if verbose:
            print("  归档超上限：删除最老分片 %s（%.1f KB）" % (m, sz / 1024.0))

    # 2) 兜底：只剩受保护月份仍超上限 → 从最老那个月分片内部删最早的条目
    if total > cap:
        for m in month_list:
            if total <= low:
                break
            if m not in protected:
                continue
            if not os.path.exists(path_by_m[m]):
                continue
            need = int(total - low)
            freed, ndrop, nleft = _trim_month(m, path_by_m[m], need, max(1, int(min_keep_items)), dry_run=dry_run)
            if ndrop > 0:
                total -= freed
                res["trimmed_months"].append({"month": m, "dropped": ndrop, "left": nleft})
                if verbose:
                    print("  归档仍超上限：%s 内删掉最早 %d 条（留 %d 条，释放约 %.1f KB）" % (
                        m, ndrop, nleft, freed / 1024.0))
            else:
                break

    # 3) 同步索引：去掉已删月份（保留其余月份的原有 id 映射）
    if not dry_run and res["dropped_months"]:
        idx = _read_index(archive_dir)
        months = idx.get("months") or {}
        for m in res["dropped_months"]:
            months.pop(m, None)
        _write_index(archive_dir, months)

    # 4) 顺手清理遗留的 .tmp
    if not dry_run and os.path.isdir(archive_dir):
        for fn in os.listdir(archive_dir):
            if fn.endswith(".tmp"):
                try:
                    os.remove(os.path.join(archive_dir, fn))
                except OSError:
                    pass

    res["after_kb"] = round(total / 1024.0, 1)
    res["changed"] = bool(res["dropped_months"] or res["trimmed_months"])
    if total > cap:
        res["warn"] = res["warn"] or "清理后仍超过上限（%.1f KB > %g MB），请检查是否有异常大文件" % (
            total / 1024.0, float(cap_mb))
    if verbose:
        print("  归档容量：%.1f KB → %.1f KB（上限 %g MB / 低水位 %g MB）%s" % (
            before / 1024.0, total / 1024.0, float(cap_mb), float(low_mb),
            ("，警告：" + res["warn"]) if res["warn"] else ""))
    return res


def status(archive_dir=None):
    archive_dir = archive_dir or ARCHIVE_DIR
    files = _month_files(archive_dir)
    total = sum(sz for _, _, sz in files)
    idx = _read_index(archive_dir)
    print("归档目录：%s" % archive_dir)
    print("分片数：%d 个，合计 %.1f KB（%.2f MB）" % (len(files), total / 1024.0, total / MB))
    for m, p, sz in files:
        print("  %s  %8.1f KB" % (m, sz / 1024.0))
    print("索引月份：%s" % (", ".join(sorted((idx.get("months") or {}).keys(), reverse=True)) or "（无）"))
    print("上限 %g MB → 低水位 %g MB；至少保留最近 %d 个月" % (CAP_MB, LOW_MB, MIN_KEEP_MONTHS))


def main(argv=None):
    ap = argparse.ArgumentParser(description="归档容量守护：超过上限就删最老的一部分，循环维持")
    ap.add_argument("--cap", type=float, default=CAP_MB, help="容量上限 MB（默认 %.0f）" % CAP_MB)
    ap.add_argument("--low", type=float, default=LOW_MB, help="删到多少 MB 停手（默认 %.0f）" % LOW_MB)
    ap.add_argument("--keep-months", type=int, default=MIN_KEEP_MONTHS, help="至少保留最近几个月")
    ap.add_argument("--keep-items", type=int, default=MIN_KEEP_ITEMS, help="单月兜底裁剪时每月至少留几条")
    ap.add_argument("--dir", default=None, help="归档目录（默认 data/archive，测试用）")
    ap.add_argument("--dry-run", action="store_true", help="只预览，不删文件")
    ap.add_argument("--status", action="store_true", help="只看当前占用，不清理")
    args = ap.parse_args(argv)
    if args.status:
        status(args.dir)
        return 0
    r = prune(cap_mb=args.cap, low_mb=args.low, min_keep_months=args.keep_months,
              min_keep_items=args.keep_items, archive_dir=args.dir,
              dry_run=args.dry_run, verbose=True)
    if args.dry_run:
        print("（预览模式：没有改任何文件）")
    if r.get("warn"):
        print("警告：%s" % r["warn"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
