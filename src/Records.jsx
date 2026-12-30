import React, { useEffect, useMemo, useState } from 'react'
import {
  Bell, BellRing, CalendarDays, CheckCheck, ChevronDown, ChevronLeft, ChevronRight,
  Clock3, Download, FileCode2, GitBranch, GitCommitHorizontal, Link2, ListFilter,
  Network, Pencil, Search, Tags, X,
} from 'lucide-react'
import {
  CodeHighlight, Dialog, Empty, FileLink, Hint, Loading, Panel, Save, Select, Tabs, Tag, Title,
  api, cx, date, fmt, related, relative, short, useApp,
} from './common'
import { HistoryTable } from './Dashboard'
import { RatingDetail } from './Scores'
import './records.css'

const tags=['新增','优化','修改','重构','修复','删除']
const matches=(r,q)=>!q || [r.title,r.notes,r.branch,r.id,...r.files.map(f=>f.path),...r.impacts.map(i=>i.path)]
  .some(v=>v?.toLowerCase().includes(q))
const sum=(record,key)=>record.files.reduce((n,f)=>n+f[key],0)
const size=12

function RecordSearch({value,onChange,placeholder}){
  return <label className="rec-search">
    <Search size={16}/>
    <input value={value} aria-label={placeholder} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/>
    {value&&<button aria-label="清空搜索" onClick={()=>onChange('')}><X size={16}/></button>}
  </label>
}

function Pager({total,page,setPage}){
  const pages=Math.ceil(total/size)
  return <footer className="rec-pagination">
    <span>共 {fmt(total)} 条</span>
    <div className="flex">
      <button className="icon-btn" aria-label="上一页" disabled={page<=1} onClick={()=>setPage(page-1)}><ChevronLeft size={16}/></button>
      <span>{page} / {pages}</span>
      <button className="icon-btn" aria-label="下一页" disabled={page>=pages} onClick={()=>setPage(page+1)}><ChevronRight size={16}/></button>
    </div>
  </footer>
}

