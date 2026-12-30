import React, { useEffect, useMemo, useState, useRef } from 'react'
import {
  Activity, ArrowRight, ArrowUpRight, BookOpen, Bookmark, Boxes, Braces, Calculator, Camera, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleCheck, Clock3, Code2, Cpu, Crosshair, Database, FileCode2,
  FileSearch, FlaskConical, GitCommitHorizontal, Globe2, GraduationCap, Image as ImageIcon, Layers,
  Lightbulb, ListTree, LoaderCircle, Maximize2, Package, Radio, Search, ShieldCheck, Sliders,
  Sparkles, SquareFunction, Target, Terminal, Workflow, Zap,
} from 'lucide-react'
import { api, CodeHighlight, cx, date, Dialog, Empty, FileLink, fmt, Hint, Loading, Panel,
  relative, Save, Select, short, Tabs, Title, useApp } from './common'
import './insights.css'

const lessonStyles = {
  modules:[Boxes,'gold'], cache:[Database,'violet'], state:[Layers,'blue'],
  async:[Clock3,'mint'], event:[Radio,'coral'], api:[Globe2,'blue'],
  guard:[ShieldCheck,'mint'], tests:[FlaskConical,'violet'], function:[SquareFunction,'gold']
}
const libraryDescriptions = {
  OpenCV:'开源计算机视觉与图像处理库，支持图像滤波、几何变换、特征提取与轻量神经网络推理。',
  Eigen3:'C++ 模板线性代数库，提供高效的矩阵、向量与四元数数值运算。',
  Threads:'多线程并发支持库，用于把采集、计算、通信与界面渲染拆到独立线程并行执行。',
  Python3:'Python 脚本运行环境，常用于自动化测试、数据分析或模型训练。',
  vue:'把数据渲染成页面，数据变化时自动更新界面。',
  react:'把界面拆成可以重复使用的组件。',
  pinia:'让多个页面共享同一份状态。',
  'vue-router':'根据网址决定显示哪一个 Vue 页面。',
  'react-router-dom':'把浏览器地址和 React 页面对应起来。',
  axios:'向服务端发请求，把返回的数据交给页面。',
  vite:'启动本地开发服务，把前端项目打包发布。',
  typescript:'在运行前检查参数和数据的类型是否匹配。',
  next:'组织 React 路由，支持在服务端生成页面。',
  express:'按请求路径把访问分派给对应的处理函数。',
  django:'提供请求分发、数据库访问和模板等常用能力。',
  flask:'连接 Python 处理函数和网站的访问地址。',
  fastapi:'用 Python 定义接口并校验输入数据。',
  pandas:'用表格结构处理和分析数据。',
  numpy:'用数组批量执行数值运算。',
  requests:'从 Python 向其他服务发起 HTTP 请求。',
  pytest:'自动运行测试，核对代码的行为是否符合预期。'
}
export const allLessons = p => {
  const current=[...(p.ai?.lessons || []), ...p.analysis.lessons]
  const ids=new Set(current.map(l=>l.id))
  const archive=Object.values(p.savedLessons||{}).filter(l=>!ids.has(l.id)).map(l=>({...l,archived:true}))
  return [...current,...archive]
}
const stale = p => p.updated > p.ai?.time
const lower = s => s.trim().toLowerCase()

function LessonIcon({ lesson }) {
  const [Icon, tone] = lessonStyles[lesson.id] || [Sparkles,'violet']
  return <span className={'ins-icon ins-'+tone}><Icon size={21}/></span>
}

function Filter({ value, onChange, placeholder }) {
  return <label className="ins-filter"><Search size={16}/>
    <input type="search" aria-label={placeholder} placeholder={placeholder} value={value}
      onChange={e=>onChange(e.target.value)}/>
  </label>
}

const langColors=['var(--status-info)','var(--status-success)','var(--accent-primary)','var(--status-violet)','var(--status-rose)','var(--text-tertiary)']
function Languages({lang}) {
  const items=Object.entries(lang).sort((a,b)=>b[1]-a[1])
  const total=items.reduce((s,x)=>s+x[1],0)
  if(!total)return null
  const shown=items.length>6?[...items.slice(0,5),['其他',items.slice(5).reduce((s,x)=>s+x[1],0)]]:items
  let offset=0
  const stops=shown.map(([,n],i)=>{
    const start=offset
    offset+=n*100/total
    return langColors[i]+' '+start+'% '+offset+'%'
  })
  return <div className="ins-languages">
    <div className="ins-ring" style={{background:'conic-gradient('+stops.join(',')+')'}}>
      <div><b>{fmt(total)}</b><small>源文件</small></div>
    </div>
    <div className="ins-legend">{shown.map(([key,n],i)=>
      <div key={key}><i style={{backgroundColor:langColors[i]}}/>{key}<span>{fmt(n)}</span></div>)}</div>
  </div>
}

