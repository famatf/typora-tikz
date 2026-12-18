const fs = require("fs").promises
const path = require("path")
const { createHash } = require("crypto")
const version = "@rod2ik/tikzjax@1.6.0+limits2"
const root = "tikz-local://assets/"
const read = file => fs.readFile(path.join(__dirname, file))
const { manifest, readAsset } = require("./assets")

// Extract only leading declarations. Let TeX handle the actual picture.
function job(source) {
  if (typeof source !== "string" || Buffer.byteLength(source) > 32768) throw Error("代码块超过 32 KiB")
  let body = source.replace(/\r\n?/g, "\n").trim()
  const libraries = new Set()
  const packages = Object.create(null)
  const visible = body.replace(/(^|[^\\])%[^\n]*/gm, "$1")
  // Early diagnostics only. Isolation is enforced independently by the Worker.
  const unsafe = visible.match(/\\(?:input|include|includegraphics|openin|openout|write|read|special|directlua|immediate|catcode|shipout|documentclass|csname|endcsname)(?![a-zA-Z])/)
  if (unsafe) throw Error("不支持文件、动态命令或底层输出指令 " + unsafe[0])
  if (body.includes("\0")) throw Error("输入含空字符")
  while (true) {
    body = body.replace(/^(?:\s|%[^\n]*\n)+/, "")
    const declaration = /^\\(usetikzlibrary|usepackage)\s*\{([^{}]*)\}/.exec(body)
    if (!declaration) break
    const library = declaration[1] === "usetikzlibrary"
    for (const value of declaration[2].split(",")) {
      const name = value.trim()
      if (library) {
        if (!manifest.tex.includes("tikzlibrary" + name + ".code.tex.gz") || name === "external")
          throw Error("本地未提供或未启用 TikZ 库 " + name)
        libraries.add(name)
      } else {
        if (!manifest.tex.includes(name + ".sty.gz")) throw Error("本地未提供宏包 " + name)
        packages[name] = ""
      }
    }
    body = body.slice(declaration[0].length)
  }
  if (/\\(?:usepackage|usetikzlibrary)\b/.test(body)) throw Error("请将无选项的库和宏包声明放在代码块开头")
  if (!visible.includes("\\begin{tikzpicture}") || !visible.includes("\\end{tikzpicture}"))
    throw Error("需要完整的 \\begin{tikzpicture} … \\end{tikzpicture}")
  const options = { tikzLibraries: [...libraries].join(","), texPackages: packages }
  const key = createHash("sha256").update(JSON.stringify([version, source, options])).digest("hex")
  return { body, options, key }
}

function diagnostic(message) {
  const lines = String(message || "Worker 异常退出").split(/\r?\n/)
  const first = lines.findIndex(line => line.startsWith("!"))
  return (first < 0 ? lines.slice(0, 3) : lines.slice(first, first + 4)).join("\n").slice(0, 500)
}

// Single owner, one RPC at a time. On timeout or abnormal exit discard all VM state.
class Engine {
  constructor(log = () => {}, timeout = 30000) {
    this.log = log
    this.timeout = timeout
    this.uid = 0
    this.epoch = 0
  }

  reset(reason = "编译已取消") {
    this.epoch++
    const old = this.worker
    this.worker = null
    old?.terminate()
    this.reject?.(Error(reason))
    this.reject = null
  }

  async start(epoch) {
    const names = ["core.dump.gz", "tex.wasm.gz", ...manifest.tex.map(name => "tex_files/" + name)]
    const [prefix, runtime, ...files] = await Promise.all([
      read("worker-prefix.js"), readAsset("run-tex.js"), ...names.map(readAsset)
    ])
    if (epoch !== this.epoch) throw Error("启动已取消")
    const entries = names.map((name, i) => [root + name, new Uint8Array(files[i])])
    const url = URL.createObjectURL(new Blob([prefix, "\n;\n", runtime], { type: "text/javascript" }))
    try {
      this.worker = new Worker(url)
      await this.rpc("init", [])
      this.worker.postMessage({ type: "assets", entries }, entries.map(([, data]) => data.buffer))
      await this.rpc("load", [root])
      this.log("worker-ready")
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  rpc(method, args) {
    const worker = this.worker
    const uid = ++this.uid
    return new Promise((resolve, reject) => {
      this.reject = reject
      worker.onerror = e => {
        if (this.worker === worker) this.reset(e.message || "Worker 运行异常")
      }
      worker.onmessageerror = () => {
        if (this.worker === worker) this.reset("Worker 消息错误")
      }
      worker.onmessage = ({ data }) => {
        if (this.worker !== worker) return
        if (data.type === "init" && method === "init") resolve()
        if (data.type === "result" && data.uid === uid && data.complete) resolve(data.payload)
        if (data.type === "error" || data.type === "uncaughtError") reject(Error(diagnostic(data.error?.message)))
      }
      if (method !== "init") worker.postMessage({ type: "run", uid, method, args })
    }).finally(() => { this.reject = null })
  }

  async compile({ body, options }) {
    const cold = !this.worker
    const start = performance.now()
    const epoch = this.epoch
    let timer
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error("编译超时，已终止 Worker")), this.timeout)
    })
    try {
      if (cold) await Promise.race([this.start(epoch), deadline])
      if (epoch !== this.epoch) throw Error("编译已取消")
      const xml = await Promise.race([this.rpc("texify", [body, options]), deadline])
      if (typeof xml !== "string" || xml.length > 1048576) throw Error("SVG 输出无效或超过限制")
      this.log(cold ? "cold" : "warm", Math.round(performance.now() - start))
      return xml
    } catch (e) {
      this.reset()
      throw e
    } finally {
      clearTimeout(timer)
    }
  }
}

module.exports = { Engine, job, version }
