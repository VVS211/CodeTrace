import React, {useState} from 'react'
import {
  ArrowLeftRight, ArrowRight, ArrowUpRight, ArrowDownRight, ChevronDown, CircleAlert,
  PencilLine, Plus, RotateCcw, ShieldAlert, SlidersHorizontal, Target, Trash2
} from 'lucide-react'
import {
  useApp, cx, date, fmt, scoreDelta, Delta, Dialog, Empty, Hint, Panel, Save,
  Select, Tag, Title
} from './common'
import './scores.css'

const methods = {
  manual: ['手动评分', '根据实际体验或测试结果填写。新记录先使用上次的分数，首次使用初始分。'],
  clarity: ['代码可读性', '超过 100 字符的长行、深层缩进和超过 250 行的大文件会扣分。'],
  simplicity: ['逻辑简洁度', '根据代码长度和分支数量估算。条件判断和循环越密集，分数越低。'],
  coupling: ['模块独立性', '每个源文件从 100 分起算，每直接引用一个本地文件扣 4 分。'],
  hygiene: ['代码整洁度', '每个待办标记扣 6 分。每个识别到的脚本语法错误扣 15 分。'],
  tests: ['测试文件占比', '用测试文件数除以源文件数，达到 25% 即满分。此项不衡量测试覆盖率。']
}
const choices = Object.entries(methods).map(([k,[name]])=>[k,k==='manual'?name:'自动 · '+name])
const totalWeight = items => items.reduce((sum,i)=>sum+Number(i.weight),0)
const percent = (i,items) => fmt(100*i.weight/totalWeight(items))+'%'
const hasPending = rating => !!rating?.items.some(i=>i.pending)
const matchItem = (a,b) => a.id===b.id && a.kind===b.kind
const previousOf = (record,history,project) => history[history.findIndex(r=>r.id===record.id)+1] || baseline(project)
const baseline = project => ({id:'base',title:'项目初始状态',rating:project.base})
const describe = (record,history) => record.id==='base'?'项目初始状态':
  '#'+(history.length-history.findIndex(r=>r.id===record.id))+'  '+record.title
const valid = (n,min=0) => n!=='' && Number.isFinite(Number(n)) && Number(n)>=min && Number(n)<=100
const round = n => Math.round(Number(n)*10)/10
const colorOf = n => n>0?'green':n<0?'red':'muted'

function Movement({diff}){
  const Icon = diff>0?ArrowUpRight:diff<0?ArrowDownRight:null
  return <span className={cx('sc-movement',colorOf(diff))}>
    {Icon&&<Icon size={16} strokeWidth={2.25}/>}
    {diff===null?'新增':diff===0?'持平':fmt(Math.abs(diff))}
  </span>
}