function Flow({analysis}) {
  const {open}=useApp()
  const {detail,flow}=analysis
  const ordered=flow.map(path=>detail.find(d=>d.path===path)).filter(Boolean)
  if(!ordered.length)return <Empty icon={Workflow} title="暂未识别到入口文件"/>
  return <div className="ins-flow">
    <p className="ins-caption">按入口和文件引用整理的阅读顺序，实际运行顺序可能不同。</p>
    {ordered.map((d,i)=>{
      const parent=ordered.slice(0,i).find(p=>p.links.includes(d.path))
      return <button key={d.path} className="ins-step" onClick={()=>open('file',{file:d.path})}>
        <span className="ins-step-index">{i+1}</span>
        <span className="ins-step-content">
          <span className="ins-step-name"><b>{d.path}</b>{i===0&&<em>建议入口</em>}</span>
          <span>{parent&&<span className="ins-source">{short(parent.path)} 引用 · </span>}{d.role}</span>
          {d.symbols.length>0&&<span className="ins-tags">{d.symbols.slice(0,5).map(k=><code key={k}>{k}</code>)}</span>}
        </span>
        <ChevronRight size={16}/>
      </button>
    })}
  </div>
}

function Index({type,analysis}) {
  const {open}=useApp()
  const [q,setQ]=useState('')
  const [amount,setAmount]=useState(30)
  const isLib=type==='deps'
  const byLibrary=useMemo(()=>{
    const lookup=new Map()
    if(isLib)for(const file of analysis.detail){
      for(const name of new Set(file.external)){
        if(!lookup.has(name))lookup.set(name,[])
        lookup.get(name).push(file)
      }
    }
    return lookup
  },[isLib,analysis.detail])
  const items=(isLib?analysis.libs:analysis.detail).filter(d=>
    lower(isLib?d.name+' '+d.group:d.path+' '+d.symbols.join(' ')).includes(lower(q)))
  return <div className="ins-index">
    <div className="ins-space"><Filter value={q} onChange={v=>{setQ(v);setAmount(30)}} placeholder={isLib?'搜索依赖名称或类型':'搜索路径或符号'}/><small>{fmt(items.length)} 项</small></div>
    {!items.length&&<Empty icon={FileSearch} title={q?'没有匹配的结果':isLib?'未识别到外部依赖':'暂无可查看的文件'}/>}
    {items.slice(0,amount).map(d=>{
      if(isLib){
        const uses=byLibrary.get(d.name)||[]
        return <details key={d.name} className="ins-dep">
          <summary><Package size={17}/><strong>{d.name}</strong><code>{d.version}</code><span>{d.group}</span><ChevronDown size={16}/></summary>
          {Object.hasOwn(libraryDescriptions,d.name)&&<p>{libraryDescriptions[d.name]}</p>}
          <p>{uses.length?'找到 '+uses.length+' 个直接引用文件':'未识别到直接引用，可能由构建工具或其他模块加载。'}</p>
          {!!uses.length&&<div className="ins-files">{uses.map(f=><FileLink file={f.path} key={f.path}/>)}</div>}
        </details>
      }
      return <button className="ins-index-item" key={d.path} onClick={()=>open('file',{file:d.path})}>
        <FileCode2 size={17}/><span><b>{d.path}</b><small>{d.role}</small></span>
        <small>{fmt(d.lines)} 行</small><ChevronRight size={16}/>
      </button>
    })}
    {amount<items.length&&<button className="link ins-more" onClick={()=>setAmount(n=>n+30)}>加载更多 <ChevronDown size={15}/></button>}
  </div>
}

