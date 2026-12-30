import React,{useState,useId} from 'react'
import {GitCommitHorizontal,Files,ChartNoAxesCombined,BellRing,ArrowRight,ChevronRight,Plus,CalendarDays,Maximize2,Network,Route,Globe,FileCode2,GitFork,FileDiff,ScanLine,Upload} from 'lucide-react'
import {useApp,fmt,day,short,scoreDelta,relative,date,Panel,Title,Delta,Select,Empty,Spark,Tag,graphPath,cx} from './common'
const DAY=86400000
function numFiles(changes){return new Set(changes.flatMap(c=>c.files.map(f=>f.path))).size}
function metrics(changes,base=0){
 return [changes.length,numFiles(changes),changes[0]?.rating.score??base,changes.filter(c=>c.impacts.length).length]
}
function Stats({rows,prev,days,latest}){
 const {go,project}=useApp()
 const cur=metrics(rows,latest?.rating.score??project.base.score),past=metrics(prev,project.base.score)
 const clock=Date.now()
 const slices=Array.from({length:14},(_,i)=>rows.filter(c=>c.time>clock-days*DAY*(14-i)/14&&c.time<=clock-days*DAY*(13-i)/14))
 const bins=slices.map((s,i)=>metrics(s,slices.slice(0,i).reverse().find(s=>s.length)?.[0]?.rating.score??project.base.score))
 const cards=[
  ['修改次数',GitCommitHorizontal,'var(--accent-primary)','history'],
  ['变动文件',Files,'var(--status-info)','history'],
  ['综合评分',ChartNoAxesCombined,'var(--status-success)','scores'],
  ['影响提醒',BellRing,'var(--status-danger)','alerts']]
 return <div className="stats">{cards.map(([label,Icon,color,page],i)=>{
  const delta=i===2?(rows.length?scoreDelta(cur[i],rows[1]?.rating.score??past[i]):0):cur[i]-past[i]
  const labelDelta=i===2?'较上次修改':'较前 '+days+' 天'
  return <button key={i} className="panel stat" style={{'--color':color}} onClick={()=>go(page)} title={labelDelta+' '+(delta>0?'+':'')+fmt(delta)}>
    <div className="stat-label"><span><Icon size={18}/></span>{label}</div>
    <div className="stat-line"><strong>{fmt(cur[i])}</strong>{(i===2||prev.length>0)&&delta!==0&&<Delta value={delta} reverse={i===3}/>}</div>
    <Spark color={color} nums={bins.map(t=>t[i])}/>
  </button>
 })}</div>
}

