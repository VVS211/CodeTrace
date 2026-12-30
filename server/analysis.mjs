import path from 'node:path'
import ts from 'typescript'
import { structuredPatch } from 'diff'
const { basename, extname, join, dirname } = path.posix

const source = /\.(?:[cm]?[jt]sx?|vue|svelte|py|go|rb|rs|java|kt|php|swift|cpp|c|cc|cxx|h|hpp|hxx|hh|cs|dart|sh|lua|scala)$/i
const code = /\.(?:[cm]?[jt]sx?|vue|svelte)$/i
const cppFile = /\.(?:cpp|cc|cxx|c|h|hpp|hxx|hh)$/i
const config = /^(?:package\.json|requirements\.txt|pyproject\.toml|go\.mod|pom\.xml|Cargo\.toml|Gemfile|Dockerfile|Makefile|CMakeLists\.txt|composer\.json|build\.gradle)$/i
const ignore = /^(?:\.|node_modules$|dist$|vendor$|target$|out$|build(?:[-_].*)?$|coverage$|__pycache__$|venv$|env$|Pods$|bin$|obj$|backups$|fixtures$|output$|models$|secrets?$|credentials?$)/i
const sensitive = /(?:^|[_.-])(?:secrets?|credentials?|passwords?|tokens?|private[-_]?key|service[-_]?account|id_rsa|\.?env)(?:[_.-]|$)/i
const cppKeywords = new Set(['if','else','for','while','switch','case','catch','return','sizeof','alignof','decltype','static_assert','throw','new','delete','namespace','using','typedef','const','constexpr','static','inline','virtual','explicit','friend','operator'])

export const ignored = name => ignore.test(name) || sensitive.test(name)
export function allowed(file) {
  const name = basename(file)
  return !file.split('/').some(ignored) && !/(?:\.min\.\w+|\.lock|lock\.json|lock\.yaml|\.map|\.d\.ts|\.bundle\.js|\.log)$/i.test(name)
    && (source.test(file) || config.test(name) || /\.(html?|css|less|scss|sass|styl|mdx?|json|ya?ml|sql|xml|toml|graphql|proto|cmake)$/i.test(name))
}