function MathBlock({item}) {
  if(!item)return null
  return <section className="ins-math">
    <div className="ins-math-head">
      <span className="ins-math-icon"><Calculator size={16}/></span>
      <div>
        <h4>{item.title}</h4>
        {item.intuition&&<p>{item.intuition}</p>}
      </div>
    </div>
    {!!item.formulas?.length&&<div className="ins-formulas">
      {item.formulas.map((f,i)=><div key={i} className="ins-formula-row">
        {f.label&&<span className="ins-formula-label">{f.label}</span>}
        <code className="ins-formula-expr">{f.expr}</code>
      </div>)}
    </div>}
    {!!item.vars?.length&&<div className="ins-vars">
      {item.vars.map(([sym,desc],i)=><div key={i}><code>{sym}</code><span>{desc}</span></div>)}
    </div>}
    {item.example&&<div className="ins-math-ex"><b>代入实测算一遍：</b><span>{item.example}</span></div>}
  </section>
}

function MediaGallery({items}) {
  const {open}=useApp()
  if(!items?.length)return null
  return <div className="ins-gallery-wrap">
    <div className="ins-subhead"><ImageIcon size={16}/><h3>图解原理与实机画面（点击任意图片放大）</h3></div>
    <div className="ins-gallery">
      {items.map((item,i)=><button key={i} className={cx('ins-media-card',item.wide&&'is-wide')} onClick={()=>open('image',{item})}>
        <div className="ins-media-frame">
          <img src={item.src} alt={item.title} loading="lazy"/>
          <span className="ins-media-zoom"><Maximize2 size={14}/>放大查看</span>
        </div>
        <div className="ins-media-meta">
          <div className="ins-space"><strong>{item.title}</strong>{item.badge&&<em>{item.badge}</em>}</div>
          {item.caption&&<p>{item.caption}</p>}
        </div>
      </button>)}
    </div>
  </div>
}

function AIReport({p}) {
  const {open}=useApp()
  const ai=p.ai
  return <Panel title={<span className="ins-label"><Sparkles size={18}/>{ai.title||'AI 深度架构解析报告'}</span>}
    extra={<button className="link" onClick={()=>open('ai')}>重新解析 <ArrowUpRight size={15}/></button>}>
    <div className="ins-report">
      <small>{ai.model} · {date(ai.time)}</small>
      {stale(p)&&<Hint>项目已更新，这份报告基于上一次解析时的代码。</Hint>}
      {ai.tldr&&<div className="ins-tldr"><b>一句话看懂</b><p>{ai.tldr}</p></div>}
      <p>{ai.summary}</p>
      {!!ai.analogySteps?.length&&<div className="ins-analogy">
        <h3>6 步流水线生活类比（30 秒看懂）</h3>
        <div className="ins-analogy-grid">{ai.analogySteps.map((st,i)=>
          <div key={i} className="ins-analogy-step">
            <span className="ins-analogy-num">0{i+1}</span>
            <div><strong>{st.title}</strong><p>{st.desc}</p>{st.metric&&<small>{st.metric}</small>}</div>
          </div>
        )}</div>
      </div>}
      <MediaGallery items={ai.diagrams}/>
      {!!ai.sections?.length&&<div className="ins-report-grid">{ai.sections.map((sec,idx)=>
        <section key={idx} className="ins-report-sec">
          <h3>{sec.title}</h3>
          {sec.lead&&<p>{sec.lead}</p>}
          {!!sec.items?.length&&<ul>{sec.items.map((it,j)=><li key={j}>{it}</li>)}</ul>}
        </section>
      )}</div>}
      {!!ai.mathTopics?.length&&<div className="ins-math-section">
        <div className="ins-subhead"><Calculator size={16}/><h3>底层数学原理精讲（6 大核心推导与实测代入）</h3></div>
        <div className="ins-math-grid">{ai.mathTopics.map((m,i)=><MathBlock key={i} item={m}/>)}</div>
      </div>}
      {!!ai.steps?.length&&<div><h3>端到端运行主链路</h3><ol>{ai.steps.map((s,i)=><li key={i}>{s}</li>)}</ol></div>}
      {!!ai.dependencies?.length&&<div><h3>核心依赖与技术选型</h3><ul>{ai.dependencies.map((s,i)=><li key={i}>{s}</li>)}</ul></div>}
      <small>深度解析已结合真实源码与实拍帧核对，可点击下方阅读流程或文件索引直达对应源码。</small>
    </div>
  </Panel>
}