function exportLog(project,rows){
  const lines=[project.name+' · 修改日志','导出于 '+date(Date.now())+'，共 '+rows.length+' 条','']
  for(const r of rows){
    lines.push(date(r.time)+'  ['+r.tag+'] '+r.title)
    if(r.notes)lines.push(r.notes)
    lines.push('综合评分 '+fmt(r.rating.score)+' / 100    '+r.rating.items.map(i=>i.name+' '+fmt(i.value)+(i.pending?'（待评分）':'')).join(' · '))
    lines.push('改动文件 '+r.files.map(f=>f.path+' (+'+f.plus+' -'+f.minus+')').join('，'))
    if(r.impacts.length)lines.push('潜在影响 '+r.impacts.map(i=>i.path).join('，'))
    lines.push('')
  }
  const anchor=document.createElement('a')
  anchor.href=URL.createObjectURL(new Blob(['\uFEFF',lines.join('\r\n')],{type:'text/plain;charset=utf-8'}))
  anchor.download=project.name.replace(/[\\/:*?"<>|]/g,'_')+'-修改日志.txt'
  anchor.click()
  setTimeout(()=>URL.revokeObjectURL(anchor.href),5000)
}

export function History(){
  const {history,project}=useApp()
  const [page,setPage]=useState(1)
  const [filters,setFilters]=useState({q:'',tag:'',days:'',type:''})
  const {q,tag,days,type}=filters
  const change=key=>value=>{setFilters({...filters,[key]:value});setPage(1)}
  const term=q.trim().toLowerCase()
  const start=days?Date.now()-Number(days)*86400000:0
  const rows=history.filter(r=>r.time>=start&&(!tag||r.tag===tag)&&matches(r,term)
    &&(!type||type==='impact'&&r.impacts.length||type==='linked'&&r.links.length||type==='pending'&&r.rating.items.some(i=>i.pending)))
  const current=Math.min(page,Math.max(1,Math.ceil(rows.length/size)))
  return <>
    <Title title="修改记录" branch={project.branch}>
      <button className="btn" disabled={!rows.length} title="导出当前筛选结果的摘要和评分" onClick={()=>exportLog(project,rows)}><Download size={16}/>导出日志</button>
    </Title>
    <Panel className="rec-history">
      <div className="rec-filter">
        <RecordSearch value={q} onChange={change('q')} placeholder="搜索修改、备注或文件路径"/>
        <Select label="修改类型" value={tag} onChange={change('tag')} icon={Tags} options={[[ '', '全部类型' ],...tags]}/>
        <Select label="记录状态" value={type} onChange={change('type')} icon={ListFilter} options={[[ '', '全部状态' ],['impact','有影响提醒'],['linked','已手动关联'],['pending','待评分']]}/>
        <Select label="修改时间" value={days} onChange={change('days')} icon={CalendarDays} options={[[ '', '全部时间' ],['1','近 24 小时'],['7','近 7 天'],['30','近 30 天'],['90','近 90 天']]}/>
      </div>
      {rows.length?<><HistoryTable rows={rows.slice((current-1)*size,current*size)}/>
        <Pager total={rows.length} page={current} setPage={setPage}/></>:history.length?
        <Empty title="没有符合筛选条件的修改"><button className="link" onClick={()=>{setFilters({q:'',tag:'',type:'',days:''});setPage(1)}}>清空筛选</button></Empty>:
        <Empty icon={GitCommitHorizontal} title="还没有修改记录">{project.mode==='zip'?'上传同一项目的新版本 ZIP 即可对比修改。':project.paused?'请在设置中恢复监听，或手动扫描项目。':'已保存初始版本，监听到代码变化后会显示在这里。'}</Empty>}
    </Panel>
  </>
}

export function Alerts(){
  const {history,open,act,notify}=useApp()
  const [tab,setTab]=useState('all')
  const [page,setPage]=useState(1)
  const alerts=history.filter(c=>c.impacts.length)
  const unread=alerts.filter(c=>!c.read)
  const rows=tab==='all'?alerts:unread
  const current=Math.min(page,Math.max(1,Math.ceil(rows.length/size)))
  return <>
    <Title title="消息中心">
      <Save icon={CheckCheck} kind="" disabled={!unread.length} onClick={async()=>{await act('read',{});notify('全部提醒已读')}}>全部标为已读</Save>
    </Title>
    <Panel className="rec-alerts">
      <div className="rec-filter"><Tabs items={[[ 'all','全部提醒 '+alerts.length ],['unread','未读 '+unread.length ]]} value={tab} set={v=>{setTab(v);setPage(1)}}/></div>
      {!rows.length?<Empty icon={Bell} title={tab==='all'?'还没有影响提醒':'没有未读提醒'}>当改动的文件被其他模块引用时，这里会列出需检查的文件。</Empty>:
        rows.slice((current-1)*size,current*size).map(r=>{
          const Icon=r.read?Bell:BellRing
          return <button className={cx('rec-alert',!r.read&&'is-unread')} key={r.id} onClick={()=>open('detail',{cid:r.id,tab:'impact'})}>
            <span className="rec-bell"><Icon size={19}/></span>
            <span className="rec-alert-text">
              <strong>{r.title}</strong>
              <span>可能影响 {r.impacts.length} 个文件，包括 {r.impacts.slice(0,3).map(i=>short(i.path)).join('、')}{r.impacts.length>3?' 等':''}</span>
            </span>
            <time title={date(r.time)}>{relative(r.time)}</time><ChevronRight size={17}/>
          </button>
        })}
      {rows.length>size&&<Pager total={rows.length} page={current} setPage={setPage}/>}
    </Panel>
  </>
}

function DiffLines({file}){
  const [limit,setLimit]=useState(350)
  const rows=useMemo(()=>{
    const result=[]
    for(const h of file.hunks){
      let old=h.oldStart,next=h.newStart
      result.push({kind:'range',text:'@@ -'+old+(h.oldLines==null?'':','+h.oldLines)+' +'+next+(h.newLines==null?'':','+h.newLines)+' @@'})
      for(const line of h.lines){
        if(line.startsWith('\\')) result.push({kind:'note',text:'\\ 文件末尾没有换行符'})
        else result.push({kind:line[0]==='+'?'plus':line[0]==='-'?'minus':'context',
          old:line[0]==='+'?'':old++,next:line[0]==='-'?'':next++,text:line})
        if(result.length>limit)return result
      }
    }
    return result
  },[file,limit])
  if(!rows.length)return <div className="rec-blank">此文件没有可显示的行差异</div>
  return <>
    <div className="rec-code" tabIndex={0} aria-label={file.path+' 的代码差异'}>
      <div>{rows.slice(0,limit).map((row,index)=><div key={index} className={'rec-line rec-'+row.kind}>
        <span>{row.old}</span><span>{row.next}</span><code>{row.kind==='range'||row.kind==='note'?row.text:<><span className="rec-sign">{row.text[0]}</span><CodeHighlight text={row.text.slice(1)} file={file.path}/></>}</code>
      </div>)}</div>
    </div>
    {rows.length>limit&&<button className="rec-more" onClick={()=>setLimit(limit+350)}>继续查看后面的代码<ChevronDown size={15}/></button>}
  </>
}

function Diff({record}){
  const {project}=useApp()
  const [query,setQuery]=useState('')
  const [patches,setPatches]=useState(null)
  const [error,setError]=useState('')
  const [retry,setRetry]=useState(0)
  const [expanded,setExpanded]=useState(record.files[0]?.path)
  const {id:projectId}=project
  useEffect(()=>{
    let stopped=false
    api('diff',undefined,{project:projectId,cid:record.id})
      .then(rows=>{if(!stopped)setPatches(rows)})
      .catch(e=>{if(!stopped)setError(e.message)})
    return ()=>{stopped=true}
  },[projectId,record.id,retry])
  if(error)return <Empty title={error}><button className="link" onClick={()=>{setError('');setRetry(retry+1)}}>重新读取</button></Empty>
  if(!patches)return <Loading/>
  const files=patches.filter(p=>p.path.toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="rec-column">
    {patches.length>5&&<RecordSearch value={query} onChange={setQuery} placeholder="筛选改动文件"/>}
    {!files.length&&<Empty title="没有匹配的文件"/>}
    {files.map(file=>{
      const active=expanded===file.path
      const Icon=active?ChevronDown:ChevronRight
      return <section className="rec-patch" key={file.path}>
        <button className="rec-patch-title" aria-expanded={active} onClick={()=>setExpanded(active?'':file.path)}>
          <Icon size={15}/><FileCode2 size={16}/><span>{file.path}</span>
          <span className="muted">{file.kind}</span>
          <span className="green">+{fmt(file.plus)}</span><span className="red">−{fmt(file.minus)}</span>
        </button>
        {active&&<DiffLines file={file}/>}
      </section>
    })}
  </div>
}

function Impact({record}){
  const {project}=useApp()
  const currentFiles=new Map(project.analysis.detail.map(d=>[d.path,d]))
  const direct=record.impacts.filter(i=>i.depth===1)
  const indirect=record.impacts.filter(i=>i.depth>1)
  const deleted=record.files.some(f=>f.kind==='删除')
  if(!record.impacts.length)return <Empty icon={Network} title="没有发现其他文件依赖这次改动">动态加载和配置文件中的关系可能无法识别。</Empty>
  return <div className="rec-column">
    <Hint>{deleted?'本次删除了文件，请优先排查仍引用已删除文件的模块。':'先检查直接引用方的参数和返回值，再验证间接引用方的主要功能。'}以下根据修改前后的引用关系推断，实际影响需通过运行或测试确认。</Hint>
    {[[direct,'直接影响'],[indirect,'间接影响']].map(([group,title])=>group.length>0&&
      <section key={title}>
        <h3 className="rec-label">{title} <span>{group.length}</span></h3>
        <div className="rec-box">
          {group.map(i=>{
            const item=currentFiles.get(i.path)
            return <div key={i.path} className="rec-impact">
              <Network size={17}/>
              <div>
                {item?<FileLink file={i.path}/>:<strong>{i.path}（当前版本已移除）</strong>}
                <p>引用了 {i.via}{i.depth>1?' · 第 '+i.depth+' 层':''}</p>
                {item&&<p>{item.role}{item.symbols.length?' · '+item.symbols.slice(0,4).join('、'):''}</p>}
              </div>
            </div>
          })}
        </div>
      </section>)}
  </div>
}

function LinkList({record,records}){
  const {open}=useApp()
  const changed=new Set(record.files.map(f=>f.path))
  const affected=new Set(record.impacts.map(i=>i.path))
  return <div className="rec-column">
    <div className="rec-between"><span className="muted">自动匹配同一文件或有引用关系的改动</span>
      <button className="link" onClick={()=>open('edit',{cid:record.id})}><Link2 size={15}/>管理关联</button>
    </div>
    {!records.length&&<Empty icon={Link2} title="暂无关联记录">可以手动关联其他修改，保存后双方都能看到。</Empty>}
    {[true,false].map(manual=>{
      const list=records.filter(c=>record.links.includes(c.id)===manual)
      if(!list.length)return null
      return <section key={String(manual)}>
        <h3 className="rec-label">{manual?'手动关联':'自动关联'} <span>{list.length}</span></h3>
        <div className="rec-box">
          {list.map(c=>{
            const same=c.files.find(f=>changed.has(f.path))
            const dep=c.files.find(f=>affected.has(f.path))||c.impacts.find(i=>changed.has(i.path))
            return <button key={c.id} className="rec-related" onClick={()=>open('detail',{cid:c.id})}>
              <Tag tag={c.tag}/>
              <span><b>{c.title}</b><small>{date(c.time)} · {manual?'双向关联':same?'共同修改 '+same.path:'依赖关联 '+dep?.path}</small></span>
              <ChevronRight size={16}/>
            </button>
          })}
        </div>
      </section>
    })}
  </div>
}

function RecordDetail({record}){
  const {history,open,modal,act,notify,setTab:rememberTab}=useApp()
  const [tab,setTab]=useState(modal.tab||'diff')
  const selectTab=value=>{setTab(value);rememberTab?.(value)}
  const records=useMemo(()=>related(record,history),[record,history])
  useEffect(()=>{
    if(tab==='impact'&&!record.read)act('read',{cid:record.id}).catch(e=>notify(e.message,true))
  },[tab,record.read,record.id])
  return <Dialog title="修改详情" width={710} drawer>
    <div className="rec-detail">
      <div className="rec-between">
        <div className="rec-title"><Tag tag={record.tag}/><h2>{record.title}</h2></div>
        <button className="link" onClick={()=>open('edit',{cid:record.id})}><Pencil size={15}/>编辑记录</button>
      </div>
      <div className="rec-summary">
        <span><Clock3 size={14}/>{date(record.time)}</span>
        {record.branch&&<span><GitBranch size={14}/>{record.branch}</span>}
        <span><FileCode2 size={14}/>{record.files.length} 个文件</span>
        <span className="green">+{fmt(sum(record,'plus'))}</span><span className="red">−{fmt(sum(record,'minus'))}</span>
      </div>
      {record.notes&&<p className="rec-notes">{record.notes}</p>}
      <Tabs value={tab} set={selectTab} items={[['diff','代码差异'],['impact','影响分析 '+record.impacts.length],['links','关联记录 '+records.length],['score','效果评分']]}/>
      {tab==='diff'?<Diff record={record}/>:tab==='impact'?<Impact record={record}/>:tab==='links'?<LinkList record={record} records={records}/>:<RatingDetail record={record}/>}
    </div>
  </Dialog>
}

function Edit({record}){
  const {history,act,close,notify}=useApp()
  const [title,setTitle]=useState(record.title)
  const [tag,setTag]=useState(record.tag)
  const [notes,setNotes]=useState(record.notes)
  const [links,setLinks]=useState(record.links)
  const [query,setQuery]=useState('')
  const term=query.trim().toLowerCase()
  const options=history.filter(c=>c.id!==record.id&&matches(c,term))
  const submit=async()=>{
    await act('update',{cid:record.id,title,tag,notes,links})
    close()
    notify('已保存修改记录')
  }
  return <Dialog title="编辑记录" width={580} footer={<>
    <button className="btn" onClick={close}>取消</button>
    <Save disabled={!title.trim()} onClick={submit}>保存记录</Save>
  </>}>
    <div className="rec-edit">
      <div className="rec-fields">
        <label className="field">修改标题<input value={title} maxLength={120} onChange={e=>setTitle(e.target.value)}/></label>
        <div className="field">类型<Select label="修改类型" value={tag} onChange={setTag} options={tags}/></div>
      </div>
      <label className="field">备注<textarea maxLength={4000} value={notes} onChange={e=>setNotes(e.target.value)} rows={3} placeholder="记录修改原因、验证结果或后续待办…"/></label>
      <section>
        <h3 className="rec-label">手动关联 <span>已选 {links.length} 条</span></h3>
        <p className="muted">保存后两条记录可以互相跳转，自动匹配的记录会保留。</p>
        {history.length>1&&<RecordSearch value={query} onChange={setQuery} placeholder="查找修改或文件名"/>}
        <div className="rec-options rec-box">
          {!options.length&&<div className="rec-blank">{history.length>1?'没有匹配的记录':'暂无其他可关联的记录'}</div>}
          {options.map(c=><label key={c.id}>
            <input type="checkbox" checked={links.includes(c.id)} onChange={e=>setLinks(e.target.checked?[...links,c.id]:links.filter(id=>id!==c.id))}/>
            <span>{c.title}</span><small title={date(c.time)}>{relative(c.time)}</small>
          </label>)}
        </div>
      </section>
    </div>
  </Dialog>
}

export function RecordDialogs(){
  const {modal,history}=useApp()
  if(!['detail','edit'].includes(modal?.type))return null
  const record=history.find(c=>c.id===modal.cid)
  if(!record)return <Dialog title="修改记录"><Empty title="找不到这条记录"/></Dialog>
  return modal.type==='edit'?<Edit key={record.id} record={record}/>:<RecordDetail key={record.id} record={record}/>
}
