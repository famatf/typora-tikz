# Typora-TikZ

在 Typora 中直接渲染 TikZ 图形。

[English](README.md) | 简体中文

![License](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
![Platform](https://img.shields.io/badge/platform-Windows-blue)
![TikZJax](https://img.shields.io/badge/TikZJax-1.6.0-orange)

Typora-TikZ 是一个基于[typora_plugin](https://github.com/obgnail/typora_plugin) 和 [TikZJax](https://rod2ik.github.io/tikzjax/) 的 Typora 扩展，面向科研写作与技术文档。

![示例](assets/example.png)

## 安装过程

### 环境要求

- [Typora](typora.io)
- [obgnail/typora_plugin 1.19.20](https://github.com/obgnail/typora_plugin/releases/)
- [TikZJax 1.6.0](https://rod2ik.github.io/tikzjax)

### 手动安装

1. 安装 Typora 和 typora_plugin（[安装教程](https://github.com/obgnail/typora_plugin/issues/847)）。

2. 在 [Releases](https://github.com/famatf/typora-tikz/releases) 页面下载本扩展并解压。

3. 下载 [TikZJax 1.6.0](https://registry.npmjs.org/@rod2ik/tikzjax/-/tikzjax-1.6.0.tgz)，将放入 `tikz` 文件夹内，无需解压。

4. 将整个 `tikz` 文件夹复制到 Typora 安装目录下的 `resources/plugin/` 文件夹。

5. 打开 `resources/plugin/global/settings/settings.user.toml`，
   添加以下配置：

   ```toml
   [tikz]
   NAME = "Typora-TikZ"
   ENABLE = true
   ```

   *（注意，更新 Typora 后你可能需要重新添加配置 ）*

6. 重新启动 Typora。安装完成后即可离线使用，无需额外安装其他插件。

## 使用方法

在 Markdown 文档中创建语言类型为 `tikz` 的代码块：

示例：

```markdown
```tikz
\begin{tikzpicture}
    \draw[->] (-2,0) -- (2,0) node[right] {$x$};
    \draw[->] (0,-2) -- (0,2) node[above] {$y$};
    \draw[blue, thick] (0,0) circle (1.5);
\end{tikzpicture}
```

编译可能需要一些时间。按 `Ctrl+Alt+T` 或右键 TikZ 图片打开绘图设置。

## 绘图示例

安装后下载 [examples.md](https://raw.githubusercontent.com/famatf/typora-tikz/main/examples.md)，使用 Typora 打开即可体验各种 TikZ 绘图效果。

## 兼容性

以下功能已在Windows 系统下 Typora 1.14.17, typora_plugin 1.19.20 和 TikZJax 1.6.0 环境下进行测试。

| 功能 / 宏包 | 支持状态 |
| --- | --- |
| 基础 TikZ 绘图 | 支持 |
| LaTeX 数学标注 | 支持 |
| 自定义宏与 `\foreach` 循环 | 支持 |
| 二维函数绘图 | 支持 |
| 三维坐标变换 | 支持 |
| SVG 裁剪路径 | 支持 |
| 线性渐变与径向渐变 | 支持 |
| `arrows.meta` | 支持 |
| `calc` | 支持 |
| `positioning` | 支持 |
| `shapes.geometric` | 支持 |
| `decorations.pathmorphing` | 支持 |
| PGFPlots 二维绘图 | 支持 |
| PGFPlots 三维绘图 | 有限支持 |
| tikz-feynhand | 支持 |
| Circuitikz | 暂不支持 |
| Chemfig | 暂不支持 |
| 扩展数学字体（如 `\mathbb`） | 有限支持 |
| 中文及 CJK 文字 | 暂不支持 |

### 已知问题和限制

- 每张图渲染时间较长，图片较多时可能影响浏览。

- PGFPlot 过于复杂时可能会渲染失败。

- 暂不识别独立的 `circuitikz` 环境。

- 部分 LaTeX 宏包与数学命令尚不可用。

- 暂不支持中文、日文及韩文的图内文字渲染。

- 出于安全考虑，对 SVG 元素、属性及样式进行了限制。

## 许可证

本扩展采用 GPL-3.0-or-later 许可证。TikZJax 作为独立依赖提供，其相关资源遵循各自的许可证。

详见 `LICENSE` 和 `THIRD_PARTY_NOTICES`。

## 致谢

没有下面的项目，本项目很难完成：

- [obgnail/typora_plugin](https://github.com/obgnail/typora_plugin)
- [rod2ik/TikZJax](https://github.com/rod2ik/tikzjax)

本项目为非官方扩展，与 Typora 官方无关联。