export function Analysis() {
  const {project:p, go, open}=useApp()
  const a=p.analysis
  const [tab,setTab]=useState('flow')
  const lessons=allLessons(p)
  return <>
    <Title title="项目解析" branch={p.branch}>
      <button className="btn primary" onClick={()=>open('ai')}><Sparkles size={17}/>AI 深入解析</button>
    </Title>
    <div className="ins-stack">
      <Panel className="ins-overview">
        <div className="ins-about">
          <div className="ins-label"><Code2 size={20}/><h2>{p.name}</h2><em>本地解析</em></div>
          <p>{a.summary}</p>
          <div className="ins-facts">
            <span><FileCode2 size={16}/>{fmt(a.detail.length)} 个文件</span>
            <span><Braces size={16}/>{fmt(a.lineCount)} 行</span>
            <span><Package size={16}/>{fmt(a.libs.length)} 项依赖</span>
            <span><Lightbulb size={16}/>{lessons.length} 个知识点</span>
          </div>
        </div>
        <Languages lang={a.lang}/>
      </Panel>
      {p.ai&&<AIReport p={p}/>}
      <div className="ins-columns">
        <Panel>
          <div className="ins-tab-head">
            <Tabs value={tab} set={setTab} items={[['flow','项目流程'],['deps','依赖清单'],['files','文件索引']]}/>
          </div>
          {tab==='flow'?<Flow analysis={a}/>:<Index type={tab} analysis={a} key={tab}/>}
        </Panel>
        <Panel title="值得学习的原理" extra={<button className="link" onClick={()=>go('learn')}>查看全部 <ArrowRight size={15}/></button>}>
          <div className="ins-picks">
          {lessons.slice(0,5).map(l=><button className="ins-pick" key={l.id} onClick={()=>open('lesson',{lesson:l})}>
            <LessonIcon lesson={l}/>
            <span><b>{l.title}</b><small>{l.brief||l.category}</small></span><ChevronRight size={16}/>
          </button>)}
          {!lessons.length&&<Empty icon={BookOpen} title="暂未提取到知识点"/>}
          </div>
        </Panel>
      </div>
    </div>
  </>
}

function Star({lesson}) {
  const {project,act,notify}=useApp()
  const saved=!!project.marks[lesson.id]?.star
  const label=saved?'取消收藏':'收藏知识点'
  return <button className={cx('icon-btn',saved&&'ins-saved')} aria-pressed={saved} title={label}
    aria-label={label} onClick={async()=>{
      try{await act('mark',{lesson:lesson.id,star:true})}catch(e){notify(e.message,true)}
    }}><Bookmark size={18} fill={saved?'currentColor':'none'}/></button>
}

export function Learn() {
  const {project:p,open}=useApp()
  const [filter,setFilter]=useState('all')
  const [q,setQ]=useState('')
  const [category,setCategory]=useState('')
  const list=allLessons(p)
  const total=list.length
  const learned=list.filter(l=>p.marks[l.id]?.learned).length
  const categories=[...new Set(list.map(l=>l.category).filter(Boolean))]
  const visible=list.filter(l=>{
    const mark=p.marks[l.id]
    return (!category||l.category===category)
      &&(filter==='all'||(filter==='new'?!mark?.learned:mark?.[filter]))
      &&lower([l.title,l.brief,l.category,l.explanation,l.file].join(' ')).includes(lower(q))
  })
  return <>
    <Title title="原理学习">
      <button className="btn" onClick={()=>open('ai')}><Sparkles size={17}/>AI 提取原理</button>
    </Title>
    <div className="ins-stack">
      <Panel className="ins-progress">
        <span className="ins-icon ins-gold"><GraduationCap size={25}/></span>
        <div><div className="ins-space"><b>{p.name} · 学习进度</b><span>已掌握 <strong>{learned}</strong> / {total}</span></div>
          <progress max={total||1} value={learned} aria-label="学习进度"/>
        </div>
      </Panel>
      <div className="ins-toolbar">
        <Tabs value={filter} set={setFilter} items={[['all','全部'],['new','待学习'],['learned','已掌握'],['star','我的收藏']]}/>
        <div><Select label="知识分类" value={category} onChange={setCategory} options={[[ '', '全部分类' ],...categories]}/>
          <Filter value={q} onChange={setQ} placeholder="搜索知识点"/></div>
      </div>
      <div className="ins-cards">
        {visible.map(l=><article className="panel ins-card" key={l.id}>
          <div className="ins-space"><div className="ins-label"><LessonIcon lesson={l}/><span>{l.category}</span>{l.ai&&<em>AI</em>}</div><Star lesson={l}/></div>
          <button className="ins-read" onClick={()=>open('lesson',{lesson:l})}>
            <h2>{l.title}</h2><p>{l.brief||l.explanation}</p>
            <span className="ins-card-foot">
              <span title={l.file}><FileCode2 size={15}/>{short(l.file)||'项目原理'}</span>
              {p.marks[l.id]?.learned?<span className="green"><CircleCheck size={15}/>已掌握</span>:<span>开始学习 <ArrowRight size={15}/></span>}
            </span>
          </button>
        </article>)}
      </div>
      {!visible.length&&<Empty icon={BookOpen} title={total?'当前条件下没有知识点':'尚未提取到知识点'}>
        {total?<button className="link" onClick={()=>{setQ('');setCategory('');setFilter('all')}}>查看全部知识点</button>:'可尝试 AI 提取原理'}
      </Empty>}
    </div>
  </>
}


