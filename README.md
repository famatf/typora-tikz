# Typora-TikZ

Render TikZ diagrams directly in Typora.

English | [简体中文](README.zh-CN.md)

![License](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
![Platform](https://img.shields.io/badge/platform-Windows-blue)
![TikZJax](https://img.shields.io/badge/TikZJax-1.6.0-orange)

Typora-TikZ is a Typora extension based on [typora_plugin](https://github.com/obgnail/typora_plugin) and [TikZJax](https://github.com/rod2ik/tikzjax), designed for scientific writing and technical documentation.

![example](assets/example.png)

## Installation

### Requirements

- [Typora](https://typora.io/)
- [obgnail/typora_plugin 1.19.20](https://github.com/obgnail/typora_plugin/releases/tag/1.19.20)
- [TikZJax 1.6.0](https://rod2ik.github.io/tikzjax)

### Manual Installation

1. Install Typora and typora_plugin ([Installation Guide](https://github.com/obgnail/typora_plugin/issues/847)).

2. Download the extension from the [Releases](https://github.com/famatf/typora-tikz/releases) page and extract the ZIP file.

3. Download [TikZJax 1.6.0](https://registry.npmjs.org/@rod2ik/tikzjax/-/tikzjax-1.6.0.tgz) and place `tikzjax-1.6.0.tgz` inside the `tikz` directory without extracting it.

4. Copy the entire `tikz` directory into the `resources/plugin/` directory of your Typora installation.

5. Open `resources/plugin/global/settings/settings.user.toml` and add the following configuration:

   ```toml
   [tikz]
   NAME = "Typora-TikZ"
   ENABLE = true
   ```

   *Note: You may need to add this configuration again after updating Typora.*

6. Restart Typora. Once installed, the extension can be used offline without any additional plugins.

## Usage

Create a fenced code block with `tikz` as its language in a Markdown document.

Example:

````markdown
```tikz
\begin{tikzpicture}
    \draw[->] (-2,0) -- (2,0) node[right] {$x$};
    \draw[->] (0,-2) -- (0,2) node[above] {$y$};
    \draw[blue, thick] (0,0) circle (1.5);
\end{tikzpicture}
```
````

Compilation may take some time. Press `Ctrl+Alt+T` or right-click on a rendered TikZ diagram to open the rendering settings.

## Examples

Download [examples.md](https://raw.githubusercontent.com/famatf/typora-tikz/main/examples.md) and open it in Typora to explore various TikZ diagrams.

## Compatibility

The following features have been tested on Windows with Typora 1.14.17, typora_plugin 1.19.20, and TikZJax 1.6.0.

| Feature / Package | Status |
| --- | --- |
| Basic TikZ drawing | Supported |
| LaTeX mathematical labels | Supported |
| Custom macros and `\foreach` loops | Supported |
| 2D function plots | Supported |
| 3D coordinate transformations | Supported |
| SVG clipping paths | Supported |
| Linear and radial gradients | Supported |
| `arrows.meta` | Supported |
| `calc` | Supported |
| `positioning` | Supported |
| `shapes.geometric` | Supported |
| `decorations.pathmorphing` | Supported |
| PGFPlots (2D) | Supported |
| PGFPlots (3D) | Limited support |
| tikz-feynhand | Supported |
| Circuitikz | Not currently supported |
| Chemfig | Not currently supported |
| Extended mathematical fonts (e.g., `\mathbb`) | Limited support |
| Chinese and other CJK text | Not currently supported |

### Known Issues and Limitations

- Rendering individual diagrams may take some time. Documents containing many diagrams may experience reduced performance.

- Complex PGFPlots diagrams may fail to render.

- The standalone `circuitikz` environment is not currently recognized.

- Some LaTeX packages and mathematical commands are not yet available.

- Chinese text rendering is not currently supported. Other CJK languages have not been tested.

- SVG elements, attributes, and styles are restricted for security reasons.

## License

This extension is licensed under GPL-3.0-or-later. TikZJax is provided as a separate dependency, and its resources remain subject to their respective licenses.

See `LICENSE` and `THIRD_PARTY_NOTICES` for details.

## Acknowledgements

This project would not have been possible without the following projects:

- [obgnail/typora_plugin](https://github.com/obgnail/typora_plugin)
- [rod2ik/TikZJax](https://github.com/rod2ik/tikzjax)

This is an unofficial extension and is not affiliated with Typora.