function Trend({rows,days}){
 const {project,open}=useApp()
 const [kind,setKind]=useState('all'),[hover,setHover]=useState(null)
 const fill=useId()
 const val=c=>kind==='all'?c.rating.score:c.rating.items.find(i=>i.id===kind)?.value
 const raw=rows.filter(c=>val(c)!=null).reverse()
 const latest=raw.at(-1)
 const data=raw.length>120?raw.filter((_,i)=>i===raw.length-1||i%Math.ceil(raw.length/120)===0):raw
 const min=Math.min(...data.map(val)),max=Math.max(...data.map(val))
 const step=Math.max(5,Math.ceil((max-min+3)/20)*5)
 const top=Math.min(100,Math.max(step*4,Math.min(Math.ceil((max+2)/10)*10,Math.floor(min)+step*4)))
 const bottom=Math.max(0,top-4*step)
 const dates=[...new Set(data.map(c=>day(c.time)))]
 const groups=dates.map(d=>data.filter(c=>day(c.time)===d))
 const points=groups.flatMap((group,j)=>group.map((c,i)=>{
   // Give each active day its own interval, preserving the order of saves within it.
   const left=j===0?0:j-.5
   const right=j===groups.length-1?j:j+.5
   const margin=j>0?.5:0
   const slots=group.length-1+margin+(j<groups.length-1?.5:0)
   const fraction=slots?(i+margin)/slots:.5
   const x=groups.length===1?fraction*100:100*(left+fraction*(right-left))/(groups.length-1)
   return [x,100*(top-val(c))/(top-bottom)]
 }))
 const line=graphPath(points)
 const active=hover!=null&&points[hover]?hover:points.length-1
 const curr=points[active]
 const nearest=x=>points.reduce((best,p,i)=>Math.abs(p[0]-x)<Math.abs(points[best][0]-x)?i:best,0)
 const visible=Array.from({length:Math.min(dates.length,7)},(_,i)=>{
   const index=Math.round(i*(dates.length-1)/Math.max(1,Math.min(6,dates.length-1)))
   const pos=dates.length===1?50:100*index/(dates.length-1)
   return {text:dates[index],pos,point:nearest(pos)}
 })
 const opts=[['all','综合评分'],...project.criteria.map(c=>[c.id,c.name])]
 const onKeyDown=e=>{
  if(!points.length)return
  if(e.key==='ArrowLeft'){e.preventDefault();setHover(Math.max(0,active-1))}
  else if(e.key==='ArrowRight'){e.preventDefault();setHover(Math.min(points.length-1,active+1))}
  else if(e.key==='Home'){e.preventDefault();setHover(0)}
  else if(e.key==='End'){e.preventDefault();setHover(points.length-1)}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();open('detail',{cid:data[active].id,tab:'score'})}
 }
 return <Panel title="效果趋势" extra={<Select label="评分趋势维度" className="small" value={kind} options={opts} onChange={setKind}/>} className="trend">
 {!latest?<Empty icon={ChartNoAxesCombined} title="暂无评分趋势">记录代码修改后，这里将展示评分变化</Empty>:
 <div className="trend-body">
   <div className="plot" tabIndex={0} role="region" aria-label={'效果趋势图，当前 '+(data[active]?data[active].title+' 评分 '+fmt(val(data[active])):'')+'，可使用左右方向键切换节点'} onKeyDown={onKeyDown} onBlur={()=>setHover(null)} onMouseLeave={()=>setHover(null)} onMouseMove={e=>{
     const r=e.currentTarget.getBoundingClientRect()
     setHover(nearest(100*(e.clientX-r.left)/r.width))
   }} onClick={()=>open('detail',{cid:data[active].id,tab:'score'})}>
    {[0,1,2,3,4].map(i=><div className="gridline" key={i} style={{top:i*25+'%'}}><span>{fmt(top-(top-bottom)*i/4)}</span></div>)}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs><linearGradient id={fill} x1="0" x2="0" y1="0" y2="1"><stop stopColor="var(--accent-primary)" stopOpacity=".24"/><stop offset=".97" stopColor="var(--accent-active)" stopOpacity=".01"/></linearGradient></defs>
      {points.length>1&&<path d={line+' L100,100 L0,100Z'} fill={'url(#'+fill+')'}/>}
      <path d={line} fill="none" stroke="var(--accent-primary)" strokeWidth="2.4" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
    </svg>
    {visible.map(({pos,text},i)=><span key={i} className="date-label" style={{left:pos+'%'}}>{text}</span>)}
    {points.map(([x,y],i)=>visible.some(l=>l.point===i)&&i!==active?<i key={i} style={{left:x+'%',top:y+'%'}}/>:null)}
    {curr&&<><div className="guide" style={{left:curr[0]+'%'}}/><i className="point" style={{left:curr[0]+'%',top:curr[1]+'%'}}/><div className={cx('chart-value',hover!=null&&'tooltip')} style={{left:curr[0]+'%',top:curr[1]+'%',transform:'translate('+(hover!=null?(curr[0]>72?'-98%':curr[0]<25?'-5%':'-50%'):'-50%')+',calc(-100% - 14px))'}}>{hover!=null&&<><span>{date(data[active].time)}</span><b>{data[active].title}</b></>}{fmt(val(data[active]))}</div></>}
   </div>
 </div>}
 </Panel>
}