function useSource(file) {
  const {project}=useApp()
  const [data,setData]=useState(null)
  useEffect(()=>{
    if(!file)return
    let live=true
    setData(null)
    api('file',undefined,{project:project.id,file}).then(
      v=>{if(live)setData(v)},e=>{if(live)setData({error:e.message})})
    return ()=>{live=false}
  },[file,project.id,project.updated])
  return data
}

function CodeRows({lines,start,end,focus,file}) {
  return <pre className="ins-code"><code>{lines.slice(start,end).map((line,i)=>
    <span key={start+i} className={cx('ins-code-row',start+i+1===focus&&'ins-focus')}>
      <span>{start+i+1}</span><CodeHighlight text={line||' '} file={file}/>
    </span>)}</code></pre>
}

function LessonDetail({lesson:l}) {
  const {project:p,act,notify,open}=useApp()
  const learned=p.marks[l.id]?.learned
  const data=useSource(l.file)
  const lines=data?.text?.split(/\r?\n/)
  const start=Math.max(0,(l.line||1)-4)
  const quiz=l.quiz||quickChecks[l.id]
  return <Dialog title="原理学习" width={680} drawer footer={<>
    <Star lesson={l}/>
    <Save kind={learned?'':'primary'} icon={learned?CircleCheck:Check} onClick={async()=>{
      await act('mark',{lesson:l.id})
      notify(learned?'已移回待学习':'已标记为掌握')
    }}>{learned?'撤销掌握':'标记为已掌握'}</Save></>}>
    <div className="ins-lesson">
      <div className="ins-label"><LessonIcon lesson={l}/><span>{l.category} · {l.ai?'深度提炼':'从项目提取'}</span></div>
      <h2>{l.title}</h2>
      {l.archived?<Hint>这是从历史版本保留的学习卡。当前源码可能已变化。</Hint>:l.ai&&stale(p)&&<Hint>这条原理来自上次深度解析，当前源码已经更新。</Hint>}
      {l.brief&&<p className="ins-brief">{l.brief}</p>}
      <h3>大白话怎么理解</h3><p>{l.explanation}</p>
      {l.diagram&&<button className="ins-lesson-fig" onClick={()=>open('image',{item:l.diagram})}>
        <img src={l.diagram.src} alt={l.diagram.title}/>
        <span><b>{l.diagram.title}</b><small>{l.diagram.caption}</small></span>
      </button>}
      {l.details&&<><h3>分步拆解</h3><p>{l.details}</p></>}
      {l.math&&<><h3>底层数学原理</h3><MathBlock item={l.math}/></>}
      {l.file&&<>
        <h3>回到真实源码</h3><FileLink file={l.file} line={l.line}/>
        {!data?<Loading/>:lines?<CodeRows lines={lines} start={start} end={start+12} focus={l.line} file={l.file}/>:<p>{data.error||'当前项目中找不到这个文件。'}</p>}
      </>}
      {l.practice&&<div className="ins-exercise"><b><Lightbulb size={17}/>动手试试</b><p>{l.practice}</p></div>}
      {quiz&&<QuickCheck item={quiz}/>}
    </div>
  </Dialog>
}