function Comparison({record,base,compact=false}){
  const {open,project}=useApp()
  const current=record.rating
  const prior=base?.rating
  const rows=current.items.map(i=>{
    const before=prior?.items.find(o=>matchItem(i,o))
    return {...i,before,diff:scoreDelta(i.value,before?.value)}
  })
  const removed=prior?.items.filter(i=>!current.items.some(o=>matchItem(i,o)))||[]
  const changed=!!prior&&(removed.length>0||rows.some(i=>!i.before||i.weight!==i.before.weight))
  const pending=(record.id!=='base'&&hasPending(current))||(base?.id!=='base'&&hasPending(prior))
  const diff=scoreDelta(current.score,prior?.score)
  const gains=rows.filter(i=>i.diff>0)
  const losses=rows.filter(i=>i.diff<0)
  const biggestLoss=losses.slice().sort((a,b)=>a.diff-b.diff)[0]
  const biggestGain=gains.slice().sort((a,b)=>b.diff-a.diff)[0]
  return <div className={cx('sc-comparison',compact&&'sc-small')}>
    <div className="sc-summary">
      <div className="sc-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--border)" strokeWidth="8"/>
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round" pathLength="100" strokeDasharray={current.score+' 100'} transform="rotate(-90 60 60)"/>
        </svg>
        <div><b>{fmt(current.score)}</b><small>{record.id!=='base'&&hasPending(current)?'暂估总分':'综合评分'}</small></div>
      </div>
      <div className="sc-verdict">
        {prior?<><strong className={colorOf(diff)}>{diff===0?'综合评分持平':(diff>0?'提升 ':'下降 ')+fmt(Math.abs(diff))+' 分'}</strong>
          <p>对比基准 {fmt(prior.score)} 分</p>
          <div className="sc-counts"><span className="green">{gains.length} 项提升</span><span className="red">{losses.length} 项下降</span><span>{rows.filter(i=>i.diff===0).length} 项持平</span></div></>:
          <><strong>项目初始评分</strong><p>下一次修改后即可查看变化。</p></>}
      </div>
      <div className="sc-comment">
        {changed&&<p>两次评分标准不同，综合分差值仅供参考。</p>}
        {biggestLoss?<p>建议复查「{biggestLoss.name}」，下降 {fmt(-biggestLoss.diff)} 分。</p>:
          biggestGain?<p>「{biggestGain.name}」提升最多，增加 {fmt(biggestGain.diff)} 分。</p>:null}
        {pending&&<p className="sc-highlight">含待评分维度，暂用上次评分或初始分。</p>}
      </div>
      {compact&&record.id!=='base'&&<button className="btn" onClick={()=>open('score',{cid:record.id})}><PencilLine size={15}/>手动评分</button>}
    </div>
    <div className="sc-metrics">
      <div className="sc-grid sc-head"><span>评分维度</span><span>权重</span><span className="sc-head-bars">分布对比</span><span>基准</span><span>本次</span><span>变化</span></div>
      {rows.map(i=><div className="sc-grid sc-row" key={i.id}>
        <span className="sc-name">
          <span>{i.name}{i.direction&&<b className="sc-dir">{i.direction==='up'?'↑ 越大越好':'↓ 越小越好'}</b>}{i.pending&&record.id!=='base'&&<em>待评分</em>}</span>
          {(i.guardrail||i.highTarget)&&<span className="sc-targets">{i.guardrail&&<span className="sc-chip">红线 {i.guardrail}</span>}{i.highTarget&&<span className="sc-chip is-high">高要求 {i.highTarget}</span>}</span>}
          <small>{i.refNote||(record.scored?'手动评分':project.mode==='demo'&&i.kind!=='manual'?'示例数据':i.kind==='manual'?(record.id==='base'?'手动初始分':'手动评分'):i.name===methods[i.kind][0]?'自动评分':methods[i.kind][0])}</small>
        </span>
        <span className="muted">{percent(i,current.items)}</span>
        <span className="sc-bars" aria-hidden="true">
          {prior&&<i><b style={{width:(i.before?.value??0)+'%'}}/></i>}
          <i><b className={i.diff?colorOf(i.diff):'sc-highlight'} style={{width:i.value+'%'}}/></i>
        </span>
        <span className="muted">{i.before?fmt(i.before.value):'—'}</span>
        <b>{fmt(i.value)}</b>
        {prior?<Movement diff={i.diff}/>:<span className="muted">—</span>}
      </div>)}
      {removed.length>0&&<p className="sc-note">仅对比基准包含「{removed.map(i=>i.name).join('」「')}」。</p>}
    </div>
    <details className="sc-rule">
      <summary>评分依据 <ChevronDown size={15}/></summary>
      <p>综合分是各维度按权重计算的平均分，满分 100 分，保留一位小数。自动分来自项目代码的静态分析，无法代替性能实测。</p>
      {project.mode==='demo'&&<p>示例数据用于展示评分变化。接入自己的项目后会按以下规则评分。</p>}
      {record.scored&&<p>本次分数已由用户手动确认或调整。</p>}
      {rows.map(i=><p key={i.id}><b>{i.name} · {percent(i,current.items)}</b>　{methods[i.kind][1]}</p>)}
    </details>
  </div>
}

export function RatingDetail({record}){
  const {history,project}=useApp()
  if(!record?.rating)return null
  return <Comparison compact record={record} base={previousOf(record,history,project)}/>
}

function RecordSelect({label,value,history,base,onChange}){
  const options=[...history,base].map((record,i)=>[record.id,record.id==='base'?record.title:'#'+(history.length-i)+'  '+record.title])
  return <div className="sc-picker">
    <div>{label}<small>{value.time?date(value.time):'初始状态'}</small></div>
    <Select label={label} options={options} value={value.id} onChange={onChange}/>
  </div>
}