function NodeIcon({file}){
 if(file.endsWith('.vue'))return <svg viewBox="0 0 32 28" width="25"><path d="M0 0h7l9 15L25 0h7L16 28z" fill="#45d39a"/><path d="M7 0h6l3 5 3-5h6l-9 15z" fill="#76948e"/></svg>
 if(/guard|router/.test(file))return <Route size={22}/>
 if(/request|api/.test(file))return <Globe size={22}/>
 const ext=file.split('.').pop()?.toLowerCase()
 if(['ts','tsx','js','jsx','py','css','go','cpp','hpp','h','yml'].includes(ext))return <b className="code-ext">{ext==='cpp'?'C++':ext.toUpperCase()}</b>
 return <FileCode2 size={21}/>
}
function ImpactGraph({row}){
 const {open}=useApp()
 const uid=useId()
 const counts=new Map()
 for(const n of row.impacts)counts.set(n.via,(counts.get(n.via)||0)+1)
 const center=[...counts.entries()].sort((a,b)=>b[1]-a[1])[0][0]
 const nodes=row.impacts.filter(n=>n.via===center).slice(0,4)
 const coords=nodes.length===1?[[80,46]]:nodes.length===2?[[18,46],[82,46]]:nodes.length===3?[[18,20],[82,20],[50,76]]:[[18,20],[82,20],[18,74],[82,74]]
 const origin=nodes.length===1?27:50
 const colors=['var(--status-success)','var(--status-info)','var(--status-violet)','var(--status-cyan)']
 const show=()=>open('detail',{cid:row.id,tab:'impact'})
 return <div className="impact-graph">
  <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="connectors" aria-hidden="true">
   <defs>{colors.map((c,i)=><marker key={i} id={uid+'-arr-'+i} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1.2L6.8 4L1 6.8" fill="none" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></marker>)}</defs>
   {nodes.map(({path},i)=>{
   const [tx,ty]=coords[i].map((n,j)=>n*(j===0?4:2))
   const ox=4*origin, oy=92
   const x=tx+(ox>tx?26:-26), y=ty+(oy>ty?8:oy<ty?-8:0)
   const mid=(x+ox)/2
   const color=colors[i]
   return <g key={i}><path d={'M'+ox+','+oy+' C'+mid+','+oy+' '+mid+','+y+' '+x+','+y} stroke={color} strokeOpacity=".72" strokeDasharray="4 4" strokeWidth="1.4" vectorEffect="non-scaling-stroke" fill="none" markerEnd={'url(#'+uid+'-arr-'+i+')'}/><circle cx={mid} cy={(y+oy)/2} r="2.6" fill={color}/></g>
  })}</svg>
  <button className="graphnode central" style={{left:origin+'%'}} onClick={show} title={center}><span><FileCode2 size={24}/></span><b>{short(center)}</b></button>
  {nodes.length<row.impacts.length&&<button className="graph-more link" onClick={show}>查看全部 {row.impacts.length} 个影响 <ArrowRight size={13}/></button>}
  {nodes.map(({path},i)=><button className="graphnode" key={i} style={{left:coords[i][0]+'%',top:coords[i][1]+'%','--color':colors[i]}} onClick={()=>open('file',{file:path})} title={path}><span><NodeIcon file={path}/></span><b>{short(path)}</b></button>)}
 </div>
}

export function HistoryTable({rows}){
 const {project,history,open}=useApp()
 if(!rows.length)return <Empty icon={FileDiff} title="暂无修改记录">保存一次代码修改后，将在这里看到差异和评分。</Empty>
 return <div className="table-scroll"><table className="history-table"><thead><tr><th>修改内容</th><th>文件变动</th><th>关联影响</th><th>综合评分</th><th>修改时间</th><th/></tr></thead><tbody>{rows.map(c=>{
  const before=history[history.indexOf(c)+1]?.rating||project.base
  const plus=c.files.reduce((a,f)=>a+f.plus,0),minus=c.files.reduce((a,f)=>a+f.minus,0)
  const openRow=tab=>open('detail',{cid:c.id,tab})
  return <tr key={c.id} onClick={()=>openRow()}><td><button className="record-title"><Tag tag={c.tag}/><span title={c.title}>{c.title}</span></button></td>
   <td><span className="file-count" title={c.files.map(f=>f.path).join('\n')}><Files size={15}/>{c.files.length}</span><span className="green">+{plus}</span> <span className="red">-{minus}</span></td>
   <td><button className={cx('imp-link',!c.impacts.length&&'muted')} onClick={e=>{e.stopPropagation();openRow('impact')}}>{c.impacts.length?<><Network size={15}/>{c.impacts.length} 个文件</>:'未发现'}</button></td>
   <td><button className="score-cell" onClick={e=>{e.stopPropagation();openRow('score')}}>{fmt(c.rating.score)}<Delta value={scoreDelta(c.rating.score,before.score)} plain/></button></td>
   <td title={date(c.time)}>{relative(c.time)}</td><td><ChevronRight size={16}/></td></tr>
 })}</tbody></table></div>
}
export function Dashboard(){
 const {project,history,open,go,scan}=useApp()
 const [days,set]=useState('7')
 const start=Date.now()-Number(days)*DAY
 const rows=history.filter(c=>c.time>=start),prev=history.filter(c=>c.time<start&&c.time>=start-Number(days)*DAY)
 const impact=rows.find(c=>c.impacts.length)
 const demo=project.mode==='demo'
 return <>
  <Title title="项目概览" branch={project.branch}>
    <Select label="时间范围" value={days} options={[['7','近 7 天'],['14','近 14 天'],['30','近 30 天'],['90','近 90 天']]} onChange={set} icon={CalendarDays}/>
    {demo?<button className="btn primary" onClick={()=>open('add')}><Plus size={18} strokeWidth={2.4}/>接入项目</button>:<button className="btn primary" onClick={scan}>{project.mode==='local'?<><ScanLine size={17}/>立即扫描</>:<><Upload size={17}/>导入新版本</>}</button>}
  </Title>
  <Stats rows={rows} prev={prev} days={days} latest={history[0]}/>
  <div className="featured">
    <Trend days={days} rows={rows}/>
    <Panel title="改动影响图" className="relations" extra={impact&&<button className="icon-btn" title="查看最近一次关联影响" onClick={()=>open('detail',{cid:impact.id,tab:'impact'})}><Maximize2 size={17}/></button>}>
      {impact?<ImpactGraph row={impact}/>:<Empty icon={GitFork} title="暂无关联影响">发现依赖这次修改的文件后，将在这里展示</Empty>}
    </Panel>
  </div>
  <Panel title="最近修改" className="recents" extra={<button className="link more" onClick={()=>go('history')}>查看全部<ArrowRight size={15}/></button>}>
    <HistoryTable rows={rows.slice(0,6)}/>
  </Panel>
 </>
}