const quickChecks={
  modules:['某个工具函数改了参数，最先应该检查哪些地方？',['所有页面的配色','调用它的代码'],1,'调用处传入的值需要和函数约定的类型、顺序一致。可以在文件详情中查看谁引用了它。'],
  cache:['商品价格刚更新，页面却显示旧价格。读缓存时应该检查什么？',['价格变动后有没有清空或刷新缓存','缓存里的商品是否按名称排序'],0,'缓存保留了上一次的结果。原始数据变化时，旧结果也需要更新或失效。'],
  state:['购物车商品删掉了一件，总价如何保持同步？',['再保存一个总价，每次手动修改','根据最新的商品列表计算总价'],1,'让总价跟随同一份列表变化，可以减少漏改的机会。'],
  async:['等待服务器返回数据时，当前页面还能响应点击吗？',['可以，等待异步结果时可以处理其他事件','必须等服务器返回才能处理点击'],0,'await 暂停的是这段异步流程。只要没有其他长时间的同步任务占用主线程，页面仍可响应操作。'],
  event:['每次打开页面都注册一次监听，离开时没有解除。可能发生什么？',['自动合并所有旧监听','点击一次却触发多次响应'],1,'当事件源一直存在，每次又创建新监听，多个处理函数就可能同时收到同一条消息。'],
  api:['提交表单后，服务端返回参数错误。先做什么更有用？',['核对请求参数和接口要求','原样重复提交'],0,'相同的错误输入通常会再次失败。先找出缺失的字段或不匹配的类型。'],
  guard:['请求失败后，加载动画一直没停。在哪里关闭更可靠？',['只在成功时关闭','在成功或失败都会执行的清理步骤关闭'],1,'例如可以把关闭动画放在 finally 中，避免失败路径漏掉这一步。'],
  tests:['函数要求数量至少为 1，除了正常值还应检查什么？',['0 和 1 这两个边界值','再选一个更大的正常值'],0,'0 应该失败，1 应该成功，这样容易发现把大于等于写成大于的错误。'],
  function:['三个页面都有完全相同的折扣算法，怎么降低以后漏改的风险？',['在每个页面写相同的注释','提取一个公共函数，由三个页面调用'],1,'把同一规则集中到一个地方，能减少多个版本互相矛盾的机会。']
}

function QuickCheck({item:[question,options,answer,why]}){
  const [choice,setChoice]=useState(null)
  const right=choice===answer
  return <div className="ins-quiz"><h3>随堂自测</h3><p>{question}</p>
    {options.map((option,index)=><button key={option} aria-pressed={choice===index}
      className={choice===index?(right?'ins-right':'ins-wrong'):''} onClick={()=>setChoice(index)}>
      <strong>{index?'B':'A'}</strong>{option}
    </button>)}
    {choice!==null&&<p aria-live="polite"><strong className={right?'green':'red'}>{right?'答对了。':'再想想。'}</strong>{why}</p>}
  </div>
}

function FileSource({text,line,file}) {
  const lines=useMemo(()=>text.split(/\r?\n/),[text])
  const [q,setQ]=useState('')
  const [hit,setHit]=useState(0)
  const [start,setStart]=useState(Math.max(0,(line||1)-5))
  const results=useMemo(()=>{
    const term=lower(q)
    return term?lines.flatMap((s,i)=>s.toLowerCase().includes(term)?[i]:[]):[]
  },[q,lines])
  const focus=results.length?results[hit%results.length]+1:line
  const first=results.length?Math.max(0,focus-5):Math.min(start,Math.max(lines.length-1,0))
  const end=Math.min(first+100,lines.length)
  const box=useRef(null)
  useEffect(()=>{box.current?.querySelector('pre')?.scrollTo(0,0)},[first,focus])
  const searching=!!lower(q)
  const step=dir=>searching?setHit((hit+dir+results.length)%results.length):setStart(Math.max(first+dir*100,0))
  return <div ref={box}>
    <div className="ins-code-nav">
      <Filter placeholder="在文件内查找" value={q} onChange={v=>{setQ(v);setHit(0)}}/>
      <div className="ins-label">
        <small>{searching?(results.length?(hit%results.length+1)+' / '+results.length:'没有匹配'):first+1+'–'+end+' / '+lines.length+' 行'}</small>
        <button className="icon-btn" disabled={searching?results.length<2:!first} aria-label={searching?'上一个匹配':'上一页'} onClick={()=>step(-1)}><ChevronLeft size={15}/></button>
        <button className="icon-btn" disabled={searching?results.length<2:end===lines.length} aria-label={searching?'下一个匹配':'下一页'} onClick={()=>step(1)}><ChevronRight size={15}/></button>
      </div>
    </div>
    <CodeRows lines={lines} start={first} end={end} focus={focus} file={file}/>
  </div>
}

