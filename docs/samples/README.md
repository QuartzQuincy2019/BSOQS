# v2 转写样本：h107

本目录用于把 v1 真实文章人工转写成 v2 规范，先看语法手感，不接入线上解析器。

## 样本列表

- **h107**：本篇，图片 / 表格合并 / 引用出处为主；
- [SampleParadigmsOfTrilateralVerbs](SampleParadigmsOfTrilateralVerbs.README.md)：列表 / 多表并排 / 合并单元格为主；
- **k111**：最短迁移样本，普通段落 + 行内强调；
- **j109 / j110**：链接、代码、外部页面入口；
- **Epilogue**：`.cross` 段落 + `<br>`；
- **TighnariPronunciation**：阿拉伯语 RTL span + 注释；
- **ZhiShuSheng**：`.cross` 容器 + 居中标题 + `<br>` 诗行；
- **MyFirstPost**：图片、代码组件、原始 HTML button；
- **JiJiaChenBaYueShiSiZiShiTianXiang**：`.cross` 容器 + 居中诗句 + 有序列表；
- **GGGGSStopUpdateNotice**：纯段落通知；
- **MouBanHuiLaDingYuJieXi**：quote + h2/h3，`[PPP]` 修正为字面文本；
- **MJDDateConversionTable**：3 个 `.zebtable` 纯表格；
- **AboutBlogSpaceCalendar**：标题 + 两列快捷键表 + quote + 字面 `<700`；
- **GanYing**：`.cross` 容器 + 居中标题 + 长段落 + 题图；
- **LaDingYuFaYinYaoLing**：quote + 拉丁语重音 + 修正 v1 错误标签；
- **BuZhuDongCi**：列表内嵌 quote、行内 q、无表头表格；
- **Debug**：复杂合并表格、嵌套列表、footer、行内 q；
- **BaiGeZhiShi**：19 个 quote、18 个分隔线、2 个讲解列表、大量斜体译文；
- **ParticipleSystemOfLatin**：15 个标题、85 个段落、18 个 quote、2 个列表；
- **AboutColumbinaHyposelenia**：10 个标题、80 个段落、10 个 quote、`.cross.centered-text` 容器；
- **TheThemeSongOfNodKrai**：5 个标题、143 个段落、38 个 quote；
- **BlogSpaceEditRules**：8 个标题、54 个段落、175 个行内代码、2 个列表；
- **KaiMiSiQiGuoMingRenMingDan**：15 个标题、12 个 `.zebtable`、164 行；
- **Dex**：5 个标题、3 表、9 列表、48 项、suitcase 多表并排；
- **XinGanZhiFa**：22 个标题、7 表、7 列表、25 项、3 个 quote；
- **g106**：16 个标题、9 表、64 行、114 个 ruby；
- **NewBlogEditRules**：v2 DSL 规范说明，按行内元素、块状元素、其他三类组织，11 个标题、3 表、3 代码块；
- [v2-preview.html](v2-preview.html)：由 `tools/v2/build.js` 生成的二十八篇样本预览。

页面已通过 `blogs/v2/compiled.js` 接入全部 28 篇 v2 正文。

新增文章只需在 `docs/samples/` 添加 `<id>.v2.md`，运行 `node tools/v2/build.js` 即可；不再需要修改 `blogs/blogs.js`。frontmatter 至少要有 `id`、`date`、`title`，并写 `format: 2`。

## 为什么选 h107

按 v1 标识符种类统计，h107 是原有 27 篇里最多的一篇（14 类）：

- 段落、h1/h2、`s`、`i`、`c`、`v`、`q`、`bq`、`A`、`I`、`D`、`t`、`^^`、`%{}`；
- 10 张图片、5 个表格（83 行，含大量 `rowspan`）、5 个引用块、16 个标题；
- 原 v1 正文约 9,510 字符，169 个正文块。

它不适合展示列表语法（原文没有 `ul` / `ol`），但能集中检验图片、表格合并、引用出处、行内语义和代码。

## 文件

