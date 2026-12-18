const { readAsset, manifest: { fonts } } = require("./assets")
const loaded = new Map()
const ns = "http://www.w3.org/2000/svg"
const tags = new Set(["svg", "g", "path", "text", "rect", "line", "polyline", "polygon", "circle", "ellipse"])
const color = /^(?:#[a-fA-F0-9]{3,8}|black|white|none|currentColor)$/
const number = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/
const list = /^[-+0-9eE.,\s]+$/
const attrs = new Map(Object.entries({
  fill: color, stroke: color,
  d: /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+eE-]+$/,
  transform: /^(?:(?:matrix|scale|translate|rotate|skewX|skewY)\([-+0-9eE.,\s]+\)\s*)+$/,
  points: list, "stroke-dasharray": /^(?:none|[-+0-9eE.,\s]+)$/,
  "stroke-linecap": /^(butt|round|square)$/, "stroke-linejoin": /^(round|bevel|miter)$/,
  "fill-rule": /^(nonzero|evenodd)$/, "alignment-baseline": /^baseline$/,
  "text-anchor": /^(start|middle|end)$/,
}))
for (const name of "x y x1 y1 x2 y2 rx ry r cx cy width height stroke-width stroke-miterlimit stroke-dashoffset opacity fill-opacity stroke-opacity font-size".split(" ")) attrs.set(name, number)

async function loadFont(name) {
  if (!loaded.has(name)) {
    loaded.set(name, (async () => {
      const data = await readAsset("fonts/" + name + ".woff2")
      const face = await new FontFace("TyporaTikZ_" + name, new Uint8Array(data)).load()
      document.fonts.add(face)
    })().catch(e => { loaded.delete(name); throw e }))
  }
  await loaded.get(name)
}

async function safeSvg(xml) {
  if (typeof xml !== "string" || xml.length > 1048576 || /<\?|<!|<\s*(?:[\w-]+:)?(?:image|script|style|foreignObject|use)\b/i.test(xml))
    throw Error("拒绝不安全的 SVG 或超大输出")
  const svg = new DOMParser().parseFromString(xml.trim(), "image/svg+xml").documentElement
  if (svg.localName !== "svg") throw Error("TikZJax 未生成单幅有效 SVG，请检查 TeX 和库依赖")
  const box = svg.getAttribute("viewBox")?.trim().split(/\s+/).map(Number)
  if (!box || box.length !== 4 || !box.every(n => Number.isFinite(n) && Math.abs(n) <= 8192) ||
      box[2] <= 0 || box[3] <= 0) throw Error("SVG 尺寸无效或超限")
  const used = new Set()
  let count = 0
  function rebuild(node, depth) {
    const tag = node.localName
    if (node.namespaceURI !== ns || !tags.has(tag) || (depth && tag === "svg")) throw Error("不支持的 SVG 元素 " + tag)
    if (++count > 6000 || depth > 80) throw Error("SVG 过于复杂")
    const element = document.createElementNS(ns, tag)
    for (const { name, value } of node.attributes) {
      if (!depth && ["xmlns", "xmlns:xlink", "version", "viewBox", "width", "height"].includes(name)) continue
      if (name === "font-family" && fonts.includes(value)) {
        used.add(value)
        element.setAttribute(name, "TyporaTikZ_" + value)
        continue
      }
      if (!attrs.get(name)?.test(value) || value.length > 131072) throw Error("不支持的 SVG 属性或值 " + name)
      element.setAttribute(name, value)
    }
    for (const child of node.childNodes) {
      if (child.nodeType === 1) element.append(rebuild(child, depth + 1))
      else if (child.nodeType === 3 && tag === "text") element.append(document.createTextNode(child.data))
      else if (child.textContent.trim()) throw Error("SVG 含异常文本")
    }
    return element
  }
  const output = rebuild(svg, 0)
  output.setAttribute("viewBox", box.join(" "))
  output.setAttribute("width", box[2] + "pt")
  output.setAttribute("height", box[3] + "pt")
  output.style.maxWidth = "100%"
  output.style.height = "auto"
  await Promise.all([...used].map(loadFont))
  return output
}

module.exports = { safeSvg }