function FileDialog({file,line}){
  const {project:p,history,open}=useApp()
  const data=useSource(file)
  const d=p.analysis.detail.find(f=>f.path===file)
  const incoming=p.analysis.detail.filter(f=>f.links.includes(file))
  const links=allLessons(p).filter(l=>l.file===file)
  const records=history.filter(c=>c.files.some(f=>f.path===file)||c.impacts.some(f=>f.path===file))
  return <Dialog title="文件详情" width={790} drawer>
    <div className="ins-file">
      <div className="ins-label"><FileCode2 size={20}/><h3>{file}</h3></div>
      {d&&<p>{d.role} · {fmt(d.lines)} 行 · 当前项目快照</p>}
      {!data?<Loading/>:data.text===undefined?<Hint>{data.error||'这个文件不在当前快照中，请从对应的修改记录查看代码差异。'}</Hint>:
        <FileSource text={data.text} line={line} file={file}/>}
      {d?.links.length>0&&<><h3>引用的文件</h3><div className="ins-files">{d.links.map(f=><FileLink file={f} key={f}/>)}</div></>}
      {incoming.length>0&&<><h3>被这些文件引用</h3><div className="ins-files">{incoming.map(f=><FileLink file={f.path} key={f.path}/>)}</div></>}
      {d?.external.length>0&&<><h3>外部依赖</h3><div className="ins-tags">{[...new Set(d.external)].map(f=><code key={f}>{f}</code>)}</div></>}
      {links.length>0&&<><h3>关联原理</h3>{links.map(l=>
        <button key={l.id} className="ins-index-item" onClick={()=>open('lesson',{lesson:l})}>
          <BookOpen size={16}/><b>{l.title}</b><ChevronRight size={15}/>
        </button>)}</>}
      {records.length>0&&<><h3>最近涉及的修改</h3>{records.slice(0,8).map(c=>
        <button key={c.id} className="ins-index-item" onClick={()=>open('detail',{cid:c.id})}>
          <GitCommitHorizontal size={16}/><b>{c.title}</b><small>{relative(c.time)}</small><ChevronRight size={15}/>
        </button>)}</>}
    </div>
  </Dialog>
}

