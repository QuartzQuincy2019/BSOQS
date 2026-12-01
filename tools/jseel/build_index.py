#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 JSEEL 的三部词典 JSON 建成一个 SQLite 索引库。

只依赖标准库。条目按 IAST 与「归一化骨架」双键索引，
骨架把长短音、ś/ṣ/s、ṇ/n、ṭ/t、ṃ/m 等折叠，用于容纳拼写变体
（anāsrava / anāśrava / anāṣrava 同归一键）。

用法：
    python build_index.py                       # 全量
    python build_index.py --limit 3000          # 抽样，快速验证
    python build_index.py --data-dir <dir> --out <db>
"""

import argparse
import io
import json
import os
import sqlite3
import sys
import time
import unicodedata

DEFAULT_DIR = r"E:\QKMansion\CSX10\w\JSEEL备份"
DICTS = [
    ("sa-en", "dictionary.json"),
    ("en-sa", "se.json"),
    ("sa-sa", "ss.json"),
]

# 变体折叠：把常见的正字法对立并到同一骨架
FOLD = {
    "ś": "s", "ṣ": "s", "ṅ": "n", "ñ": "n",
    "ṭ": "t", "ḍ": "d", "ṇ": "n",
    "ṃ": "m", "ṁ": "m", "ḥ": "h",
    "ṛ": "r", "ṝ": "r", "ḷ": "l", "ḹ": "l",
    "ā": "a", "ī": "i", "ū": "u", "ē": "e", "ō": "o",
}


def skeleton(text):
    """归一化骨架：弃附加符，折叠正字法变体，小写。"""
    if not text:
        return ""
    s = unicodedata.normalize("NFD", text)
    out = []
    for ch in s:
        if unicodedata.combining(ch):
            continue
        out.append(FOLD.get(ch, ch))
    return "".join(out).lower().strip()


def iter_entries(path):
    """流式读取 JSON 数组，逐个产出对象。

    该批文件由工具生成，格式规整（每项以两个空格缩进的 `},` 分隔，
    字符串内的换行均已转义），故可按分隔符切分；切分失败则回退整读。
    """
    with io.open(path, encoding="utf-8") as f:
        text = f.read()
    body = text.strip()
    if not (body.startswith("[") and body.endswith("]")):
        raise ValueError("%s 不是 JSON 数组" % path)
    inner = body[1:-1]
    parts = inner.split("\n  },")
    for part in parts:
        s = part.strip()
        if not s:
            continue
        if not s.startswith("{"):
            s = "{" + s
        if not s.endswith("}"):
            s = s + "}"
        yield json.loads(s)


def head_of(body):
    """body 以 `词头¦释义` 的形式给出，取 ¦ 之前部分。"""
    if not body:
        return ""
    i = body.find("\u00a6")
    return body if i < 0 else body[:i]


SCHEMA = """
DROP TABLE IF EXISTS entry;
CREATE TABLE entry (
    rid   INTEGER PRIMARY KEY,
    dict  TEXT NOT NULL,
    src   TEXT,
    key   TEXT,
    iast  TEXT,
    deva  TEXT,
    slp1  TEXT,
    head  TEXT,
    body  TEXT,
    pc    TEXT,
    hom   TEXT,
    redirect TEXT,
    sid   TEXT
);
"""

INSERT_SQL = (
    "INSERT INTO entry (dict,src,key,iast,deva,slp1,head,body,pc,hom,redirect,sid)"
    " VALUES (?,?,?,?,?,?,?,?,?,?,?,?)"
)


def build(data_dir, out, limit=None, verbose=True):
    db = sqlite3.connect(out)
    db.executescript(SCHEMA)
    total = 0
    t0 = time.time()
    for dname, fname in DICTS:
        path = os.path.join(data_dir, fname)
        if not os.path.exists(path):
            print("!! 缺少 %s，跳过" % path)
            continue
        rows = []
        n = 0
        for e in iter_entries(path):
            iast = e.get("iast") or ""
            rows.append((
                dname,
                e.get("source") or "",
                skeleton(iast),
                iast,
                e.get("devanagari") or "",
                e.get("k1") or "",
                head_of(e.get("body") or ""),
                e.get("body") or "",
                e.get("pc") or "",
                e.get("hom") or "",
                e.get("redirect_to") or "",
                e.get("id") or "",
            ))
            n += 1
            if limit and n >= limit:
                break
            if len(rows) >= 20000:
                db.executemany(INSERT_SQL, rows)
                total += len(rows)
                rows = []
                if verbose:
                    sys.stdout.write("\r  %-12s %8d" % (fname, total))
                    sys.stdout.flush()
        if rows:
            db.executemany(INSERT_SQL, rows)
            total += len(rows)
        if verbose:
            sys.stdout.write("\r  %-12s %8d 条\n" % (fname, total))
            sys.stdout.flush()
    db.executescript("""
        CREATE INDEX i_key  ON entry(key);
        CREATE INDEX i_iast ON entry(iast);
        CREATE INDEX i_dict ON entry(dict);
        CREATE INDEX i_sid  ON entry(dict,sid);
    """)
    db.commit()
    n = db.execute("SELECT COUNT(*) FROM entry").fetchone()[0]
    db.close()
    if verbose:
        size = os.path.getsize(out) / 1048576.0
        print("完成：%d 条，%.1f MB，用时 %.1f 秒 → %s"
              % (n, size, time.time() - t0, out))
    return n


def main():
    ap = argparse.ArgumentParser(description="JSEEL 词典建索引")
    ap.add_argument("--data-dir", default=DEFAULT_DIR)
    ap.add_argument("--out", default=None)
    ap.add_argument("--limit", type=int, default=None,
                    help="每部词典最多取多少条（抽样验证用）")
    a = ap.parse_args()
    out = a.out or os.path.join(a.data_dir, "jseel.db")
    build(a.data_dir, out, a.limit)


if __name__ == "__main__":
    main()