export const defaultCriteria = [
  { id:'clarity', name:'代码可读性', kind:'clarity', weight:40 },
  { id:'simplicity', name:'逻辑简洁度', kind:'simplicity', weight:35 },
  { id:'coupling', name:'模块独立性', kind:'coupling', weight:25 }
]
export const round = x => Math.round(x*10)/10
const clamp = x => round(Math.max(0, Math.min(100,x)))
export function rate(criteria, stats, last = {}, manual = {}) {
  const items = criteria.map(c=>{
    const raw = manual[c.id] ?? (c.kind==='manual' ? last[c.id] ?? c.initial ?? 80 : stats[c.kind])
    return {...c, value:clamp(raw), pending:c.kind==='manual' && manual[c.id]===undefined}
  })
  return {items, score:round(items.reduce((s,i)=>s+i.value*i.weight,0)/items.reduce((s,i)=>s+i.weight,0))}
}
export function parseFile(file, text) {
  const lines = text.split(/\r?\n/)
  if (!lines.at(-1)) lines.pop()
  const refs = new Set(), names = new Set()
  let syntax = 0
  if (code.test(file)) {
    const body = /\.(vue|svelte)$/i.test(file) ? [...text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).join('\n') : text
    const tree = ts.createSourceFile(file,body,ts.ScriptTarget.Latest,false,/\.[jt]sx$/i.test(file)?ts.ScriptKind.TSX:/\.js$/i.test(file)?ts.ScriptKind.JSX:ts.ScriptKind.TS)
    syntax = tree.parseDiagnostics.length
    function visit(node) {
      if (ts.isImportDeclaration(node)||ts.isExportDeclaration(node)) {
        if(node.moduleSpecifier?.text) refs.add(node.moduleSpecifier.text)
      }
      if(ts.isCallExpression(node) && (node.expression.kind===ts.SyntaxKind.ImportKeyword || node.expression.escapedText==='require') && node.arguments[0]?.text) refs.add(node.arguments[0].text)
      if(ts.isFunctionDeclaration(node)||ts.isClassDeclaration(node)||ts.isInterfaceDeclaration(node)||ts.isVariableDeclaration(node)||ts.isMethodDeclaration(node)) {
        if(node.name?.text) names.add(node.name.text)
      }
      ts.forEachChild(node,visit)
    }
    visit(tree)
  } else if (cppFile.test(file)) {
    for(const m of text.matchAll(/^\s*#\s*include\s*"([^"]+)"/gm)) refs.add('./'+m[1])
    for(const m of text.matchAll(/^\s*#\s*include\s*<(opencv2|Eigen|cv_bridge|rclcpp|ros|boost|fmt|spdlog|yaml-cpp|nlohmann|onnxruntime|NvInfer)[^>]*>/gm)) {
      refs.add(m[1]==='opencv2'?'OpenCV':m[1]==='Eigen'?'Eigen3':m[1])
    }
    for(const m of text.matchAll(/^\s*(?:template\s*<[^>]*>\s*)?(?:class|struct|namespace|enum\s+class)\s+([A-Za-z_]\w*)/gm)) {
      if(!cppKeywords.has(m[1])) names.add(m[1])
    }
    for(const m of text.matchAll(/^\s*(?:inline\s+|static\s+|constexpr\s+|virtual\s+|[[a-z_:\]]+\s+)*[A-Za-z_][\w:<>,&*\s]{1,48}\s+(?:[A-Za-z_]\w*::)?([A-Za-z_]\w*)\s*\([^;{}]*\)\s*(?:const\s*)?(?:noexcept\s*)?\{/gm)) {
      if(!cppKeywords.has(m[1])) names.add(m[1])
    }
  } else if (basename(file) === 'CMakeLists.txt') {
    for(const m of text.matchAll(/(?:src|include|tools|tests)\/[\w./-]+\.(?:cpp|hpp|h|cc|py)/g)) refs.add(m[0])
    for(const m of text.matchAll(/add_(?:executable|library)\s*\(\s*([\w-]+)/g)) names.add(m[1])
  } else {
    for(const m of text.matchAll(/^\s*(?:from\s+|import\s+(?:static\s+)?|use\s+|#include\s*["<]|require\s*[( ]?["']|@import\s+["'])([\w.:@/-]+)/gm)) refs.add(m[1])
    for(const m of text.matchAll(/^\s*(?:async\s+|public\s+|private\s+|export\s+|static\s+)*(?:fn|func|def|function|class|struct|interface)\s+(\w+)/gm)) names.add(m[1])
    if(file.endsWith('.go')) for(const m of text.matchAll(/^\s*(?:import\s+)?"([\w./-]+)"/gm)) refs.add(m[1])
    if(file.endsWith('.py')) for(const m of text.matchAll(/from\s+(\.+)\s+import\s+(\w+)/g)) refs.add(m[1]+m[2])
  }
  if (/\.(html?|vue|svelte)$/i.test(file)) for(const m of text.matchAll(/(?:src|href)=["']([^"']+?)["']/g)) if(!m[1].includes(':')) refs.add(m[1])
  const active = lines.filter(l=>l.trim())
  const n = Math.max(1,active.length)
  const branches = (text.match(/\b(if|else|switch|case|while|for|catch|elif|except|unless|match)\b|&&|\|\||\s\?\s/g)||[]).length
  const long = active.filter(l=>l.length>100).length
  const deep = active.filter(l=>/^(?: {12}|\t{3})/.test(l)).length
  const todo = (text.match(/\b(TODO|FIXME|HACK|XXX)\b/g)||[]).length
  return {path:file, lines:lines.length, refs:[...refs].slice(0,200), symbols:[...names].slice(0,30), syntax, todo,
    clarity:clamp(100-(long*100+deep*50)/n-Math.max(0,n-250)*0.06),
    simplicity:clamp(100-branches*85/(n+12)-Math.max(0,branches-20)*0.7),
    hygiene:clamp(100-todo*6-syntax*15)}
}

function dependencies(files) {
  const libs = new Map()
  const put=(name,version,group)=>{if(name && name.length<120) libs.set(name,{name,version:String(version||'').slice(0,60),group})}
  for(const [file,{text}] of files) {
    const name=basename(file)
    if(!config.test(name)) continue
    if(['package.json','composer.json'].includes(name)) {
      try{
        const pkg=JSON.parse(text)
        for(const k of ['devDependencies','dependencies','peerDependencies','require']) {
          for(const [lib,v] of Object.entries(pkg[k]||{})) put(lib,v,k==='devDependencies'?'开发':'运行')
        }
      }catch{}
    } else if(name==='CMakeLists.txt') {
      for(const m of text.matchAll(/find_package\s*\(\s*([\w.-]+)(?:\s+([\d.]+))?[^)]*\)/gi)) {
        const ver = m[2] || ''
        const grp = /Python|GTest|Catch/i.test(m[1]) ? '开发/测试' : '运行'
        put(m[1], ver, grp)
      }
    } else if(name==='requirements.txt') {
      for(const m of text.matchAll(/^([\w.-]+)([!=~<>].*)?/gm)) put(m[1],m[2],'运行')
    } else if(name==='go.mod') {
      for(const m of text.matchAll(/^\s*(?:require\s+)?([\w./-]+)\s+(v[\w.-]+)/gm)) put(m[1],m[2],'运行')
    } else if(name==='Cargo.toml') {
      for(const m of (text.split('[dependencies]')[1]||'').split(/\n\[/)[0].matchAll(/^([\w-]+)\s*=\s*"?([^"\n]+)/gm)) put(m[1],m[2],'运行')
    } else if(name==='pom.xml'){
      for(const m of text.matchAll(/<dependency>[\s\S]*?<artifactId>(.*?)<\/artifactId>(?:\s*<version>(.*?)<\/version>)?/g)) put(m[1],m[2],'运行')
    }
  }
  return libs
}

function role(file) {
  const b = basename(file)
  if(b === 'CMakeLists.txt') return '工程构建配置：定义 C/C++ 编译目标、依赖库与自动化测试'
  if(config.test(b)) return '描述项目配置、依赖或构建方式'
  if(/^config\//i.test(file)) return '系统运行配置或参数文件'
  if(/(?:tests?|specs?)[/.]|__tests__|Tests?\.(?:cpp|py|ts|js)$/i.test(file)) return '自动化测试：验证模块逻辑与边界行为'
  if(/^tools\//i.test(file)) return '离线基准测试、数据处理或诊断工具脚本'
  if(/(?:router|routes?|urls)[./]/i.test(file)) return '按访问地址分发请求或切换页面'
  if(/(?:views?|pages?|screens?|components?|ui)[/]|\.vue$|\.tsx$/i.test(file)) return '组织界面内容并处理用户操作'
  if(/(?:stores?|state|context|redux)[./]/i.test(file)) return '集中管理多处共用的数据'
  if(/(?:models?|schema|types?|entities)[./]/i.test(file)) return '定义数据的结构和约束'
  if(/(?:api|services?|controllers?|http|client)[./]/i.test(file)) return '处理数据请求或业务逻辑'
  if(/(?:utils?|helpers?|lib)[/]/i.test(file)) return '封装可以反复使用的工具方法'
  if(/\.(css|less|scss)$/.test(file)) return '控制页面布局和视觉样式'
  if(/^(main|app|server|index|manage|start|run)\./i.test(b)) return '程序主入口：初始化配置并串联核心模块'
  if(/\.hpp$|\.h$/i.test(b)) return '声明 ' + basename(file, extname(file)) + ' 模块的数据结构与对外接口'
  return source.test(file)?'实现 '+basename(file,extname(file))+' 模块的逻辑':'提供配置、资源或说明'
}
export function analyze(files) {
  const libs=dependencies(files)
  const lookup=new Map()
  const byBase=new Map()
  for(const file of files.keys()) {
    const key=file.replace(/\.[^.\/]+$/,'')
    lookup.set(key,file)
    if(/\/(index|__init__)$/.test(key)) lookup.set(dirname(file),file)
    const b=basename(file)
    if(!byBase.has(b)) byBase.set(b,file)
  }
  function resolve(file,ref) {
    let r=ref.split('?')[0]
    if(file.endsWith('.py')) r=r.replace(/^(\.*)(.*)$/,(_,prefix,rest)=>(prefix?'../'.repeat(prefix.length-1)+'./':'')+rest.replaceAll('.','/'))
    if(/\.(java|kt|cs)$/.test(file)) r=r.replaceAll('.','/')
    r=r.replace(/^[@~]\//,'src/').replace(/^\//,'')
    const clean=r.replace(/^\.\//,'')
    const candidates=[
      join(dirname(file),r), r, 'src/'+r, 'include/'+clean, 'src/'+clean, 'tools/'+clean, 'tests/'+clean,
      r.replace(/\.js$/,''), join(dirname(file),r.replace(/\.js$/,''))
    ]
    for(const x of candidates) {
      if(files.has(x)) return x
      if(lookup.has(x)) return lookup.get(x)
    }
    if(cppFile.test(file) && byBase.has(basename(clean))) return byBase.get(basename(clean))
    if(/\.(java|kt)$/.test(file)) return lookup.get('src/main/java/'+r)
  }
  const detail=[],incoming=new Map(),lang={}
  const sums={clarity:0,simplicity:0,coupling:0,hygiene:0}
  let lineCount=0, count=0
  for(const [file,{info}] of files) {
    const links=new Set(),external=[]
    for(const ref of info.refs) {
      const target=resolve(file,ref)
      if(target) { if(target!==file) links.add(target); continue }
      if(!/^[.@~\/]/.test(ref)||/^@[^/]+\//.test(ref)){
        const pkg=ref.startsWith('@')?ref.split('/').slice(0,2).join('/'):ref.split(/[/.]/)[0]
        if(pkg && !libs.has(pkg)) libs.set(pkg,{name:pkg,version:'',group:'代码引用'})
        if(pkg)external.push(pkg)
      }
    }
    // Pair C++ header <-> implementation links when matching stem exists in include/ & src/
    if(/^src\/[^/]+\.(?:cpp|cc|cxx)$/i.test(file)) {
      const stem=basename(file,extname(file))
      for(const ext of ['.hpp','.h']) {
        const hdr='include/'+stem+ext
        if(files.has(hdr)) links.add(hdr)
      }
    }
    for(const l of links) incoming.set(l,(incoming.get(l)||0)+1)
    detail.push({path:file,lines:info.lines,role:role(file),links:[...links],external,symbols:info.symbols,syntax:info.syntax})
    lineCount+=info.lines
    if(source.test(file)) {
      const ext=extname(file).slice(1).toUpperCase()
      lang[ext]=(lang[ext]||0)+1
      count++
      sums.clarity+=info.clarity
      sums.simplicity+=info.simplicity
      sums.coupling+=clamp(100-links.size*4)
      sums.hygiene+=info.hygiene
    }
  }
  const stats=Object.fromEntries(Object.entries(sums).map(([k,v])=>[k,count?round(v/count):0]))
  stats.tests=clamp(100*detail.filter(d=>/(?:tests?|specs?)[/.]|__tests__|test_|Tests?\.(?:cpp|py)$/i.test(d.path)).length/Math.max(1,count)*4)
  let manifest={}
  try{manifest=JSON.parse(files.get('package.json')?.text||'{}')||{}}catch{}
  const scriptNames=['dev','start','serve','build','test'].filter(k=>typeof manifest.scripts?.[k]==='string')
  const declared=[manifest.main,manifest.module].filter(s=>typeof s==='string').map(s=>s.replace(/^\.\//,''))
  const isTest=p=>/(?:test|spec)[/.]|__tests__|Tests\.(?:cpp|py)$/i.test(p)
  const rank=d=> (declared.includes(d.path)?65:/^(?:main|server|manage|run|start|__main__)\./i.test(basename(d.path))?50:/^(?:app|index|program)\./i.test(basename(d.path))?28:0)
    +(!incoming.has(d.path)?10:0)+Math.min(12,d.links.length)-d.path.split('/').length-(isTest(d.path)?40:0)
  const ordered=detail.filter(d=>source.test(d.path)).sort((a,b)=>rank(b)-rank(a))
  const entry=ordered[0]||detail[0]
  const map=new Map(detail.map(d=>[d.path,d]))
  const flow=[],seen=new Set()
  const queue=entry?[entry]:[]
  while(queue.length&&flow.length<12) {
    const item=queue.shift()
    if(seen.has(item.path))continue
    seen.add(item.path)
    flow.push(item.path)
    queue.push(...item.links.map(l=>map.get(l)).filter(x=>x&&!isTest(x.path)))
  }
  const lessons=extractLessons(files,detail,entry)
  const mainLang=Object.keys(lang).sort((a,b)=>lang[b]-lang[a])[0]
  const stack=['OpenCV','Eigen3','Threads','react','vue','express','next','django','flask','fastapi','svelte','spring-boot-starter-web','vite','axios','pinia'].filter(l=>libs.has(l)).slice(0,5)
  const languages={JS:'JavaScript',TS:'TypeScript',PY:'Python',JSX:'JavaScript 和 JSX',TSX:'TypeScript 和 JSX',RS:'Rust',CS:'C#',CPP:'C++',HPP:'C++ 头文件',H:'C/C++ 头文件',C:'C'}
  const summary=[
    mainLang?'主要使用 '+(languages[mainLang]||mainLang)+(files.has('CMakeLists.txt')?'（C++17 / CMake 工程）':'')+'。':'',
    stack.length?'核心依赖包括 '+stack.join('、')+'。':'',
    scriptNames.length?'package.json 声明了 '+scriptNames.join('、')+' 脚本。':'',
    entry?'建议从 '+entry.path+' 读起。':'当前没有可解析的文件。',
    entry?.links.length?'它直接关联 '+entry.links.slice(0,4).map(f=>basename(f)).join('、')+(entry.links.length>4?' 等 '+entry.links.length+' 个模块':'')+'。':'',
    flow.length>1?'已按依赖与数据流梳理出 '+flow.length+' 步阅读主链路，点击任意模块即可查看源码与上下游引用。':''
  ].join('')
  return {detail,libs:[...libs.values()],lang,lineCount,flow,summary,stats,lessons}
}

export function impacted(changed, ...versions) {
  const reverse=new Map()
  for(const analysis of versions) for(const d of analysis.detail) {
    for(const ref of d.links) {
      if(!reverse.has(ref)) reverse.set(ref,new Set())
      reverse.get(ref).add(d.path)
    }
  }
  const seen=new Set(changed),queue=changed.map(path=>({path,depth:0})),result=[]
  for(const cur of queue) for(const next of reverse.get(cur.path)||[]) {
    if(seen.has(next)) continue
    seen.add(next)
    const node={path:next,via:cur.path,depth:cur.depth+1}
    result.push(node)
    queue.push(node)
  }
  return result
}
export function patchFor(path,before,after) {
  const a=before??'',b=after??''
  const patch=structuredPatch(path,path,a,b,'','',{context:3,timeout:150,maxEditLength:3000})
  const hunks=patch?.hunks || [{oldStart:1,newStart:1,lines:[...(a?a.split('\n').map(l=>'-'+l):[]),...(b?b.split('\n').map(l=>'+'+l):[])]}]
  const lines=hunks.flatMap(h=>h.lines)
  return {path,kind:before==null?'新增':after==null?'删除':'修改',plus:lines.filter(l=>l.startsWith('+')).length,minus:lines.filter(l=>l.startsWith('-')).length,hunks}
}

const patterns=[
  ['cache','缓存与复用','性能优化',/\b(?:cache|memo|useMemo|lru_cache|cached|useCallback|redis)\b/i,
  '把算过的结果放在手边，下次遇到同样的问题就直接取。','像便利店把热销商品放到门口。第一次取货仍要走到仓库，之后拿起来就快了。但商品有保质期，数据更新后也要让旧缓存失效。','试着用同一个输入连续调用两次，再换一个输入。找出缓存的钥匙是什么，以及谁负责清除旧值。'],
  ['state','状态管理','界面开发',/\b(useState|useReducer|defineStore|createStore|useSelector|reactive|ref|pinia|zustand)\b/,
  '把会变的数据放在明确的位置，让用到它的界面一起更新。','购物车总价、商品数量和角标像同一块记分牌的三个显示屏。只修改一份商品列表，再由它算出三个值，就不容易出现彼此矛盾的数字。','找一次数据写入和两处读取。假设把数据复制一份单独更新，哪个界面会先显示错误？'],
  ['async','异步与并发','系统架构',/\b(async|await|Promise|std::thread|std::atomic|asyncio|CompletableFuture)\b/,
  '把需要等的工作交给独立线程或异步流程，不阻塞主链路实时计算。','点餐拿到号码牌后可以先找座位。把耗时收包、串口发送或渲染移到独立线程，主循环就能稳定保持高帧率。','找到创建线程或等待结果的那一行，检查共享数据如何加锁或无锁同步，以及退出时如何安全回收。'],
  ['event','事件驱动','架构设计',/\b(addEventListener|onClick|emit|EventEmitter|subscribe|dispatchEvent|onclick)\b/,
  '把“发生了什么”和“发生后做什么”拆开。','门铃只负责发出信号。有人听到去开门，摄像头听到开始录像。以后再加一个响应动作，门铃本身不必知道。','沿着事件名找出发送方与接收方。重复进入页面时有没有重复注册？离开时由谁取消订阅？'],
  ['api','请求与协议通信','网络通信',/\b(fetch|axios|requests|HttpClient|express|FastAPI|http\.|app\.get|request\(|sockaddr_in|sendAll)\b/i,
  '发送方与接收方按固定帧头、字节序与校验约定交换数据。','像寄包裹必须写清收件地址和封条校验码，二进制串口/TCP 协议通过固定帧头和累加和确保每一帧完整可靠。','找出帧头定义与校验计算的位置，思考丢包、半包或超时重连时系统如何恢复。'],
  ['guard','异常处理与安全守卫','可靠性',/\b(catch|except|finally|throw|raise|Result<|panic!|std::isfinite)\b/,
  '提前想好数据异常或超时时怎么办，避免单次错误让系统失控。','像保险丝和护栏：对非有限值（NaN/Inf）、超龄数据或连接断开做前置门控，第一时间切回安全状态。','假设传感器断流 100 毫秒，跟踪异常会被哪一层捕获，输出指令会如何降级保护。'],
  ['tests','自动化回归测试','工程实践',/\b(describe|assert|expect|pytest|unittest|TestCase|test\(|add_test\()\b/,
  '把关键边界条件写进可重复运行的测试，每次重构后自动核对。','像出厂质检台：覆盖正常输入、空值、极大角度与断流边界，确保算法优化不会悄悄破坏已有能力。','查看测试文件里的边界用例，设计一个尚未覆盖的极端工况并写清预期输出。'],
  ['function','函数与抽象','编程基础',/\b(function|def|func|fn|return)\b|=>/,
  '给一段处理步骤起个名字，以后只需要提供它需要的输入。','像一台榨汁机。使用者关心输入会得到什么输出，把重复步骤封装后，修改规则只需要改一处。','找出这段代码的输入、返回值，以及它有没有顺手修改外部状态。']
]
function extractLessons(files,detail,entry) {
  const out=[]
  if(entry){
    const hit=detail.find(d=>d.links.length) || entry
    out.push({id:'modules',title:'模块化与依赖边界',category:'架构设计',file:hit.path,brief:'把不同职责拆到不同文件里，再用明确的接口连接它们。',
      explanation:hit.links.length?hit.path+' 直接依赖了 '+hit.links[0]+'。就像插头和插座，只要头文件或接口契约不变，内部实现就可以独立升级替换。':'像把书按章节整理，给每一章安排明确的主题。文件内部可以独立调整，只把其他文件真正需要的入口公开。',
      practice:'列出这个文件对外提供的接口。改掉其中一个函数签名后，查看哪些上游文件会受影响。'})
  }
  for(const [id,title,category,re,brief,explanation,practice] of patterns) {
    for(const [file,f] of files) {
      if(!source.test(file))continue
      const m=re.exec(f.text)
      if(m){
        const line=f.text.slice(0,m.index).split('\n').length
        out.push({id,title,category,file,line,brief,explanation,practice})
        break
      }
    }
  }
  return out
}