// Keep the last endpoint and model in this tab only. API keys never enter browser storage.
let lastService
function AIDialog(){
  const {project:p,envEndpoint,envKey,envModel,close,go,refresh,notify}=useApp()
  const [available,detect]=useState(null)
  const [provider,choose]=useState(localStorage.analysisProvider||'')
  const manual=provider==='api'
  const name=provider==='codex'?'Codex':'Antigravity'
  useEffect(()=>{
    api('providers').then(v=>{
      detect(v)
      choose(k=>k==='api'||v[k]?k:v.codex?'codex':v.agy?'agy':'api')
    }).catch(()=>{detect({});choose('api')})
  },[])
  const [endpoint,setEndpoint]=useState(lastService?.endpoint||envEndpoint||'http://127.0.0.1:11434/v1/chat/completions')
  const [model,setModel]=useState(lastService?.model||envModel||'')
  const [key,setKey]=useState('')
  const [context,setContext]=useState('')
  const [failed,setFailed]=useState('')
  const [pending,setPending]=useState(false)
  const [consent,setConsent]=useState(false)
  const live=useRef(false)
  useEffect(()=>{
    live.current=true
    let active=true
    setContext('')
    setConsent(false)
    api('context',undefined,{project:p.id}).then(v=>{if(active)setContext(v.context)})
      .catch(e=>{if(active)setFailed(e.message)})
    return ()=>{active=false;live.current=false}
  },[p.id,p.updated])
  async function run(){
    setPending(true);setFailed('')
    try{
      const service=manual?{endpoint:endpoint.trim(),model:model.trim()}:{}
      await api('ai',{project:p.id,context,provider,...service,key:manual?key:undefined})
      localStorage.analysisProvider=provider
      if(manual)lastService=service
      if(!live.current){notify('后台 AI 解析完成，可在「项目解析」查看');return}
      await refresh()
      if(!live.current)return
      close();go('analysis');notify('AI 解析完成，提炼的知识点已加入原理学习')
    }catch(e){
      if(live.current)setFailed(e.message)
      else notify(e.message,true)
    }finally{
      if(live.current)setPending(false)
    }
  }
  let destination
  try{destination=new URL(endpoint).host}catch{}
  return <Dialog title="AI 深入解析" width={620} footer={<>
    <button className="btn" onClick={close}>{pending?'转到后台':'取消'}</button>
    <button className="btn primary" disabled={pending||!context||!consent||(manual?(!destination||!model.trim()):!available?.[provider])} onClick={run}>
      {pending?<><LoaderCircle className="spin" size={16}/>正在解析…</>:<><Sparkles size={17}/>发送并解析</>}
    </button></>}>
    <div className="ins-ai">
      <p>选择解析服务，讲解「{p.name}」的运行流程、依赖和设计原理。</p>
      <Tabs value={provider} set={v=>{if(!pending){choose(v);setConsent(false);setFailed('')}}} items={[['codex','Codex'],['agy','Antigravity'],['api','自定义 API']]}/>
      {!available?<p>正在检测本机工具…</p>:!manual?<>
        {available[provider]?<p><strong className="green">已检测到 {name} CLI</strong>　使用本机登录和默认模型，无需填写密钥。独立发起解析，不继承聊天内容。请求会使用该账户额度，服务商可能保留记录。</p>:
        <p className="red">未找到 {name} CLI，请在本机安装并登录 {provider} 后重启工作台。</p>}
      </>:<>
      <label className="field">Chat Completions 完整接口地址
        <input type="url" disabled={pending} value={endpoint} onChange={e=>{setEndpoint(e.target.value);setKey('');setConsent(false)}} placeholder="https://…/v1/chat/completions"/>
      </label>
      <div className="ins-field-pair">
        <label className="field">模型名称<input disabled={pending} value={model} onChange={e=>setModel(e.target.value)} placeholder="填写已部署的模型名"/></label>
        <label className="field">API 密钥<input type="password" disabled={pending} autoComplete="off" value={key} onChange={e=>setKey(e.target.value)} placeholder={envKey&&envEndpoint===endpoint.trim()?'使用环境变量中的密钥':'按需填写，仅用于本次请求'}/></label>
      </div>
      </>}
      <details className="ins-preview"><summary><ListTree size={17}/>预览发送内容 {context&&<small>{fmt(context.length)} 字符</small>}<ChevronDown size={16}/></summary>
        {context?<pre>{context}</pre>:<p>{failed||'正在读取项目…'}</p>}
      </details>
      <Hint>会发送项目名、文件路径、依赖、符号和最多 14 个文件的代码片段。自动遮盖可能遗漏敏感内容，请先核对预览。解析结果会保存在本机，重新解析会更新上次报告。</Hint>
      <label className="ins-consent"><input type="checkbox" disabled={pending} checked={consent} onChange={e=>setConsent(e.target.checked)}/>
        <span>同意将以上项目资料发送至 <b>{manual?(destination||'指定的模型服务'):name}</b></span>
      </label>
      {failed&&<p role="alert" className="red">{failed}</p>}
    </div>
  </Dialog>
}

function ImageLightbox({item}) {
  return <Dialog title={item.title||'图解预览'} width={1140}>
    <div className="ins-lightbox">
      <img src={item.src} alt={item.title}/>
      {item.caption&&<p>{item.caption}</p>}
      {!!item.legend?.length&&<div className="ins-legend-list">
        {item.legend.map(([k,v],i)=><div key={i}><b>{k}</b><span>{v}</span></div>)}
      </div>}
    </div>
  </Dialog>
}

export function InsightDialogs(){
  const {modal,project}=useApp()
  if(modal?.type==='ai')return <AIDialog key={project.id}/>
  if(modal?.type==='file')return <FileDialog key={modal.file+':'+modal.line} file={modal.file} line={modal.line}/>
  if(modal?.type==='lesson'&&modal.lesson)return <LessonDetail key={modal.lesson.id} lesson={modal.lesson}/>
  if(modal?.type==='image'&&modal.item)return <ImageLightbox key={modal.item.src} item={modal.item}/>
  return null
}
