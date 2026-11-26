---
id: BlogSpaceEditRules
date: 2026-02-23
edited:
  - ""
title: BlogSpace Edit Rules
authors:
  - user: BLOG_OWNER
format: 2
---

# 一、基本规则

一个`[`表示标签的开始，一个`]`表示标签的闭合。

`[`代表`&lt;p&gt;`，`]`代表`&lt;/p&gt;`

`s[`代表`&lt;strong&gt;`，`]s`代表`&lt;/strong&gt;`

`i[`代表`&lt;i&gt;`，`]i`代表`&lt;/i&gt;`

`v[`代表`&lt;span&gt;`，`]v`代表`&lt;/span&gt;`

`hN[`代表`&lt;hN&gt;`（标题标签），`]hN`代表`&lt;/hN&gt;`

`bq[`代表`&lt;blockquote&gt;`，`]bq`代表`&lt;/blockquote&gt;`

`q[`代表`&lt;quote&gt;`，闭合同上

`c[`代表`&lt;code&gt;`，闭合同上

`A[`代表`&lt;a&gt;`，闭合同上

`in[`代表`&lt;input&gt;`，闭合同上

`I[`代表`&lt;img&gt;`，闭合同上。尽管`&lt;img&gt;`标签在HTML中是自闭合的，但在博客撰写中需要闭合。

`D[`代表`&lt;div&gt;`，闭合同上

`br[]`代表`&lt;br /&gt;`

`hr[]`代表`&lt;hr /&gt;`

