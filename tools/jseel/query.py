#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""JSEEL 数据查询：在 SQLite 索引上查词、看变体、校对词形。

只依赖标准库。查询顺序：
    1. IAST 精确匹配
    2. IAST 前缀匹配
    3. 归一化骨架匹配（折叠长短音与 ś/ṣ/s、ṇ/n、ṭ/t、ṃ/m 等）

用法示例：
    python query.py anāśrava
    python query.py anāśrava --variants
    python query.py abaft --dict en-sa
    python query.py prajñā --dict sa-en --src mw --limit 5
    python query.py anasrava --exact
    python query.py --stats
"""

import argparse
import os
import sqlite3
import sys
import unicodedata

DEFAULT_DB = r"E:\QKMansion\CSX10\w\JSEEL备份\jseel.db"

FOLD = {
    "ś": "s", "ṣ": "s", "ṅ": "n", "ñ": "n",
    "ṭ": "t", "ḍ": "d", "ṇ": "n",
    "ṃ": "m", "ṁ": "m", "ḥ": "h",
    "ṛ": "r", "ṝ": "r", "ḷ": "l", "ḹ": "l",
    "ā": "a", "ī": "i", "ū": "u", "ē": "e", "ō": "o",
}

DICT_LABEL = {"sa-en": "梵英", "en-sa": "英梵", "sa-sa": "梵梵"}


def skeleton(text):
    if not text:
        return ""
    s = unicodedata.normalize("NFD", text)
    out = []
    for ch in s:
        if unicodedata.combining(ch):
            continue
        out.append(FOLD.get(ch, ch))
    return "".join(out).lower().strip()


def open_db(path):
    if not os.path.exists(path):
        sys.exit("找不到索引库：%s\n请先运行 build_index.py" % path)
    return sqlite3.connect(path)


def rows_of(db, sql, args):
    return db.execute(sql, args).fetchall()


SELECT = ("SELECT dict,src,iast,deva,slp1,head,body,pc,hom,redirect,sid FROM entry")


def _filters(dicts, src):
    """把词典/来源条件下推到 SQL，避免 LIMIT 先截断再被 Python 过滤掉。"""
    where = ""
    args = []
    if dicts:
        where += " AND dict IN (%s)" % ",".join("?" * len(dicts))
        args.extend(sorted(dicts))
    if src:
        where += " AND src = ?"
        args.append(src)
    return where, args


def search(db, word, dicts, src, limit, exact):
    w = word.strip()
    key = skeleton(w)
    extra, fargs = _filters(dicts, src)

    def q(cond, params):
        return rows_of(
            db,
            "%s WHERE %s%s ORDER BY length(iast),dict,src LIMIT ?"
            % (SELECT, cond, extra),
            params + fargs + [limit])

    exact_rows = q("lower(iast)=lower(?)", [w])
    prefix_rows = [] if exact else q("iast LIKE ?", [w + "%"])
    key_rows = [] if exact else q("key=?", [key])

    def dedupe(rs):
        out, seen = [], set()
        for r in rs:
            sig = (r[0], r[1], r[2], r[7], r[8])
            if sig in seen:
                continue
            seen.add(sig)
            out.append(r)
        return out

    return dedupe(exact_rows), dedupe(prefix_rows), dedupe(key_rows), key


def show(rows, full, width, db=None):
    prev = None
    for dict_, src, iast, deva, slp1, head, body, pc, hom, redirect, sid in rows:
        if dict_ != prev:
            print("  ── %s ──" % (DICT_LABEL.get(dict_, dict_)))
            prev = dict_
        tag = "[%s]" % src
        line = "   %s %-14s" % (tag, iast or "—")
        if deva:
            line += " %s" % deva
        if slp1 and slp1 != iast:
            line += "  slp1=%s" % slp1
        if pc:
            line += "  %s" % pc
        if hom:
            line += "  同名项%s" % hom
        print(line)
        if redirect:
            target = ""
            if db is not None:
                r = db.execute(
                    "SELECT iast FROM entry WHERE dict=? AND sid=? LIMIT 1",
                    (dict_, redirect)).fetchone()
                if r:
                    target = r[0]
            print("       ↳ 转条 → %s" % (target or redirect))
        if body:
            text = body if full else body[:width] + ("…" if len(body) > width else "")
            print("       %s" % text.replace("\n", " "))


def variants(db, key, dicts, src):
    rows = rows_of(
        db,
        "SELECT dict,src,iast,COUNT(*) FROM entry WHERE key=? "
        "GROUP BY dict,src,iast ORDER BY dict,src,iast",
        (key,))
    rows = [r for r in rows
            if (not dicts or r[0] in dicts) and (not src or r[1] == src)]
    if not rows:
        return False
    print("骨架 %s 下的全部词形：" % key)
    for dict_, src, iast, n in rows:
        print("   %-14s %-6s %-5s ×%d" % (iast, dict_, src, n))
    return True


def stats(db):
    print("总条目：%d" % db.execute("SELECT COUNT(*) FROM entry").fetchone()[0])
    print()
    print("按词典 / 来源：")
    for dict_, src, n in db.execute(
            "SELECT dict,src,COUNT(*) FROM entry GROUP BY dict,src ORDER BY dict,src"):
        print("   %-6s %-6s %8d" % (dict_, src, n))


def main():
    ap = argparse.ArgumentParser(description="JSEEL 词典查询")
    ap.add_argument("word", nargs="?")
    ap.add_argument("--db", default=DEFAULT_DB)
    ap.add_argument("--dict", default=None,
                    help="sa-en / en-sa / sa-sa，逗号分隔，默认全部")
    ap.add_argument("--src", default=None, help="来源代号，如 mw / ap / skd")
    ap.add_argument("--limit", type=int, default=20)
    ap.add_argument("--width", type=int, default=220)
    ap.add_argument("--full", action="store_true", help="不截断释义")
    ap.add_argument("--exact", action="store_true", help="只做精确匹配")
    ap.add_argument("--variants", action="store_true", help="列出同骨架的全部词形")
    ap.add_argument("--stats", action="store_true")
    a = ap.parse_args()

    db = open_db(a.db)
    if a.stats:
        stats(db)
        return
    if not a.word:
        ap.print_help()
        return

    dicts = set(d.strip() for d in a.dict.split(",")) if a.dict else None

    if a.variants:
        ok = variants(db, skeleton(a.word), dicts, a.src)
        if not ok:
            print("骨架 %s 下没有条目。" % skeleton(a.word))
        return

    ex, pre, key, key_s = search(db, a.word, dicts, a.src, a.limit, a.exact)

    if ex:
        print("■ %s   精确匹配 %d 条" % (a.word, len(ex)))
        show(ex, a.full, a.width, db)
        return

    if pre or key:
        print("■ %s   精确无命中；骨架=%s" % (a.word, key_s))
    else:
        print("■ %s   无命中（骨架=%s）" % (a.word, key_s))
        return

    if pre:
        print("\n── 前缀匹配 %d 条 ──" % len(pre))
        show(pre, a.full, a.width, db)
    if key:
        same = [r for r in key if r[2] != a.word]
        if same:
            print("\n── 变体匹配 %d 条 ──" % len(key))
            show(key, a.full, a.width, db)


if __name__ == "__main__":
    main()