export function Scores(){
  const {project,history,open}=useApp()
  const [choice,setChoice]=useState({})
  const [pendingOnly,setPendingOnly]=useState(false)
  const [count,setCount]=useState(12)
  const base=baseline(project)
  const find=id=>id===base.id?base:history.find(r=>r.id===id)
  const current=find(choice.current)||history[0]||base
  const prior=find(choice.prior)||(current.id==='base'?history[0]:previousOf(current,history,project))
  const pendingCount=history.filter(r=>hasPending(r.rating)).length
  const display=pendingOnly?history.filter(r=>hasPending(r.rating)):history
  function change(key,id){
    const other=key==='current'?'prior':'current'
    const ids={current:current.id,prior:prior?.id}
    if(ids[other]===id)ids[other]=ids[key]
    ids[key]=id
    setChoice(ids)
  }
  function evaluate(record){
    setChoice({current:record.id})
    document.querySelector('.sc-page')?.scrollIntoView({block:'start',behavior:'smooth'})
  }
  return <div className="sc-page">
    <Title title="效果评估">
      <button className="btn" onClick={()=>open('criteria')}><SlidersHorizontal size={16}/>评分标准</button>
      <button className="btn primary" disabled={current.id==='base'} onClick={()=>open('score',{cid:current.id})}><PencilLine size={16}/>手动评分</button>
    </Title>
    {project.rubricNotes&&(project.rubricNotes.safetyGate||project.rubricNotes.acceptance||project.rubricNotes.liveFire)&&<div className="sc-guardrails">
      {project.rubricNotes.safetyGate&&<div className="sc-gate is-danger"><ShieldAlert size={18}/><div><b>{project.rubricNotes.safetyGateTitle||'一票否决安全红线'}</b><p>{project.rubricNotes.safetyGate}</p></div></div>}
      {(project.rubricNotes.acceptance||project.rubricNotes.liveFire)&&<div className="sc-gate is-accent"><Target size={18}/><div><b>{project.rubricNotes.acceptanceTitle||'最终验收标准'}</b><p>{project.rubricNotes.acceptance||project.rubricNotes.liveFire}</p></div></div>}
    </div>}
    <Panel className="sc-compare-panel" title={prior?'改动对比':'初始评估'} extra={prior&&<button className="link" onClick={()=>setChoice({})}><RotateCcw size={14}/>对比最近两次</button>}>
      {prior&&<div className="sc-pickers">
        <RecordSelect label="对比基准" value={prior} onChange={id=>change('prior',id)} history={history} base={base}/>
        <button className="icon-btn sc-swap" aria-label="交换对比顺序" title="交换对比顺序" onClick={()=>setChoice({current:prior.id,prior:current.id})}><ArrowLeftRight size={17}/></button>
        <RecordSelect label="评估对象" value={current} onChange={id=>change('current',id)} history={history} base={base}/>
      </div>}
      <Comparison record={current} base={prior}/>
    </Panel>
    <Panel className="sc-history" title="评估记录" extra={<label className="sc-filter"><input type="checkbox" checked={pendingOnly} onChange={e=>setPendingOnly(e.target.checked)}/>只看待评分（{pendingCount}）</label>}>
      {!display.length?<Empty title={pendingOnly?'所有修改都已评分':'尚无修改记录'}>{pendingOnly?'取消筛选可查看全部记录。':'每次修改都会自动生成一条评估记录。'}</Empty>:
      <div>{display.slice(0,count).map(record=><div key={record.id} className={cx('sc-log',record.id===current.id&&'sc-current')}>
        <button className="sc-log-title" onClick={()=>open('detail',{cid:record.id})}>
          <Tag tag={record.tag}/><span><b>{record.title}</b><small>{date(record.time)} · {hasPending(record.rating)?'待评分':record.scored?'手动评分':project.mode==='demo'?'示例评分':'自动评分'}</small></span>
        </button>
        <div className="sc-log-value"><b>{fmt(record.rating.score)}</b><Delta value={scoreDelta(record.rating.score,previousOf(record,history,project).rating.score)}/></div>
        <button className="link" onClick={()=>open('score',{cid:record.id})}>{hasPending(record.rating)?'补充评分':'调整评分'}</button>
        <button className="link" onClick={()=>evaluate(record)}>对比<ArrowRight size={14}/></button>
      </div>)}
      {display.length>count&&<div className="sc-more"><button className="link" onClick={()=>setCount(n=>n+20)}>查看更多<ChevronDown size={15}/></button></div>}
      </div>}
    </Panel>
  </div>
}

