// Applied only to the SHA-512 pinned, freshly extracted Worker. Fail closed on drift.
// Bound virtual file growth BEFORE the geometric buffer expansion in library.writeSync.
// Also cap DVI-to-SVG output before Buffer.concat and reject partial TeX results.
module.exports = source => {
  function edit(before, after) {
    if (source.split(before).length !== 2) throw Error("TikZJax bundle mismatch: " + before)
    source = source.replace(before, () => after)
  }
  edit("const hn=()=>{Xr=[],zr={}", "let budget;const hn=()=>{budget=2097152;Xr=[],zr=Object.create(null)")
  edit("Cn=(A,t)=>{const e=Qn;", [
    "Cn=(A,t)=>{",
    // PGFPlots probes two absent optional drivers. Report ENOENT without doing I/O.
    'if(Xr.length>=1024)throw Error("Too many virtual files");',
    'if(t==="r"&&["tikzlibrarypgfplots.surfshading.code.tex","pgflibrarypgfplots.surfshading.pgfsys-ximera.def"].includes(A)){Xr.push({filename:A,erstat:1,eof:true});return Xr.length-1}',
    'if(t==="r"&&!self.tikzFileAllowed(A))throw Error("Virtual read denied: "+A.slice(0,100));',
    'if(t==="w"&&!["input.log","input.aux","input.dvi"].includes(A))throw Error("Virtual write denied");',
    'const e=Qn;'
  ].join(""))
  edit("fn=(A,t,e,r)=>{for(", 'fn=(A,t,e,r)=>{if((budget-=r??t.length-(e??0))<0)throw Error("TeX output exceeds 2 MiB");for(')
  edit('B=ln("input.dvi")', 'B=ln("input.dvi");if(/^!/m.test(Wr.Buffer.from(ln("input.log")).toString()))throw Error("TeX error")')
  edit("const t=[],e=new Zr.Writable({write(A,e,r){try{t.push", 'let size=0;const t=[],e=new Zr.Writable({write(A,e,r){if((size+=A.length)>1048576)throw Error("SVG output exceeds 1 MiB");try{t.push')
  return "/* Typora-TikZ: modified worker with per-job limits and TeX error checks */\n" + source
}
