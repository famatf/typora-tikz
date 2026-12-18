// Only the unmodified npm archive is accepted. No URL or disk path comes from TeX.
const fs = require("fs").promises
const path = require("path")
const { createHash } = require("crypto")
const gunzip = require("util").promisify(require("zlib").gunzip)
const limit = require("./limit-runtime")
const manifest = require("./manifest.json")
const filename = "tikzjax-1.6.0.tgz"
const sha512 = "250a11a882b7801f263c0a2f6769d9ba27d51ad8b9d413e0630a3cb1482d8d6cffd61b48fec56430e173a32deacba55015c027d656598ec6214d5c37954c1d81"
const invalid = () => Error(filename + " 校验失败，请重新下载未解压的官方原包")

async function load() {
  const file = path.join(__dirname, filename)
  const stat = await fs.stat(file).catch(() => null)
  if (!stat?.isFile()) throw Error("请按 README 将 " + filename + " 放在 tikz/index.js 旁")
  if (stat.size !== 5921661) throw invalid()
  const bytes = await fs.readFile(file)
  if (createHash("sha512").update(bytes).digest("hex") !== sha512) throw invalid()

  // This pinned tar uses only short ASCII names and regular files. Never unpack to disk.
  const tar = await gunzip(bytes, { maxOutputLength: 8 * 1024 * 1024 })
  const wanted = new Set(["run-tex.js", "core.dump.gz", "tex.wasm.gz",
    ...manifest.tex.map(name => "tex_files/" + name),
    ...manifest.fonts.map(name => "fonts/" + name + ".woff2")])
  const assets = new Map()
  const prefix = "package/dist/"
  for (let i = 0; tar[i];) {
    const name = tar.toString("ascii", i, i + 100).split("\0")[0]
    const size = parseInt(tar.toString("ascii", i + 124, i + 136), 8)
    const start = i + 512
    if (tar[i + 156] !== 48 || !(size >= 0) || start + size > tar.length) throw invalid()
    const key = name.slice(prefix.length)
    if (name.startsWith(prefix) && wanted.delete(key)) assets.set(key, tar.subarray(start, start + size))
    i = start + 512 * Math.ceil(size / 512)
  }
  if (wanted.size) throw invalid()
  assets.set("run-tex.js", Buffer.from(limit(assets.get("run-tex.js").toString("utf8"))))
  return assets
}

let loading
async function readAsset(name) {
  loading ??= load().catch(error => {
    loading = null
    throw error
  })
  const data = (await loading).get(name)
  if (!data) throw Error("未列入清单的 TikZJax 资源")
  return data
}
module.exports = { manifest, readAsset }