function CriteriaEditor(){
  const {project,history,close,act,notify}=useApp()
  const [items,setItems]=useState(()=>project.criteria.map(i=>({...i,initial:i.initial??80})))
  const total=totalWeight(items)
  const names=items.map(i=>i.name.trim())
  const issue=!names.every(Boolean)?'每个维度都需要名称。':new Set(names).size!==names.length?'维度名称不能重复。':
    items.some(i=>!valid(i.weight,0.1))?'各项权重可填写 0.1 到 100 之间的数字。':
    items.some(i=>i.kind==='manual'&&!valid(i.initial))?'初始分可填写 0 到 100 之间的数字。':''
  function update(id,key,value){
    setItems(list=>list.map(i=>i.id===id?{...i,[key]:value}:i))
  }
  function add(){
    setItems([...items,{id:crypto.randomUUID(),name:'',kind:'manual',weight:20,initial:80}])
  }
  async function save(){
    const criteria=items.map(i=>{
      const old=project.criteria.find(x=>x.id===i.id)
      return {...i,name:i.name.trim(),weight:round(i.weight),initial:round(i.initial),id:old&&old.kind!==i.kind?crypto.randomUUID():i.id}
    })
    await act('criteria',{criteria})
    close()
    notify('评分标准已保存')
  }
  return <Dialog title="自定义评分标准" width={735} footer={<><button className="btn" onClick={close}>取消</button><Save onClick={save} disabled={!!issue}>保存标准</Save></>}>
    <div className="sc-form">
      <Hint>设置 1 至 10 个维度。权重按比例分配，总和无需等于 100。保存后将更新{history.length?'最近一条记录和后续修改的评分，较早的记录保留原有标准':'项目初始评分和后续修改的评分'}。</Hint>
      <div className="sc-fields">{items.map((item,idx)=><div className="sc-field-row" key={item.id}>
        <label>维度名称<input aria-label={'维度名称 '+(idx+1)} placeholder="如 页面流畅度" value={item.name} maxLength={24} onChange={e=>update(item.id,'name',e.target.value)}/></label>
        <div>评分方式<Select label={'评分方式 '+(idx+1)} value={item.kind} options={choices} onChange={v=>update(item.id,'kind',v)}/></div>
        <label>权重<input aria-label={'权重 '+(idx+1)} type="number" min="0.1" max="100" step="0.1" value={item.weight} onChange={e=>update(item.id,'weight',e.target.value)}/></label>
        {item.kind==='manual'?<label>初始分<input aria-label={'初始分 '+(idx+1)} type="number" min="0" max="100" step="0.1" value={item.initial} onChange={e=>update(item.id,'initial',e.target.value)}/></label>:<span className="sc-pct">{total>0&&valid(item.weight,0.1)?percent(item,items):'—'}</span>}
        <button className="icon-btn" aria-label={'删除维度 '+(idx+1)} disabled={items.length===1} onClick={()=>setItems(items.filter(i=>i.id!==item.id))}><Trash2 size={16}/></button>
        <small>{methods[item.kind][1]}</small>
      </div>)}</div>
      <div className="sc-between"><button className="link" disabled={items.length>=10} onClick={add}><Plus size={16}/>添加维度</button><span>{items.length} / 10</span></div>
      {issue&&<div className="red sc-warn"><CircleAlert size={15}/>{issue}</div>}
    </div>
  </Dialog>
}

function ScoreEditor({record}){
  const {project,history,close,act,notify}=useApp()
  const items=record.rating.items
  const [vals,setVals]=useState(()=>Object.fromEntries(items.map(i=>[i.id,i.value])))
  const prior=previousOf(record,history,project).rating
  const ok=items.every(i=>valid(vals[i.id]))
  const score=ok?round(items.reduce((sum,i)=>sum+round(vals[i.id])*i.weight,0)/totalWeight(items)):null
  const update=(item,v)=>setVals(prev=>({...prev,[item.id]:v}))
  async function save(){
    const values=Object.fromEntries(items.map(item=>[item.id,round(vals[item.id])]))
    await act('score',{cid:record.id,values})
    close()
    notify('已更新本次评分')
  }
  return <Dialog title="手动评分" width={550} footer={<><button className="btn" onClick={close}>取消</button><Save onClick={save} disabled={!ok}>保存评分</Save></>}>
    <div className="sc-form">
      <div className="sc-record-label"><b>{describe(record,history)}</b><small>{date(record.time)}</small></div>
      <div className="sc-preview"><span>综合评分</span><b>{ok?fmt(score):'—'}</b>{ok&&<Movement diff={scoreDelta(score,prior.score)}/>}<small>上次 {fmt(prior.score)} 分</small></div>
      {items.map(i=>{
        const before=prior.items.find(t=>matchItem(t,i))
        return <div key={i.id} className="sc-input">
          <div className="sc-between"><b>{i.name} <small>权重 {percent(i,items)}</small></b>
            {before?<span>上次 {fmt(before.value)} 分</span>:<span>新增维度</span>}</div>
          <div className="sc-slider">
            <input type="range" min="0" max="100" step="0.1" aria-label={i.name+'滑块'} value={vals[i.id]||0} onChange={e=>update(i,e.target.value)}/>
            <input type="number" min="0" max="100" step="0.1" aria-label={i.name+'分数'} value={vals[i.id]} onChange={e=>update(i,e.target.value)}/>
          </div>
        </div>
      })}
      {!ok?<div className="sc-warn red"><CircleAlert size={15}/>请将每项分数设为 0 到 100 之间的数字。</div>:<Hint>满分为 100 分。保存会确认本次全部分数，不会修改其他记录。</Hint>}
    </div>
  </Dialog>
}

export function ScoreDialogs(){
  const {modal,history}=useApp()
  if(modal?.type==='criteria')return <CriteriaEditor/>
  if(modal?.type==='score'){
    const record=history.find(r=>r.id===modal.cid)
    if(record)return <ScoreEditor key={record.id} record={record}/>
  }
  return null
}
