# jseel — 梵语词典索引与查询

把 [`JSEEL备份`](../../../JSEEL备份) 里的三部词典 JSON 抽成一个可查的 SQLite 索引，
配一个只依赖标准库的命令行工具，用于**查词**与**校对词形**。

原 JSEEL 已停止开发，且依赖 `indic_transliteration`（本机未装）。本目录绕开原脚本，
只取它的数据。

## 数据来源

| 文件 | 词典 | 条目 | 来源代号 |
|---|---|---|---|
| `dictionary.json` | 梵英 | 约 56.8 万 | `mw` Monier-Williams、`ap` Apte、`lrv`、`shs`、`cae` Cappeller、`md`、`ben` Benfey、`gst`、`lan` Lanman |
| `se.json` | 英梵 | 约 5.7 万 | `mwe` Monier-Williams 英梵、`bor` Borooah |
| `ss.json` | 梵梵 | 约 9.3 万 | `vcp` Vācaspatyam、`skd` Śabdakalpadruma |

`dominator.json`（「联合方注」）暂未并入索引。

## 流程

```bash
# 1. 建索引（一次性，产物在数据目录，不进本仓库）
python tools/jseel/build_index.py

# 2. 查词
python tools/jseel/query.py anāśrava
```

默认数据库位置：`E:\QKMansion\CSX10\w\JSEEL备份\jseel.db`。
用 `--db` 可指向别处。

## 查询方式

查询按三级依次进行：

1. **IAST 精确匹配**
2. **IAST 前缀匹配**（`prajñā` 会带出 `prajñāpāramitā` 等）
3. **归一化骨架匹配**——折叠长短音与正字法对立：

```
ś ṣ s   →  s
ṇ n ṅ ñ →  n
ṭ t     →  t
ḍ d     →  d
ṃ ṁ m   →  m
ḥ h     →  h
ṛ ṝ r   →  r
ḷ ḹ l   →  l
ā ī ū ē ō → a i u e o
```

所以 `anāsrava`、`anāśrava`、`anāṣrava` 同归一键 `anasrava`，任取其一即可互相带出。

## 常用命令

```bash
python query.py anāśrava                 # 三级查询
python query.py anāśrava --variants      # 列出同骨架的全部词形
python query.py anan --dict en-sa        # 只查英梵
python query.py prajñā --dict sa-en --src mw --limit 5
python query.py anasrava --exact         # 只做精确匹配
python query.py --stats                  # 各词典条目数
```

| 选项 | 说明 |
|---|---|
| `--dict` | `sa-en` / `en-sa` / `sa-sa`，逗号分隔 |
| `--src` | 来源代号，如 `mw`、`ap`、`skd` |
| `--limit` | 每条查询返回上限，默认 20 |
| `--width` | 释义截断宽度，默认 220 |
| `--full` | 不截断 |
| `--exact` | 只精确匹配 |
| `--variants` | 列变体 |

## 校对用法

讲解中遇到一个词，先查变体，确认它在各家词典里的正字：

```bash
python query.py anāśrava --variants
```

输出会按「词典 / 来源 / 词形」列出全部拼写及出现次数，可据此判断某个拼法是孤例还是通例。

再 `--full` 看完整释义，或 `--src mw` 只看 Monier-Williams 的判定。

## 实现要点

- `build_index.py` 按 `\n  },` 切分 JSON 数组，逐条 `json.loads`，避免一次载入 210 MB 的对象图；
  切分失败会抛错而不是静默产生脏数据。
- 每条同时存 `iast`（原样）与 `key`（骨架），两套索引。
- 索引库约数百 MB，默认写在数据目录，不进 `BS` 仓库。
