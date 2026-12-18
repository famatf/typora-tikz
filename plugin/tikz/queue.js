class Queue {
  constructor(engine, render, log, delay = 600) {
    this.engine = engine
    this.render = render
    this.log = log
    this.delay = delay
    this.states = new Map()
    this.cache = new Map()
    this.bytes = 0
    this.capacity = 64
    this.busy = false
  }

  remove(id) {
    const state = this.states.get(id)
    if (!state) return
    clearTimeout(state.timer)
    this.states.delete(id)
    if (state.compiling) this.engine.reset()
  }

  clear() {
    for (const id of this.states.keys()) this.remove(id)
  }

  submit(id, task, view) {
    this.remove(id)
    if (this.states.size >= 128) return view.error("等待中的图形过多，请分批打开")
    const state = { task, view }
    this.states.set(id, state)
    state.timer = setTimeout(() => {
      state.ready = true
      this.drain()
    }, this.delay)
  }

  remember(key, xml) {
    this.cache.set(key, xml)
    this.bytes += xml.length * 2
    this.trim()
  }

  trim() {
    while (this.cache.size > this.capacity || this.bytes > 8 * 1024 * 1024) {
      const oldest = this.cache.keys().next().value
      this.bytes -= this.cache.get(oldest).length * 2
      this.cache.delete(oldest)
    }
  }

  async drain() {
    if (this.busy) return
    this.busy = true
    try {
      while (true) {
        const entry = [...this.states].find(([, s]) => s.ready)
        if (!entry) break
        const [id, state] = entry
        const { task, view } = state
        const current = () => this.states.get(id) === state && view.current()
        try {
          if (!current()) continue
          const start = performance.now()
          let xml = this.cache.get(task.key)
          const hit = xml !== undefined
          if (hit) {
            this.cache.delete(task.key)
            this.cache.set(task.key, xml)
          } else {
            state.compiling = true
            xml = await this.engine.compile(task)
            state.compiling = false
          }
          if (!current()) continue
          const svg = await this.render(xml)
          if (!current()) continue
          if (!hit) this.remember(task.key, xml)
          view.show(svg)
          this.log(hit ? "hit" : "mounted", id, +(performance.now() - start).toFixed(2))
        } catch (error) {
          if (current()) view.error(error.message)
        } finally {
          if (this.states.get(id) === state) this.states.delete(id)
        }
      }
    } finally {
      this.busy = false
    }
  }
}

module.exports = { Queue }