- v2 转写稿：[h107.v2.md](h107.v2.md)
- v1 原文：[blogs/blogs.js](../../blogs/blogs.js#L231-L425)
- v2 规范：[BlogSpace-Format-v2.md](../BlogSpace-Format-v2.md)

## 统计对照

| 项目 | v1 原文 | v2 转写稿 |
|---|---|---|
| 正文块 / 行数 | 169 个 `contents` 块 | 315 行 |
| 字符数 | 约 9,510 | 约 10,900 |
| 标题 | 16 | 16 |
| 图片 | 10 | 10 |
| 表格 / 行 | 5 / 83 | 5 / 83 |
| 引用块 | 5 | 5 个 `:::quote` |
| 表格合并 | `{r2}` 等 | `{rowspan=2}` |
| 原生 HTML | 无 | 无 |

> v2 文件尚未经过 v2 解析器渲染，统计是源码级对照；实际视觉效果以 v2 解析器实现后的回归为准。

## 对照示例

### 1. 段落 + 行内语义

v1：

```text
[%{TI}这个帖子的s[重心]s是“v[{emphasis}观星知识科普]v”和“v[{emphasis}星空文化趣闻]v”，而不是“遐蝶”。]
```

v2：

```text
{.TI} 这个帖子的**重心**是“[观星知识科普]{.emphasis}”和“[星空文化趣闻]{.emphasis}”，而不是“遐蝶”。
```

变化：

- 不再需要外层 `[ ]`；
- `%{TI}` 变成行首属性；
- `s[重心]s` → `**重心**`；
- `v[{emphasis}...]v` → `[内容]{.emphasis}`。

### 2. 图片

v1：

```text
I[{./blogs/resources/h107_01.jpg}ẇ{300}ȧ{Data of Castor}ƭ{Data of Castor}]I
```

v2：

```text
![Data of Castor](./blogs/resources/h107_01.jpg){width=300 title="Data of Castor"}
```

### 3. 合并表格

v1 的一行（实际表格是一长串 `|` 和 `^^` / `$`）：

```text
D[%{TW}t[^^|节气|v[{emphasis}黄经]v|月建|星次|十二宫||
雨水|330°|寅|娵訾|{r2}双鱼||
惊蛰|345°|{r2}卯|{r2}降娄||
...
|$]t]D
```

v2：

```text
:::table
| 节气 | [黄经]{.emphasis} | 月建 | 星次 | 十二宫 |
| --- | --- | --- | --- | --- |
| 雨水 | 330° | 寅 | 娵訾 | {rowspan=2} 双鱼 |
| 惊蛰 | 345° | {rowspan=2} 卯 | {rowspan=2} 降娄 |
| **春分** | **0°** | {rowspan=2} 白羊 |
:::
```

需要注意：v2 表格的行数仍然按视觉单元格计算，`rowspan` 行会自然少一个单元格；这不是漏写。

### 4. 引用出处

v1：

```text
bq[[光谱型是……如太阳的光谱型为c[G2V]c。]
[摩根-肯那（MK）……白矮星）。][%{float-right}——百度百科]]bq
```

v2：

```text
:::quote {source="百度百科"}
光谱型是……如太阳的光谱型为`G2V`。

摩根-肯那（MK）……白矮星）。
:::
```

出处从手写右对齐行变成 `source` 属性，预期由渲染器统一生成 `<cite>`。

### 5. 行内代码中的强调

v1：

```text
c[s[audīt-]s]c
```

v2：

```text
code[**audīt-**]
```

简单代码直接用反引号；需要代码内部嵌套强调时，使用 `code[...]` 组件，避免把反引号代码做成“可嵌套 Markdown”。

### 6. 链接

v1：

```text
A[{https://baike.baidu.com/...}ǻ{_blank}百度百科：全天最亮的50颗恒星]A
```

v2：

```text
[百度百科：全天最亮的50颗恒星](https://baike.baidu.com/...){target=_blank}
```

### 7. 列表（来自另一篇文章的片段）

h107 没有列表，这里用 SampleParadigmsOfTrilateralVerbs 的一小段展示 v2 列表：

v1：

```text
ul[|c[s[k]sas[t]sas[b]sa]c表示动词“写”（过去式第三人称阳性单数）|c[s[k]sās[t]sis[b]s]c表示名词“作家”（书写者）|c[mas[kt]sas[b]sah]c表示“图书馆”（场所化）|c[yus[k]sās[t]sis[b]su]c表示动词“与……通信”（交互含义）]ul
```

v2：

```text
- `kataba` 表示动词“写”（过去式第三人称阳性单数）
- `kātib` 表示名词“作家”（书写者）
- `maktabah` 表示“图书馆”（场所化）
- `yukātibu` 表示动词“与……通信”（交互含义）
```

## 这次转写实际用到的 v2 语法

- frontmatter；
- `{.TI}` 段落属性；
- `#` / `##` 标题；
- `**` / `*` / 反引号；
- `[text]{.emphasis}`、`[text]{.quote}`；
- `![alt](src){width=300 title="..."}`；
- `:::quote {source="..."}`；
- `:::table` + 表头分隔行 + `{rowspan=2}`；
- `code[...]`；
- `[text](url){target=_blank}`；
- 裸 `[...]` 作为普通文本（不需要转义）。

## 已知事项

1. **还没有 v2 解析器**。这份文件目前只是源文件，不会出现在 BlogSpace 页面上；页面仍走 v1。
2. 引用出处从正文行移到了 `source` 属性，所以源码文本会略有差异；渲染后的可见文本应保留来源。
3. 表格行数看起来会少于“逻辑单元格数”，这是 `rowspan` 的正常表现。
4. h107 原文中的行内代码 `c[s[...]s]c` 被转成 `code[...]`，这是 v2 中保留“代码内嵌套强调”的兼容入口。
5. 图片没有图注，因此使用行内图片语法而不是 `:::figure`；如果以后补图注，可直接改成 `:::figure`。

## 下一步

1. 第二篇 [SampleParadigmsOfTrilateralVerbs](SampleParadigmsOfTrilateralVerbs.README.md) 已完成，用于补充列表、多表并排和 `colspan`；
2. 按这两份样本实现 v2 的最小解析器；
3. 用 h107 的 v1 渲染结果做首次视觉/文本回归。
