const { readAsset, manifest: { fonts } } = require("./assets")
const { job } = require("./compile")

const selector = '#write .md-fences[lang="tikz" i]'
const css = `
#write .md-diagram-panel[lang="tikz"] {
  break-inside: avoid; page-break-inside: avoid; display:block;
  max-width:100%; margin: 0.65em auto; padding:0; overflow:visible;
}
#write .typora-tikz { background:#fff!important; color:#111!important;  }
#write .typora-tikz svg { max-width:100%; height:auto!important; vertical-align:middle; }
@media print {
  #write .typora-tikz svg { max-height: 76vh; }
}`

async function faces(svgs) {
  const used = new Set()
  for (const svg of svgs) {
    for (const node of svg.querySelectorAll("[font-family]")) {
      const family = node.getAttribute("font-family")
      const name = family.slice("TyporaTikZ_".length)
      if (family !== "TyporaTikZ_" + name || !fonts.includes(name)) throw Error("数学字体不在清单内")
      used.add(name)
    }
  }
  const rules = await Promise.all([...used].map(async name => {
    const data = await readAsset("fonts/" + name + ".woff2")
    return "@font-face{font-family:TyporaTikZ_" + name + ";src:url(data:font/woff2;base64," +
      data.toString("base64") + ") format('woff2')}"
  }))
  return rules.join("\n")
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const changed = () => Error("文档或图形已更改，请重新导出")

async function prepare(utils, snapshots, queue) {
  const file = utils.getFilePath()
  const entries = [...document.querySelectorAll(selector)].map((fence, i) => {
    const id = fence.getAttribute("cid")
    if (!File.editor.fences.queue[id]) File.editor.fences.addCodeBlock(id)
    const source = utils.getFenceContentByCid(id)
    const label = "第 " + (i + 1) + " 幅图"
    let key
    try { key = job(source).key } catch (e) { throw Error(label + " " + e.message) }
    return { fence, source, id, key, label }
  })
  const verify = () => {
    const now = document.querySelectorAll(selector)
    if (file !== utils.getFilePath() || now.length !== entries.length ||
      entries.some(({ fence, source, id }, i) => fence !== now[i] || source !== utils.getFenceContentByCid(id))) throw changed()
  }
  const svgs = []
  for (const { fence, id, key, label } of entries) {
    let requested = false
    let idle = 0
    for (;;) {
      verify()
      const target = fence.querySelector(".typora-tikz")
      const snap = snapshots.get(target)
      if (snap?.key === key && snap.svg === target.firstElementChild) {
        svgs.push(snap.svg)
        break
      }
      const state = queue.states.get(id)
      if (!state && requested && target?.dataset.state === "error") throw Error(label + " " + target.textContent)
      if (!requested && state?.task.key !== key) {
        requested = true
        await utils.diagramParser.renderDiagram(id)
      } else {
        if (state?.task.key === key) requested = true
        if (!state && ++idle > 100) throw Error(label + " 无法获取最新预览")
        await sleep(40)
      }
    }
  }
  const fontCss = await faces(svgs)
  verify()
  return { entries, verify, fontCss }
}

function install(utils, snapshots, queue) {
  // obgnail's before callback is synchronous. Keep its CSS hook and wrap
  // the asynchronous Typora method after the framework has installed its hooks.
  const enabled = opt => opt && !opt.noStyle && !opt.forImage &&
    (opt.type === "html" || opt.type === "pdf" || opt.forPrint) && document.querySelector(selector)
  utils.exportHelper.register("typora-tikz", opt => enabled(opt) ? css : "")
  utils.eventHub.on(utils.eventHub.eventType.allPluginsHadInjected, () => {
    const api = File.editor.export
    const original = api.exportToHTML
    api.exportToHTML = async function(options, ...rest) {
      if (!enabled(options)) return original.call(this, options, ...rest)
      try {
        const { verify, entries, fontCss } = await prepare(utils, snapshots, queue)
        let html = await original.call(this, { ...options }, ...rest)
        verify()
        // Inspect inert markup only. Never reserialize unrelated user HTML.
        const template = document.createElement("template")
        template.innerHTML = html
        const panels = template.content.querySelectorAll('.md-diagram-panel[lang="tikz" i]')
        if (panels.length !== entries.length || entries.some(({key}, i) =>
          panels[i].querySelector(".typora-tikz svg")?.getAttribute("data-tikz") !== key)) throw changed()
        const end = html.search(/<\/head>/i)
        if (end < 0) throw Error("导出文档缺少 head")
        let head = html.slice(0, end)
        // The default GitHub theme requests Open Sans at export time.
        if (!options.forPrint) head = head.replace(/<link\b[^>]*href=['"]https:\/\/fonts\.googleapis\.com\/css\?family=Open\+Sans[^'"]*['"][^>]*>/gi, "")
          .replace(/@include-when-export\s+url\(https:\/\/fonts\.googleapis\.com\/css\?family=Open\+Sans[^)]*\);/g, "")
        return head + "<style>" + fontCss + "</style>" + html.slice(end)
      } catch (e) {
        document.body.classList.remove("ty-show-notification")
        utils.notification.show(utils.escape("TikZ 导出已停止。" + e.message), "error", 10000)
        throw e
      }
    }
  })
}
module.exports = { install }
