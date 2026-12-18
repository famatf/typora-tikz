// Dedicated Worker only. No host path resolution or native fetch fallback.
;(() => {
  let assets
  self.addEventListener("message", ({ data }) => {
    if (data.type === "assets" && !assets) assets = new Map(data.entries)
  })
  self.tikzFileAllowed = name =>
    ["input.tex", "input.log", "input.aux", 'TeXinputs:"input.aux"', "input.dvi"].includes(name) ||
    /^\w{1,48}\.tfm$/.test(name) || assets.has("tikz-local://assets/tex_files/" + name + ".gz")
  self.fetch = async url => {
    const bytes = assets?.get(url)
    if (!bytes) throw Error("Unknown local asset")
    return new Response(bytes)
  }
})()
