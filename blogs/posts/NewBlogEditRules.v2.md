---
id: NewBlogEditRules
date: 2026-11-26
title: New Blog Edit Rules
topics:
  - BlogSpace
  - DSL
  - 文档
authors:
  - user: BLOG_OWNER
    role: FirstAuthor
format: 2
---

# 一、行内元素

行内标记写在段落中，属性统一写在标记之后。下表左列是源码，中列是渲染结果。

:::table {.ex}
| 源码 | 示例 | 说明 |
| --- | --- | --- |
| `**粗体**` | **粗体** | 粗体 |
| `*斜体*` | *斜体* | 斜体 |
| `[链接](https://example.com)` | [链接](https://example.com) | 链接 |
| `[文本]{.emphasis}` | [文本]{.emphasis} | 行内 span |
| `code[**强调**]` | code[**强调**] | 代码组件 |
| `raw[<span>原文</span>]` | raw[<span>原文</span>] | 原文 HTML |
| `ruby[这\|P]` | ruby[这\|P] | ruby 注音 |
:::

行内代码用一对反引号包围；源码中需要显示反引号时，改用 `code[...]`。行内属性只写一组 `{}`，且与标记之间不留空格。

阿拉伯语行内文本用 `.ara` 或 `.naskh`，源码和结果如下：

源码：`[ط]{.ara}`

[ط]{.ara}

源码：`[الطغنري]{.naskh}`

[الطغنري]{.naskh}

渲染器会为这两种行内 span 自动补 `lang="ar"` 与 `dir="rtl"`；表格中的阿拉伯语单元格仍建议显式写 `{lang=ar dir=rtl}`，不要给整张混合表设置方向。

Ruby 的源码写作 `ruby[这|P]`，上表的 `ruby[这\|P]` 是表格中的转义写法。`rp` 括号由渲染器自动生成，不要手写。

# 二、块状元素

块与块之间用空行分隔；块级属性写在块首，与内容之间留一个空格。

## 1. 段落与标题

源码：`{.TI} 这是首行缩进段落。`

{.TI} 这是首行缩进段落。

源码：`## 二级标题`

## 二级标题

标题级别由 `#` 的数量决定；`#` 到 `######` 分别对应 `h1` 到 `h6`。

## 2. 列表

源码：

```text
- 第一项
  - 子项
- 第二项
```

渲染结果：

- 第一项
  - 子项
- 第二项

列表用 `-` 或 `1.`；缩进两个空格表示嵌套，列表项中的多段内容也缩进两个空格。

## 3. 表格

源码：

```text
:::table {.ex}
| A | B |
| --- | --- |
| 1 | 2 |
:::
```

渲染结果：

:::table {.ex}
| A | B |
| --- | --- |
| 1 | 2 |
:::

表头由第二行的 `---` 分隔行确定；没有表头时写 `:::table {header=false}`。单元格属性前置，例如 `| {colspan=2} 合并 |`；行属性单独一行，例如 `|> {.new}`。单元格内的 `|` 写成 `\|`。

## 4. 引用与容器

源码：`:::quote`

:::quote
引用内容
:::

源码：`:::columns {.suitcase}`

:::columns {.suitcase}
:::table {.ex}
| A | B |
| --- | --- |
| 1 | 2 |
:::
:::

`:::container {.cross}` 是通用容器；`:::html` 是整段原文 HTML。组件以单独的 `:::` 结束，结束行不写属性。

# 三、其他

## 1. 文件与 frontmatter

每篇文章一个 `.v2.md` 文件，至少写：

```text
---
id: my-post
date: 2026-11-26
title: 文章标题
format: 2
---
```

`id` 必须唯一；缺 `id`、`date`、`title` 会在构建时报错。

## 2. 转义与原文

普通文本中的 `*`、`[`、`]`、反引号用反斜杠转义。HTML 默认转义；只有 `raw[...]` 与 `:::html` 例外。

## 3. 构建与校验

新增文件后运行 `node tools/v2/build.js`。同 id 会覆盖旧文章，新 id 会自动追加，并参与排序和分页。提交前运行 `node tools/v2/build.js --check` 与 `node tools/v2/test.js`；不要手改 `blogs/v2/compiled.js`。
