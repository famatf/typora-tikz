const { Engine, job, version } = require("./compile")
const { Queue } = require("./queue")
const { safeSvg } = require("./svg")

const settings = require("./settings")

class TyporaTikZ extends BasePlugin {
  hotkey = () => [{ hotkey:"ctrl+alt+t", callback:() => this.call() }]
  call = () => settings.open(this)

  configure() {
    this.queue.delay = this.options.delay
    this.queue.engine.timeout = this.options.timeout * 1000
    this.queue.capacity = this.options.capacity
    this.queue.trim()
    this.paint()
  }

  paint = () => document.querySelectorAll("#write .typora-tikz").forEach(node => settings.apply(this,node))

  process() {
    const diagnostics = require("./diagnostics")
    const log = diagnostics.log
    const queue = this.queue = new Queue(new Engine(log), safeSvg, log)
    this.options = settings.read()
    this.configure()
    if (!this.options.active) return
    new MutationObserver(this.paint).observe(document.head, { childList:true, subtree:true, attributes:true })
    document.head.addEventListener("load", this.paint, true)
    const snapshots = new WeakMap()
    require("./export").install(this.utils, snapshots, queue)
    const hub = this.utils.eventHub
    hub.on(hub.eventType.beforeFileOpen, () => queue.clear())
    const observer = new MutationObserver(() => {
      for (const [id, state] of queue.states) {
        if (!state.view.attached()) queue.remove(id)
      }
    })
    observer.observe(document.getElementById("write"), { childList: true, subtree: true })

    this.utils.thirdPartyDiagramParser.register({
      lang: "tikz", mappingLang: "stex", interactiveMode: false, destroyWhenUpdate: true,
      checkSelector: ".typora-tikz",
      wrapElement: '<div class="typora-tikz"></div>',
      lazyLoadFunc: async () => {},
      renderStyleGetter: () => ({ height: "auto", textAlign: "center", backgroundColor: "#fff", color: "#111",
        padding: "8px", boxSizing: "border-box" }),
      createFunc: ($wrap, source) => {
        const target = $wrap[0]
        const fence = target.closest(".md-fences")
        if (!fence) return
        const id = fence.getAttribute("cid")
        const attached = () => target.isConnected && target.closest(".md-fences") === fence &&
          fence.getAttribute("cid") === id && fence.getAttribute("lang")?.toLowerCase() === "tikz"
        let task
        const view = {
          attached,
          current: () => attached() && this.utils.getFenceContentByCid(id) === source,
          show: svg => {
            svg.setAttribute("data-tikz", task.key)
            snapshots.set(target, { key: task.key, svg })
            target.replaceChildren(svg)
            settings.apply(this,target)
            if (!target.dataset.menu) {
              this.utils.contextMenu.register(target, () => [{label:"Typora-TikZ 设置", action:() => this.call()}])
              target.dataset.menu = "true"
            }
            target.dataset.state = "ready"
          },
          error: message => {
            target.textContent = "Typora-TikZ：" + message
            target.style.whiteSpace = "pre-wrap"
            target.dataset.state = "error"
            log("error", id)
          }
        }
        target.dataset.state = "pending"
        target.textContent = "TikZJax 编译中…"
        try {
          task = job(source)
          queue.submit(id, task, view)
        } catch (error) {
          queue.remove(id)
          view.error(error.message)
        }
      },
      versionGetter: () => version,
    })
    log("registered", this.utils.typoraVersion, this.utils.electronVersion)
    diagnostics.start(this.utils, queue, safeSvg)
  }
}

module.exports = { plugin: TyporaTikZ }
