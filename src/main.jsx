import React, {useCallback,useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Bell, Search, PanelLeft, ChevronDown, ChevronsUpDown, Check, CheckCircle2, CircleAlert, Settings, CircleHelp, GitCommitHorizontal, ChartNoAxesCombined, Workflow, BookOpen, LayoutDashboard, Plus, FolderGit2, HardDrive, Pause, Play, Trash2, Archive, X, Sparkles, SlidersHorizontal, FolderOpen, ChevronRight, UploadCloud, ScanLine, ArrowUpRight, FileCode2, Keyboard, ArrowLeft, ArrowRight, RefreshCw, BellRing, LoaderCircle} from 'lucide-react'
import './base.css'
import './dashboard.css'
import {AppContext, useApp, Dialog, Tabs, Panel, Title, Save, api, cx, Empty, Hint} from './common'
import {Dashboard} from './Dashboard'
import {Analysis,Learn,InsightDialogs,allLessons} from './Insights'
import {Scores,ScoreDialogs} from './Scores'
import {History,Alerts,RecordDialogs} from './Records'
const pages={
 home:['项目概览',LayoutDashboard,Dashboard],
 history:['修改记录',GitCommitHorizontal,History],
 analysis:['项目解析',Workflow,Analysis],
 learn:['原理学习',BookOpen,Learn],
 scores:['效果评估',ChartNoAxesCombined,Scores],
 alerts:['消息中心',Bell,Alerts],
 settings:['系统设置',Settings,SettingsPage]
}
const modeName={local:'本地项目',zip:'ZIP 快照',demo:'示例项目'}
function ProjectIcon({project:p}){
 return <span className={'project-icon '+p.mode}>{p.mode==='demo'?<svg viewBox="0 0 28 28" width="26"><path fill="#e2e5ff" d="m4 22 5-16h4l5 8 3-8h4l-5 16h-4l-5-8-3 8Z"/></svg>:p.mode==='zip'?<Archive size={20}/>:<FolderGit2 size={20}/>}</span>
}
function Sidebar({page}){
 const {state,project:p,choose,go,open,unread}=useApp()
 const [show,set]=useState(false)
 const ref=useRef(null)
 useEffect(()=>{
   const hide=e=>{if(!ref.current?.contains(e.target)||e.key==='Escape')set(false)}
   document.addEventListener('pointerdown',hide);document.addEventListener('keydown',hide)
   return()=>{document.removeEventListener('pointerdown',hide);document.removeEventListener('keydown',hide)}
 },[])
 return <aside className="sidebar">
  <button className="brand" onClick={()=>go('home')}><img src="/logo.svg" alt=""/><span>CodeTrace</span></button>
  <div className="proj-wrap" ref={ref}>
    {p?<>
      <button className="project-select" aria-expanded={show} onClick={()=>set(!show)} title="切换或接入项目"><ProjectIcon project={p}/><span className="switch-text"><strong>{p.name}</strong><small>{modeName[p.mode]}</small></span><ChevronsUpDown size={16}/></button>
      {show&&<div className="project-options">
        {state.projects.map(o=><button key={o.id} onClick={()=>{set(false);choose(o.id)}}><ProjectIcon project={o}/><span className="switch-text"><strong>{o.name}</strong><small title={o.root}>{o.root||modeName[o.mode]}</small></span>{o.id===p.id&&<Check size={16}/>}</button>)}
        <button className="add-one" onClick={()=>{open('add');set(false)}}><Plus size={18}/>接入项目</button>
      </div>}
    </>:<button className="project-select" onClick={()=>open('add')} title="接入第一个项目"><span className="project-icon local"><Plus size={18}/></span><span className="switch-text"><strong>尚未接入项目</strong><small>点击接入本地目录或 ZIP</small></span></button>}
  </div>
  <nav><p>工作空间</p>
  {Object.entries(pages).slice(0,-1).map(([id,[title,Icon]])=><button key={id} title={title} className={cx(page===id&&'active')} onClick={()=>go(id)}><Icon size={19}/><span>{title}</span>{id==='alerts'&&!!unread&&<em>{unread}</em>}</button>)}</nav>
  <nav className="sidefoot">
    <button onClick={()=>open('guide')} title="使用指南"><CircleHelp size={19}/><span>使用指南</span></button>
    <button className={cx(page==='settings'&&'active')} onClick={()=>go('settings')} title="系统设置"><Settings size={19}/><span>系统设置</span></button>
  </nav>
 </aside>
}
function Topbar({toggle}){
 const {project:p,go,open,unread,offline}=useApp()
 const status=offline?'连接中断':p?.error?'监听异常':p?.mode==='local'?(p.watchMode==='manual'?'手动扫描模式':p.paused?'已暂停记录':'自动记录中'):'本地服务在线'
 return <header className="topbar">
   <button className="icon-btn collapse" title="切换侧边栏" onClick={toggle}><PanelLeft size={19}/></button><i/>
   <button className="global-search" disabled={!p} onClick={()=>open('search')}><Search size={17}/><span>搜索修改、文件或原理…</span><kbd>Ctrl K</kbd></button>
   <button className={cx('status',offline||p?.error?'err':p?.paused?'idle':'')} onClick={()=>p&&go('settings')}><i/>{status}</button><i/>
   <button className="icon-btn bell" title="消息中心" disabled={!p} onClick={()=>go('alerts')}><Bell size={20}/>{!!unread&&<em/>}</button>
   <button className="avatar" title="工作区设置" onClick={()=>p?go('settings'):open('guide')}><img alt="本地用户" src="/avatar.svg"/></button>
 </header>
}
function AddDialog({update=false}){
 const {project,choose,state,refresh,notify,close}=useApp()
 const [mode,setMode]=useState(update?'ZIP 压缩包':'本地目录')
 const [root,path]=useState(''),[name,rename]=useState(''),[file,upload]=useState()
 const isZip=mode==='ZIP 压缩包'
 const submit=async()=>{
   const result=isZip?await api('zip',file,update?{project:project.id}:{name:name||file.name.replace(/\.zip$/i,'')}):await api('add',{root:root.trim().replace(/^"|"$/g,''),name})
   if(update){await refresh();close();notify(result.changed?'已记录两个版本的差异':'本次没有检测到改动')}
   else {await choose(result.id,'analysis');notify('已接入项目，解析完成')}
 }
 return <Dialog title={update?'导入新版本':'接入项目'} width={545} footer={<><button className="btn" onClick={close}>取消</button><Save onClick={submit} disabled={isZip?!file:!root.trim()} icon={update?UploadCloud:Plus}>{update?'对比并记录':'接入并解析'}</Save></>}>
  <div className="stack">{!update&&<Tabs items={['本地目录','ZIP 压缩包']} value={mode} set={setMode}/>}
  {isZip?<label className="drop-zip" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();upload(e.dataTransfer.files[0])}}><UploadCloud size={29}/><b>{file?.name||'拖入 ZIP 或点击选择文件'}</b><small>最大 48 MB，仅读取源文件和配置</small><input hidden type="file" accept=".zip" onChange={e=>upload(e.target.files[0])}/></label>:
  <label className="field">项目目录<div className="flex"><input autoFocus placeholder="如 /path/to/your-project 或 ~/projects/my-app" value={root} onChange={e=>path(e.target.value)}/>{state.native&&<Save kind="" onClick={async()=>{const data=await api('choose',{});if(data.path)path(data.path)}} icon={FolderOpen}>浏览</Save>}</div></label>}
  {!update&&<label className="field">项目名称（可选）<input placeholder="默认使用文件夹或压缩包名称" maxLength={60} value={name} onChange={e=>rename(e.target.value)}/></label>}
  <Hint>{update?'请使用相同的目录结构。新版本缺少的文件会记作删除。':isZip?'ZIP 将作为本地快照保存。以后导入新版本可以对比变化。':'建立初始快照后，服务会自动记录文件保存。默认排除依赖目录、构建产物和 .env 等常见敏感文件。'} 源码与记录保存在这台电脑，使用 AI 前可预览发送内容。</Hint>
  </div>
 </Dialog>
}
function SearchDialog(){
 const {history,project:p,open,go}=useApp()
 const [q,set]=useState('')
 const query=q.trim().toLowerCase()
 const lessons=allLessons(p)
 const options=[
  ...history.filter(c=>[c.title,c.notes,...c.files.map(f=>f.path)].join(' ').toLowerCase().includes(query)).slice(0,8).map(c=>[GitCommitHorizontal,c.title,'修改记录',()=>open('detail',{cid:c.id})]),
  ...p.analysis.detail.filter(f=>(f.path+' '+f.symbols.join(' ')).toLowerCase().includes(query)).slice(0,12).map(f=>[FileCode2,f.path,'文件',()=>open('file',{file:f.path})]),
  ...lessons.filter(l=>(l.title+l.brief).toLowerCase().includes(query)).map(l=>[BookOpen,l.title,'原理',()=>open('lesson',{lesson:l})])]
 return <Dialog width={610} title="搜索当前项目"><div className="stack"><input type="search" autoFocus placeholder="输入修改内容、文件名、函数名或原理…" value={q} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')options[0]?.[3]()}}/>
  <div className="results">{!query?<>{Object.entries(pages).slice(1).map(([id,[title,Icon]])=><button key={id} onClick={()=>go(id)}><Icon size={18}/><span>{title}</span><ChevronRight size={15}/></button>)}</>:options.length?options.map(([Icon,name,type,click],i)=><button key={i} onClick={click}><Icon size={18}/><span>{name}</span><small>{type}</small></button>):<Empty icon={Search} title="没有匹配的结果"/>}</div></div></Dialog>
}
function Guide(){
 const {open}=useApp()
 const data=[
  ['01','接入本地项目','选择目录即可开始。项目快照和历史保存在服务目录下的 .codetrace 中，不会修改源文件。ZIP 项目可手动导入新版本。'],
  ['02','保存并关联改动','服务运行时，连续 650 毫秒没有新的文件事件就会记录一次修改。同批修改自动合并，也可在记录详情手动关联。关机或暂停期间只补记前后差异。'],
  ['03','理解项目与原理','解析页按静态引用关系梳理入口、模块和依赖。点击知识点可查看通俗解释、练习和对应源码。配置兼容的 AI 服务后可按需深入讲解。'],
  ['04','评估效果','在效果评估里设置维度与权重。静态评分是辅助指标，实际体验或性能请根据测试结果手动评分。示例项目的分数与趋势用于演示。'],
  ['05','检查影响','引用过改动文件的模块会出现在消息中心。静态分析可能无法识别动态引用或自定义别名，建议再运行对应测试。']
 ]
 return <Dialog width={565} title="使用指南" footer={<button className="btn primary" onClick={()=>open('add')}><Plus size={17}/>接入项目</button>}><div className="stack">{data.map(([n,t,d])=><div key={n} className="guide-item"><span>{n}</span><div><h3>{t}</h3><p>{d}</p></div></div>)}</div></Dialog>
}
function SettingsPage(){
 const {project:p,open,act,notify,scan,desktop,setDesktop}=useApp()
 const local=p.mode==='local'
 function option(Icon,title,text,action){return <div className="setting-row"><Icon size={21}/><div><h3>{title}</h3><p>{text}</p></div><div>{action}</div></div>}
 return <>
 <Title title="系统设置"><button className="btn primary" onClick={()=>open('add')}><Plus size={17}/>接入项目</button></Title>
 <div className="stack">
 <Panel title="当前项目">
 {option(FolderGit2,p.name,p.root||modeName[p.mode],p.mode!=='demo'&&<button className="btn" onClick={scan}>{local?'立即扫描':'导入新版本'}</button>)}
 {local&&option(ScanLine,'自动记录',p.error||'连续保存合并为一次记录。恢复记录后将检查暂停期间的净变化。',<Save kind="" icon={p.paused?Play:Pause} onClick={()=>act('pause')}>{p.paused?'恢复记录':'暂停记录'}</Save>)}
 {option(SlidersHorizontal,'评分标准',p.criteria.map(c=>c.name).join('、'),<button className="btn" onClick={()=>open('criteria')}>编辑标准</button>)}
 {option(Sparkles,'AI 深入解析','可选 Codex、Antigravity 或兼容接口。发送前可预览项目摘要和代码片段。',<button className="btn" onClick={()=>open('ai')}>解析设置</button>)}
 {p.mode!=='demo'&&option(Trash2,'移除项目','删除本机的快照、记录与学习进度，保留原始项目文件。',<button className="btn danger" onClick={()=>open('remove')}>移除</button>)}
 </Panel>
 <Panel title="本地服务">
 {option(BellRing,'桌面通知','网页打开时，当前项目发现新的关联影响会发送浏览器通知。',<Save kind="" icon={null} onClick={async()=>{
   if(desktop){setDesktop(false);return}
   if(!('Notification' in window)||await Notification.requestPermission()!=='granted')throw Error('请在浏览器中允许本地站点发送通知')
   setDesktop(true);notify('桌面通知已开启')
 }}>{desktop?'关闭通知':'开启通知'}</Save>)}
 {option(HardDrive,'CodeTrace 1.0','仅在本机运行。请妥善保管 .codetrace 内的数据库，历史源码以压缩形式存储，未加密。',<button className="link" onClick={()=>open('guide')}>使用指南<ArrowRight size={15}/></button>)}
 </Panel>
 </div>
 </>
}
function Dialogs(){
 const {state,modal,act,close,choose,project,notify}=useApp()
 if(!modal.type)return null
 if(modal.type==='add'||modal.type==='upload')return <AddDialog update={modal.type==='upload'}/>
 if(modal.type==='search')return <SearchDialog/>
 if(modal.type==='guide')return <Guide/>
 if(modal.type==='remove')return <Dialog title="移除项目" footer={<><button className="btn" onClick={close}>取消</button><Save kind="danger" icon={Trash2} onClick={async()=>{const next=state.projects.find(o=>o.id!==project.id)?.id||'';await act('remove');await choose(next);notify('已移除项目')}}>确认移除</Save></>}><p>将永久删除「{project.name}」的本地快照、历史记录和学习进度。原始项目文件会保留。</p></Dialog>
 return <><RecordDialogs/><InsightDialogs/><ScoreDialogs/></>
}
const emptyViews={
  history:['修改记录','还没有接入任何项目','接入本地目录或 ZIP 后，CodeTrace 会自动合并连续保存、生成带语法高亮的逐行 Diff，并支持备注与双向手动关联。',[
    ['01','自动防抖记录','连续 650ms 无新保存自动归档为一次修改，无需提交 Git。'],
    ['02','安全语法高亮','内置零外部依赖词法着色，支持按文件筛选与日志导出。'],
    ['03','双向关联笔记','可为任意修改补充原因备注，并与历史修改建立双向跳转。']
  ]],
  analysis:['项目解析','等待接入项目以生成深度架构解析','接入后将自动扫描源码语言占比、构建依赖关系与阅读主链路；同时支持本地原理图灯箱与零外链数学推导展示。',[
    ['01','多语言静态解析','原生支持 TS / JS / Vue / C++17 / CMake / Python / Go / Rust 引用与符号识别。'],
    ['02','图解与公式排版','支持本地 SVG/PNG 原理图点击放大及纯 Unicode 数学公式块。'],
    ['03','AI 可选深入解析','支持本机 CLI 或自定义接口，发送前完整预览并自动遮盖敏感行。']
  ]],
  learn:['原理学习','接入项目后自动提取原理课程','可结合静态模式识别与 AI 深度提炼生成绑定真实源码行号的学习卡片、动手练习与随堂自测。',[
    ['01','源码精确联动','每张卡片直达对应源文件与高亮行号，边看原理边读真代码。'],
    ['02','收藏与掌握进度','已收藏或掌握的知识点在源码重构删改后仍可长期归档保留。'],
    ['03','随堂自测巩固','支持嵌入式选择题与即时解析，适合团队新人快速上手项目。']
  ]],
  scores:['效果评估','暂未配置项目评分标准','本清空版不含任何预置项目数据。接入项目后，可自由设定 1~10 项静态或实测手动维度、权重比例、优化方向与红线标准。',[
    ['01','自定义多维权重','自由组合代码静态指标与业务/性能实测手动维度（1~10 项）。'],
    ['02','红线与方向提示','支持为每项维度标注 ↑/↓ 方向、合格红线、高要求线及安全门。'],
    ['03','任意两版双轨对比','随时对比任意两次历史记录的单项涨跌与综合得分趋势。']
  ]],
  alerts:['消息中心','暂无关联影响提醒','当被修改的文件被其他模块引用时，系统会自动沿依赖图追踪直接与间接影响并在此汇总提醒。',[
    ['01','直接与间接追踪','区分第 1 层直接调用与多层间接波及，点击直达对应源码。'],
    ['02','未读角标管理','支持一键全部标为已读与浏览器本地桌面通知（默认关闭）。'],
    ['03','本地零外发','所有依赖计算完全在本机完成，源码不离开你的电脑。']
  ]],
  settings:['系统设置','本地工作区尚未接入项目','接入本地目录或 ZIP 后，可在此管理自动监听开关、手动扫描、自定义评分标准与 AI 解析服务。',[
    ['01','纯本机运行','默认仅监听 127.0.0.1，数据保存在本机 .codetrace SQLite 数据库。'],
    ['02','安全隐私过滤','自动跳过 .git、node_modules、build、.env 及超 512KB/二进制文件。'],
    ['03','远程路径兼容','对网络盘或 WSL UNC 路径自动降级为安全手动扫描模式。']
  ]]
}
function EmptyWorkspace({page}){
  const {open}=useApp()
  if(page==='home'){
    return <section className="panel welcome">
      <img src="/logo.svg" alt="CodeTrace"/>
      <h1>欢迎使用 CodeTrace 本地代码工作台</h1>
      <p>当前为干净清空版（0 个预置项目）。接入任意本地代码目录或 ZIP 快照，即可自动追踪修改记录与 Diff、分析文件依赖影响、沉淀原理学习并按自定义指标评估改动效果。</p>
      <div className="actions">
        <button className="btn primary" onClick={()=>open('add')}><Plus size={17}/>接入第一个项目</button>
        <button className="btn" onClick={()=>open('guide')}><CircleHelp size={17}/>查看使用指南</button>
      </div>
      <div className="welcome-steps">
        <div><span>01</span><b>本地优先 · 数据不出机</b><small>源码快照、Diff 与评分保存在本机 .codetrace SQLite 数据库中，绝不修改原始代码。</small></div>
        <div><span>02</span><b>多语言静态解析</b><small>支持 TS / JS / Vue / C++17 / CMake / Python / Go / Rust 等引用关系与反向影响传播分析。</small></div>
        <div><span>03</span><b>自定义效果评估</b><small>支持 1~10 项自定义权重、红线标准与手动实测录入，客观记录每次演进趋势。</small></div>
      </div>
    </section>
  }
  const [title,heading,desc,cards]=emptyViews[page]||emptyViews.settings
  const Icon=pages[page]?.[1]||LayoutDashboard
  return <>
    <Title title={title}><button className="btn primary" onClick={()=>open('add')}><Plus size={17}/>接入项目</button></Title>
    <section className="panel welcome">
      <span className="project-icon local" style={{width:48,height:48}}><Icon size={24}/></span>
      <h2>{heading}</h2>
      <p>{desc}</p>
      <div className="actions">
        <button className="btn primary" onClick={()=>open('add')}><Plus size={17}/>接入第一个项目</button>
        <button className="btn" onClick={()=>open('guide')}><CircleHelp size={17}/>使用指南</button>
      </div>
      <div className="welcome-steps">{cards.map(([n,t,d])=><div key={n}><span>{n}</span><b>{t}</b><small>{d}</small></div>)}</div>
    </section>
  </>
}
function App(){
 const [state,setState]=useState(),[offline,disconnect]=useState(false),[stack,setStack]=useState([]),[toast,message]=useState(null)
 const [page,setPage]=useState(()=>pages[location.hash.slice(1)]?location.hash.slice(1):'home')
 const [desktop,setDesktop]=useState(localStorage.desktop==='true')
 const [mini,fold]=useState(false),[mobile,menu]=useState(false)
 const version=useRef(0),current=useRef(localStorage.project||''),last=useRef(),timeout=useRef()
 const notify=useCallback((text,error=false)=>{clearTimeout(timeout.current);message({text,error});timeout.current=setTimeout(()=>message(null),error?6000:3500)},[])
 const refresh=useCallback(async()=>{
   const requested=current.current
   const data=await api('state',undefined,{project:requested})
   if(requested!==current.current)return
   const recent=data.history[0]
   if(data.project&&last.current?.id===data.project.id&&recent?.id&&recent.id!==last.current.recent){
     const msg='已记录「'+recent.title+'」'+(recent.impacts.length?'，可能影响 '+recent.impacts.length+' 个文件':'')
     notify(msg)
     if(localStorage.desktop==='true'&&recent.impacts.length&&'Notification'in window&&Notification.permission==='granted'){
       try{new Notification('CodeTrace · 关联影响提醒',{body:msg})}catch{}
     }
   }
   last.current=data.project?{id:data.project.id,recent:recent?.id}:null
   version.current=data.version
   current.current=localStorage.project=data.project?.id||''
   setState(data);disconnect(false)
 },[])
 const open=useCallback((type,props={})=>{menu(false);setStack(s=>[...s,{...props,type}])},[])
 const close=useCallback(()=>setStack(s=>s.slice(0,-1)),[])
 const go=useCallback(id=>{
   if(!pages[id])id='home'
   setPage(id);menu(false);setStack([])
   if(location.hash.slice(1)!==id)location.hash=id
   window.scrollTo(0,0)
 },[])
 const choose=async(id,where='home')=>{current.current=id;await refresh();go(where)}
 useEffect(()=>{
  refresh().catch(()=>disconnect(true))
  const poll=async()=>{
    if(document.hidden)return
    try{
     const {version:v}=await api('version')
     if(v!==version.current)await refresh()
     else disconnect(false)
    }catch{disconnect(true)}
  }
  const t=setInterval(poll,1700)
  const onVis=()=>{if(!document.hidden)poll()}
  const key=e=>{
   if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open('search')}
   if(e.key==='Escape'){close();menu(false)}
  }
  const hash=()=>go(location.hash.slice(1))
  document.addEventListener('visibilitychange',onVis)
  window.addEventListener('keydown',key);window.addEventListener('hashchange',hash)
  return()=>{clearInterval(t);document.removeEventListener('visibilitychange',onVis);window.removeEventListener('keydown',key);window.removeEventListener('hashchange',hash)}
 },[])
 useEffect(()=>{document.body.style.overflow=stack.length?'hidden':''},[stack.length])
 if(!state)return <div className="splash"><img src="/logo.svg"/>{offline?'无法连接本地服务，请确认 CodeTrace 正在运行':'正在打开工作空间…'}</div>
 const {project,history}=state
 const unread=history.filter(c=>!c.read&&c.impacts.length).length
 const act=async(action,body={})=>{
    if(!project)return {}
    const result=await api('action',{project:project.id,action,...body})
    if(action!=='remove')await refresh()
    return result
 }
 const scan=async()=>{
   if(!project)return
   if(project.mode==='zip')return open('upload')
   try{if(!(await act('scan')).changed)notify('已完成扫描，未发现新的代码改动')}catch(e){notify(e.message,true)}
 }
 const Page=pages[page][2]
 const modal=stack.at(-1)||{}
 const setTab=tab=>setStack(s=>s.map((m,i)=>i===s.length-1?{...m,tab}:m))
 return <AppContext.Provider value={{...state,state,open,close,modal,setTab,notify,go,act,choose,refresh,unread,scan,offline,desktop,setDesktop:v=>{setDesktop(v);localStorage.desktop=String(v)}}}>
 <div className={cx('layout',mini&&'mini',mobile&&'mobile-show')}>
   {mobile&&<div className="scrim" onClick={()=>menu(false)}/>}
   <Sidebar page={page}/>
   <div className="content"><Topbar toggle={()=>window.innerWidth<=800?menu(!mobile):fold(!mini)}/>
   <main key={(project?.id||'empty')+page}>
     {!project?<EmptyWorkspace page={page}/>:<>
       {(offline||project.error||project.paused||!!project.skipped)&&<div className="notice"><CircleAlert size={16}/>{offline?'本地服务连接中断，正在重连…':project.error|| (project.paused?'自动记录已暂停':project.skipped+' 个超大或二进制文件已跳过')}</div>}
       <Page/>
     </>}
   </main></div>
 </div>
 <Dialogs key={stack.length+modal.type+(modal.cid||'')}/>
 {toast&&<div className={cx('toast',toast.error&&'error')} role="status">{toast.error?<CircleAlert size={18}/>:<CheckCircle2 size={18}/>}{toast.text}<button onClick={()=>message(null)}><X size={16}/></button></div>}
 </AppContext.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
