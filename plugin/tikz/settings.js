const fs = require("fs")
const path = require("path")
const file = path.join(process.env.APPDATA, "Typora-TikZ", "settings.json")
const defaults = { active:true, align:"center", width:100, scale:100, light:"#ffffff", dark:"#ffffff",
  delay:600, timeout:30, capacity:64 }
const ranges = { width:[10,100], scale:[10,400], delay:[0,5000], timeout:[5,30], capacity:[0,64] }
function normalized(data) {
  const out = { ...defaults }
  if (typeof data.active === "boolean") out.active = data.active
  if (["left","center","right"].includes(data.align)) out.align = data.align
  for (const key of ["dark","light"]) if (/^#[0-9a-f]{6}$/i.test(data[key])) out[key] = data[key]
  for (const [key,[min,max]] of Object.entries(ranges)) {
    if (Number.isInteger(data[key])) out[key] = Math.max(min,Math.min(data[key],max))
  }
  return out
}
function read() {
  try { return normalized(JSON.parse(fs.readFileSync(file,"utf8"))) }
  catch (e) {
    if (e.code !== "ENOENT") console.warn("Typora-TikZ settings", e)
    return { ...defaults }
  }
}
function apply(plugin, node) {
  const {align,width,scale,dark,light} = plugin.options
  const rgb = getComputedStyle(document.body).backgroundColor.match(/\d+/g)?.map(Number)
  const night = rgb && rgb[0]*0.3 + rgb[1]*0.59 + rgb[2]*0.11 < 128 && rgb[3] !== 0
  node.style.textAlign = align
  node.style.backgroundColor = night ? dark : light
  const svg = node.querySelector("svg")
  if (!svg) return
  svg.style.maxWidth = width + "%"
  svg.setAttribute("width",svg.viewBox.baseVal.width * scale / 100 + "pt")
}
async function open(plugin) {
  const { utils, queue } = plugin
  const {response, data} = await utils.formDialog.modal({
    title:"Typora-TikZ " + require("./version.json").version + " · TikZJax 1.6.0",
    data:{ ...plugin.options },
    schema:({Group, Controls:C}) => {
      const number = (key,label) => C.Integer(key).Label(label).Min(ranges[key][0]).Max(ranges[key][1])
      return [
        Group(C.Switch("active").Label("启用 TikZ（重启生效）"),
          C.Segment("align").Label("对齐").Options({left:"左",center:"中",right:"右"}),
          number("width","最大宽度 (%)"), number("scale","缩放 (%)"),
          C.Color("light").Label("浅色主题背景"), C.Color("dark").Label("深色主题背景")),
        Group(number("delay","防抖 (ms)"),number("timeout","超时 (秒)"),number("capacity","缓存图数"),
          C.Action("clear").Label("清理当前窗口缓存"))
      ]
    },
    actions:{ clear:() => { queue.cache.clear(); queue.bytes = 0; utils.notification.show("缓存已清理") } }
  })
  if (!response) return
  const next = normalized(data)
  const temp = file + "." + require("crypto").randomUUID()
  try {
    fs.mkdirSync(path.dirname(file), {recursive:true})
    fs.writeFileSync(temp, JSON.stringify(next,null,2), {flag:"wx"})
    fs.renameSync(temp,file)
  } catch {
    utils.notification.show("无法保存 TikZ 设置，请检查用户目录权限","error")
    return
  }
  plugin.options = next
  plugin.configure()
  utils.notification.show("TikZ 设置已保存，启用开关在重启后生效")
}
module.exports = {read, open, apply}
