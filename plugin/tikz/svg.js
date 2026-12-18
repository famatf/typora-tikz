const { readAsset, manifest: { fonts } } = require("./assets")
const { randomBytes } = require("crypto")

const loaded = new Map()
const ns = "http://www.w3.org/2000/svg"

const tags = new Set([
  "svg",
  "g",
  "path",
  "text",
  "rect",
  "line",
  "polyline",
  "polygon",
  "circle",
  "ellipse",
  "defs",
  "clipPath",
  "linearGradient",
  "radialGradient",
  "stop"
])

const color = /^(?:#(?:[a-fA-F0-9]{3}|[a-fA-F0-9]{4}|[a-fA-F0-9]{6}|[a-fA-F0-9]{8})|black|white|none|currentColor|transparent|rgb\(\s*\d{1,3}(?:\.\d+)?%?\s*,\s*\d{1,3}(?:\.\d+)?%?\s*,\s*\d{1,3}(?:\.\d+)?%?\s*\))$/i

const number = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/

const numberOrPercent =
  /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?%?$/

const list = /^[-+0-9eE.,\s]+$/

const validId = /^[A-Za-z_][A-Za-z0-9_.:-]{0,127}$/

const localRef =
  /^url\(#([A-Za-z_][A-Za-z0-9_.:-]{0,127})\)$/

const transform =
  /^(?:(?:matrix|scale|translate|rotate|skewX|skewY)\([-+0-9eE.,\s]+\)\s*)+$/

const gradientTags = new Set([
  "linearGradient",
  "radialGradient"
])

const gradientCoordinates = new Set([
  "x1", "y1", "x2", "y2",
  "cx", "cy", "r", "fx", "fy", "fr"
])

const attrs = new Map(Object.entries({
  fill: color,
  stroke: color,

  d: /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+eE-]+$/,

  transform: transform,

  points: list,

  "stroke-dasharray":
    /^(?:none|[-+0-9eE.,\s]+)$/,

  "stroke-linecap":
    /^(butt|round|square)$/,

  "stroke-linejoin":
    /^(round|bevel|miter)$/,

  "fill-rule":
    /^(nonzero|evenodd)$/,

  "alignment-baseline":
    /^baseline$/,

  "text-anchor":
    /^(start|middle|end)$/,

  // Clipping
  "clip-rule":
    /^(nonzero|evenodd)$/,

  clipPathUnits:
    /^(userSpaceOnUse|objectBoundingBox)$/,

  // Gradients
  gradientUnits:
    /^(userSpaceOnUse|objectBoundingBox)$/,

  gradientTransform: transform,

  spreadMethod:
    /^(pad|reflect|repeat)$/,

  offset: numberOrPercent,

  "stop-color": color,

  "stop-opacity": number
}))

for (const name of (
  "x y x1 y1 x2 y2 rx ry r cx cy " +
  "width height stroke-width stroke-miterlimit " +
  "stroke-dashoffset opacity fill-opacity " +
  "stroke-opacity font-size"
).split(" ")) {
  attrs.set(name, number)
}

async function loadFont(name) {
  if (!loaded.has(name)) {
    loaded.set(name, (async () => {
      const data = await readAsset(
        "fonts/" + name + ".woff2"
      )

      const face = await new FontFace(
        "TyporaTikZ_" + name,
        new Uint8Array(data)
      ).load()

      document.fonts.add(face)
    })().catch(e => {
      loaded.delete(name)
      throw e
    }))
  }

  await loaded.get(name)
}

async function safeSvg(xml) {
  // Reject unsafe or oversized SVG input
  if (
    typeof xml !== "string" ||
    xml.length > 1048576 ||
    /<\?|<!|<\s*(?:[\w-]+:)?(?:image|script|style|foreignObject|use)\b/i.test(xml)
  ) {
    throw Error("拒绝不安全的 SVG 或超大输出")
  }

  const svg = new DOMParser()
    .parseFromString(xml.trim(), "image/svg+xml")
    .documentElement

  if (
    svg.localName !== "svg" ||
    svg.namespaceURI !== ns
  ) {
    throw Error(
      "TikZJax 未生成单幅有效 SVG，请检查 TeX 和库依赖"
    )
  }

  // Validate SVG dimensions
  const box = svg.getAttribute("viewBox")
    ?.trim()
    .split(/[\s,]+/)
    .map(Number)

  if (
    !box ||
    box.length !== 4 ||
    !box.every(n =>
      Number.isFinite(n) && Math.abs(n) <= 8192
    ) ||
    box[2] <= 0 ||
    box[3] <= 0
  ) {
    throw Error("SVG 尺寸无效或超限")
  }

  // Isolate SVG IDs
  const prefix =
    "tikz_" + randomBytes(8).toString("hex") + "_"

  const ids = new Map()

  // Resolve references after rebuilding the SVG
  const references = []

  const used = new Set()
  let count = 0

  function rebuild(node, depth) {
    const tag = node.localName

    // Validate SVG elements
    if (
      node.namespaceURI !== ns ||
      !tags.has(tag) ||
      (depth && tag === "svg")
    ) {
      throw Error("不支持的 SVG 元素 " + tag)
    }

    if (++count > 6000 || depth > 80) {
      throw Error("SVG 过于复杂")
    }

    // Gradient stops must belong to a gradient
    if (
      tag === "stop" &&
      !gradientTags.has(node.parentElement?.localName)
    ) {
      throw Error("SVG 渐变节点位置无效")
    }

    // Reject nested clipping paths
    if (
      tag === "clipPath" &&
      node.parentElement?.closest("clipPath")
    ) {
      throw Error("不支持嵌套 SVG 裁剪路径")
    }

    const element = document.createElementNS(ns, tag)

// Normalize supported inline SVG styles
const normalizedAttrs = new Map(
  Array.from(node.attributes, attr => [attr.name, attr])
)

const styleAttr = node.getAttributeNode("style")

if (styleAttr) {
  if (
    styleAttr.namespaceURI !== null ||
    styleAttr.value.length > 131072
  ) {
    throw Error("SVG style 属性无效")
  }

  normalizedAttrs.delete("style")

  const allowedStyles = new Set([
    "fill",
    "stroke",
    "stroke-width",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-dasharray",
    "stroke-dashoffset",
    "stroke-miterlimit",
    "fill-rule",
    "clip-rule",
    "clip-path",
    "opacity",
    "fill-opacity",
    "stroke-opacity",
    "stop-color",
    "stop-opacity",
    "font-size",
    "text-anchor"
  ])

  for (const declaration of styleAttr.value.split(";")) {
    if (!declaration.trim()) continue

    const separator = declaration.indexOf(":")

    if (separator <= 0) {
      throw Error("无效 SVG style 声明")
    }

    const name = declaration
      .slice(0, separator).trim()

    const value = declaration
      .slice(separator + 1).trim()

    if (!allowedStyles.has(name) || !value) {
      throw Error(
        "不支持的 SVG style 属性 " + name
      )
    }

    normalizedAttrs.set(name, {
      name,
      value,
      namespaceURI: null
    })
  }
}

for (const attribute of normalizedAttrs.values()) {
		const { name } = attribute
		const value = attribute.value.trim()

      if (
        !depth &&
        [
          "xmlns",
          "xmlns:xlink",
          "version",
          "viewBox",
          "width",
          "height"
        ].includes(name)
      ) {
        continue
      }

      if (value.length > 131072) {
        throw Error("SVG 属性过长 " + name)
      }

      if (attribute.namespaceURI !== null) {
        throw Error("不支持的 SVG 命名空间属性 " + name)
      }

      // Font handling
      if (
        name === "font-family" &&
        fonts.includes(value)
      ) {
        used.add(value)

        element.setAttribute(
          name,
          "TyporaTikZ_" + value
        )

        continue
      }

      // Register and isolate element IDs
      if (name === "id") {
        if (
          !validId.test(value) ||
          ids.has(value)
        ) {
          throw Error("SVG ID 无效或重复")
        }

        const id = prefix + value

        ids.set(value, {
          id,
          tag,
          element
        })

        element.setAttribute("id", id)
        continue
      }

      // Clipping references
      if (name === "clip-path") {
        if (value === "none") {
          element.setAttribute(name, value)
          continue
        }

        if (
          node.closest("clipPath") ||
          gradientTags.has(tag) ||
          tag === "defs" ||
          tag === "stop"
        ) {
          throw Error("不支持的 SVG 裁剪引用位置")
        }

        const match = localRef.exec(value)

        if (!match) {
          throw Error("拒绝不安全的 SVG 裁剪引用")
        }

        references.push({
          element,
          name,
          target: match[1],
          allowedTags: ["clipPath"]
        })

        continue
      }

      // Local gradient references
      if (
        (name === "fill" || name === "stroke") &&
        value.startsWith("url(")
      ) {
        const match = localRef.exec(value)

        if (!match) {
          throw Error("拒绝不安全的 SVG 渐变引用")
        }

        references.push({
          element,
          name,
          target: match[1],
          allowedTags: [
            "linearGradient",
            "radialGradient"
          ]
        })

        continue
      }

      // Gradient coordinates support percentages
      if (
        gradientTags.has(tag) &&
        gradientCoordinates.has(name)
      ) {
        if (!numberOrPercent.test(value)) {
          throw Error("SVG 渐变坐标无效 " + name)
        }

        element.setAttribute(name, value)
        continue
      }

      // Validate remaining attributes
      if (!attrs.get(name)?.test(value)) {
        throw Error(
		  "不支持的 SVG 属性或值 " +
		  name + " = " + JSON.stringify(value.slice(0, 200))
        )
      }

      element.setAttribute(name, value)
    }

    // Rebuild child nodes
    for (const child of node.childNodes) {
      if (child.nodeType === 1) {
        element.append(
          rebuild(child, depth + 1)
        )
      } else if (
        child.nodeType === 3 &&
        tag === "text"
      ) {
        element.append(
          document.createTextNode(child.data)
        )
      } else if (child.textContent.trim()) {
        throw Error("SVG 含异常文本")
      }
    }

    return element
  }

  const output = rebuild(svg, 0)

  // Resolve and validate all local references
  for (const reference of references) {
    const target = ids.get(reference.target)

    if (
      !target ||
      !reference.allowedTags.includes(target.tag)
    ) {
      throw Error(
        "无效 SVG 内部引用 " + reference.target
      )
    }

    // Prevent direct ancestor/self references
    if (target.element.contains(reference.element)) {
      throw Error("拒绝循环 SVG 引用")
    }

    reference.element.setAttribute(
      reference.name,
      `url(#${target.id})`
    )
  }

  // Set output dimensions
  output.setAttribute("viewBox", box.join(" "))
  output.setAttribute("width", box[2] + "pt")
  output.setAttribute("height", box[3] + "pt")

  output.style.maxWidth = "100%"
  output.style.height = "auto"

  // Load required mathematical fonts
  await Promise.all(
    [...used].map(loadFont)
  )

  return output
}

module.exports = { safeSvg }