用**反斜杠 `\` 转义**。一切均可以嵌套。

@example: `[s[tra]s iu\\[8 csi[8001]i.]` 返回 `&lt;p&gt;&lt;strong&gt;tra&lt;/strong&gt; iu[8 cs&lt;i&gt;8001&lt;/i&gt;.&lt;/p&gt;`

注意，在JavaScript文件中，由于反斜杠本身还需要一次转义，所以如果要进行转义，需要在JavaScript字符串中输入2个反斜杠。比如输入`\\]`将在博客页显示一个`]`；输入`\\`将在博客页显示`\`；输入`\\\\`将在博客页显示`\\`。 若有未闭合的括号，则保留未闭合状态：

@example: `bq[[and he won't do that,]` 返回 `&lt;blockquote&gt;&lt;p&gt;and he won't do that,&lt;/p&gt;`

# 二、列表规则

`ul[`代表`&lt;ul&gt;`，闭合同上

`ol[`代表`&lt;ol&gt;`，闭合同上

列表项用`|`分隔（此时它代表`&lt;/li&gt;&lt;li&gt;`），第1个列表项的开头必须是`|`（此时它代表`&lt;li&gt;`），最后一个列表项的结尾不带`|`。

@example: `ol[|item1|i[item2]i|item3]ol` 返回 `&lt;ol&gt;&lt;li&gt;item1&lt;/li&gt;&lt;li&gt;&lt;i&gt;item2&lt;/i&gt;&lt;/li&gt;&lt;li&gt;item3&lt;/li&gt;&lt;/ol&gt;`

列表也可以嵌套。

# 三、表格规则

`t[`代表`&lt;table&gt;`，`]t`代表`&lt;/table&gt;`。

`^`代表`&lt;tr&gt;`，`$`代表`&lt;/tr&gt;`。

`^^`（`^^`是不可分割的整体）表示该表格行中所有的td换成th。

`|`用于分隔单元格（此时它代表`&lt;/td&gt;&lt;td&gt;`或`&lt;/th&gt;&lt;th&gt;`），每行第一个单元格开头必须是`|`（此时它代表`&lt;td&gt;`或`&lt;th&gt;`），每行最后一个单元格结尾必须带1个`|`。

一个标准的表格行如下：

@example: `^|c1|c2|c3|$` 返回 `&lt;tr&gt;&lt;td&gt;c1&lt;/td&gt;&lt;td&gt;c2&lt;/td&gt;&lt;td&gt;c3&lt;/td&gt;&lt;/tr&gt;`

@example: `^^|c1|c2|s[c]s3|$` 返回 `&lt;tr&gt;&lt;th&gt;c1&lt;/th&gt;&lt;th&gt;c2&lt;/th&gt;&lt;th&gt;&lt;strong&gt;c&lt;/strong&gt;3&lt;/th&gt;&lt;/tr&gt;`

每个决定一个单元格的`|`后面跟`{cMrN}`（`c`, `r`不区分大小写且可以调换顺序），表示该单元格存在**单元格合并属性**，若不跟则没有。[该参数仅能存在于&lt;td&gt;或&lt;th&gt;的符号的属性定义域。]{.emphasis}如：

@example: `|{c2} 表示 &lt;td colspan='2'&gt;`； `|{c2r2}`表示`&lt;td colspan='2' rowspan='2'&gt;`。

@example: `|text[{c2}]{.alert}` 不合法，因为`[{c2}]{.alert}`在`|`的属性定义域外。

特别地，`||`等价于`|$^|`，代表`&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;/td&gt;`（或`&lt;/th&gt;&lt;/tr&gt;&lt;tr&gt;&lt;/td&gt;`），结束当前行并开启新的一行。

@example: `t[^|c1||c2|$]t` 返回 `&lt;table&gt;&lt;tr&gt;&lt;td&gt;c1&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;td&gt;c2&lt;/td&gt;&lt;/tr&gt;&lt;/table&gt;`

- `|||`不合法
- `||$`不合法
- `^||`不合法

`|?`（`|?`是不可分割的整体，类名和合并属性需在`?`之后添加，如`|?%{priv}{c2}|`）代表空单元格`&lt;td class='priv' colspan='2'&gt;&lt;/td&gt;`。即`&lt;td&gt;&lt;/td&gt;`（或`&lt;th&gt;&lt;/th&gt;`）

# 四、参数规则

## 4.1 属性定义域

所有决定一个标签的字符之后可以紧跟数个`{}`组合，定义`{}`的字段（称为**属性定义域**）必须要紧跟定义标签的字符（`[`和`|`）之后。

@example: `s[%{bp1}ḭ{pres_21}text]s` 合法。`%{bp1}ḭ{pres_21}`为属性定义域。

## 4.2 单字母标识符

在属性定义域中，用**单字母标识符**来标注属性类型，属性的定义不分先后顺序。

所有参数：

- `ƈ{}`或`%{}`表示`class`
- `ƭ{}`表示`title`
- `ŧ{}`表示`type`
- `ƹ{}`表示`href`
- `ƨ{}`表示`src`
- `ƥ{}`表示`placeholder`
- `ẇ{}`表示`width`
- `ḣ{}`表示`height`
- `ḭ{}`表示`id`（理论上用不到）
- `ḓ{}`表示`min`
- `ṷ{}`表示`max`

@example: `t[%{t1}` 返回 `&lt;table class='t1'&gt;`

@example: `A[ƹ{#}text]A` 返回 `&lt;a href='#'&gt;text&lt;/a&gt;`

@example: `s[ḭ{pres_21}%{bp1}text]s` 合法且等价于 `s[%{bp1}ḭ{pres_21}text]s`

@example: `s[ḭ{pres_21}text[%{bp1}]{.alert}]s` 不合法。因为%{bp1}字段在`innerHTML`(`text`)之后，脱离了属性定义域，无效。

## 4.3 固有参数

不跟单字母标识符的`{}`表示该标签的**固有参数**，每个标签[只有一个指定的]{.emphasis}固有参数。

比如`A[]A`的固有参数是`href`。`in[]in`的固有参数是`type`。`v[]v`的固有参数是`class`。`I[]I`的固有参数是`src`。`v[]v`的固有参数是`class`。

在特定的标签下，不标单字母标识符的`{}`被自动识别为它的固有属性。前提是这个固有属性已被定义。当然，[也可以手动添加单字母标识符]{.emphasis}。

@example: `v[{red alert}ƭ{John}WARNING]v` 返回 `&lt;span [class='red alert']{.emphasis} title='John'&gt;WARNING&lt;/span&gt;` @example: `v[[ƈ]{.emphasis}{red alert}ƭ{John}WARNING]v` 返回 `&lt;span [class='red alert']{.emphasis} title='John'&gt;WARNING&lt;/span&gt;` @example: `v[[%]{.emphasis}{red alert}ƭ{John}WARNING]v` 返回 `&lt;span [class='red alert']{.emphasis} title='John'&gt;WARNING&lt;/span&gt;` 以上3者均是等价的。

对于单元格，`|`后的`{}`表示**单元格合并属性**，它属于固有属性的一种。

@example: `^^%{new}|{R2}%{alert}this|%{blue}{c2}MMM|$` 返回 `&lt;tr class='new'&gt;&lt;th rowspan='2' class='alert'&gt;this&lt;/th&gt;&lt;th class='blue' colspan='2'&gt;MMM&lt;/th&gt;&lt;/tr&gt;`

# 五、其他规则

较长篇幅的引用，使用`bq[%{cross}...]bq`；较长篇幅的创作，使用`D[%{cross}...]D`。

需要居中显示的单行文本，用`%{centered-text}`；需要首行缩进的文本，用`%{TI}`。

媒体资源的引用路径是`./blogs/resources/`
