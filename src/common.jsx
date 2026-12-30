import React, {createContext,useContext,useEffect,useRef,useState,useId} from 'react'
import {X,ChevronDown, ArrowUpRight, ArrowDownRight, Check, FileCode2, FileText, GitBranch, ChevronRight, Info, LoaderCircle, Minus} from 'lucide-react'

export const AppContext=createContext(null)
export const useApp=()=>useContext(AppContext)
export const cx=(...args)=>args.filter(Boolean).join(' ')
export const fmt=n=>Number(n.toFixed(1)).toLocaleString('en-US')
export const date=t=>new Date(t).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
export const day=t=>{const d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate()}
export const short=p=>p?.split('/').pop()
export const scoreDelta=(a,b)=>a==null||b==null?null:Math.round((a-b)*10)/10
export function relative(t){
 const n=(Date.now()-t)/60000
 return n<1?'刚刚':n<60?Math.floor(n)+' 分钟前':n<1440?Math.floor(n/60)+' 小时前':n<10080?Math.floor(n/1440)+' 天前':date(t)
}
export async function api(route,data,params={}){
 const q=new URLSearchParams(params)
 const res=await fetch('/api/'+route+'?'+q,{method:data===undefined?'GET':'POST',headers:{'X-CodeTrace':'1'},body:data instanceof File?data:data!==undefined?JSON.stringify(data):undefined})
 const result=await res.json()
 if(!res.ok)throw Error(result.error||'本地服务异常')
 return result
}
export function useLoad(key,fn){
 const [data,set]=useState(null)
 const {notify}=useApp()
 useEffect(()=>{let stop=false;set(null);fn().then(v=>{if(!stop)set(v)}).catch(e=>notify(e.message,true));return()=>{stop=true}},[key])
 return data
}
export function Empty({icon:Icon=FileText,title='暂无记录',children}){
 return <div className="empty"><Icon size={30}/><b>{title}</b>{children&&<div>{children}</div>}</div>
}
export function Loading(){return <div className="empty"><LoaderCircle className="spin"/>正在读取…</div>}
export function Title({title,children,sub,branch}){
 return <div className="page-title"><div><div className="flex"><h1>{title}</h1>{branch&&<span className="branch"><GitBranch size={14}/>{branch}</span>}</div>{sub&&<p>{sub}</p>}</div><div className="actions">{children}</div></div>
}
export function Panel({title,extra,children,className=''}){
 return <section className={'panel '+className}>{title&&<div className="panel-header"><h2>{title}</h2>{extra}</div>}{children}</section>
}
export function Select({value,onChange,options,className='',icon:Icon,label='选择'}){
 return <label className={'select '+className}>{Icon&&<Icon size={16}/>}<select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=>{const [v,text]=Array.isArray(o)?o:[o,o];return <option key={v} value={v}>{text}</option>})}</select><ChevronDown size={15}/></label>
}
export function Tabs({items,value,set}){
 return <div className="tabs">{items.map(t=>{const [k,label]=Array.isArray(t)?t:[t,t];return <button className={cx(k===value&&'active')} key={k} onClick={()=>set(k)}>{label}</button>})}</div>
}
export function Delta({value,reverse=false,plain=false}){
 if(value==null)return null
 const Icon=value>0?ArrowUpRight:value<0?ArrowDownRight:Minus
 return <span className={cx('delta',value===0?'muted':(reverse?-value:value)>0?'green':'red')}><Icon size={plain?13:15} strokeWidth={2.35}/>{value!==0&&fmt(Math.abs(value))}</span>
}
export function Tag({tag}){return <span className={'tag tag-'+tag}>{tag}</span>}
export function Hint({children}){return <div className="hint"><Info size={16}/><span>{children}</span></div>}
const FOCUSABLE='a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex]:not([tabindex="-1"])'
export function Dialog({title,children,width=500,drawer=false,onClose,footer}){
 const {close}=useApp()
 const dismiss=onClose||close
 const panelRef=useRef(null)
 useEffect(()=>{
  const prev=document.activeElement
  const root=panelRef.current
  if(root){
   const target=root.querySelector('[autofocus]')||root.querySelector(FOCUSABLE)||root
   target.focus?.()
  }
  return ()=>{if(prev&&document.contains(prev))prev.focus?.()}
 },[])
 const onKeyDown=e=>{
  if(e.key!=='Tab'||!panelRef.current)return
  const items=[...panelRef.current.querySelectorAll(FOCUSABLE)].filter(el=>el.offsetParent!==null||el===document.activeElement)
  if(!items.length){e.preventDefault();return}
  const first=items[0],last=items[items.length-1]
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }
 return <div className={cx('overlay',drawer&&'drawer')} onMouseDown={e=>{if(e.target===e.currentTarget)dismiss()}}>
   <section ref={panelRef} tabIndex={-1} onKeyDown={onKeyDown} role="dialog" aria-modal="true" aria-label={typeof title==='string'?title:undefined} className="dialog" style={{'--width':width+'px'}}>
    <div className="dialog-head"><h2>{title}</h2><button className="icon-btn" aria-label="关闭" onClick={dismiss}><X size={20}/></button></div>
    <div className="dialog-body">{children}</div>{footer&&<div className="dialog-footer">{footer}</div>}
   </section>
 </div>
}
const KEYWORDS=new Set(['import','export','from','default','const','let','var','function','async','await','return','if','else','for','while','do','switch','case','break','continue','try','catch','finally','throw','new','class','extends','implements','interface','type','enum','public','private','protected','static','readonly','typeof','instanceof','in','of','void','null','undefined','true','false','this','super','def','elif','except','pass','with','as','lambda','yield','None','True','False','and','or','not','fn','pub','struct','impl','use','mod','match','func','package','go','defer','select','chan'])
export function CodeHighlight({text='',file=''}){
 if(!text)return ' '
 const hashComment=/\.(py|sh|ya?ml|toml|rb|r|dockerfile|makefile)$/i.test(file||'')
 const re=hashComment
  ?/(\/\/.*$|#.*$|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b(?=\s*\()|\b[A-Za-z_$][\w$]*\b)/g
  :/(\/\/.*$|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b(?=\s*\()|\b[A-Za-z_$][\w$]*\b)/g
 const out=[]
 let last=0,m,k=0
 while((m=re.exec(text))!==null){
  if(m.index>last)out.push(text.slice(last,m.index))
  const tok=m[0]
  let cls=''
  if(tok.startsWith('//')||tok.startsWith('/*')||(hashComment&&tok.startsWith('#')))cls='tok-com'
  else if(tok[0]==='"'||tok[0]==="'"||tok[0]==='`')cls='tok-str'
  else if(/^\d/.test(tok))cls='tok-num'
  else if(KEYWORDS.has(tok))cls='tok-kw'
  else if(text[m.index+tok.length]==='(')cls='tok-fn'
  out.push(cls?<span key={k++} className={cls}>{tok}</span>:tok)
  last=m.index+tok.length
 }
 if(last<text.length)out.push(text.slice(last))
 return out
}
export function FileLink({file,line,compact=false}) {
 const {open}=useApp()
 if(!file)return null
 return <button className="file-link" title={file} onClick={()=>open('file',{file,line})}><FileCode2 size={16}/><span>{compact?short(file):file}{line?':'+line:''}</span><ChevronRight size={14}/></button>
}
export function Save({children='保存',onClick,disabled=false,kind='primary',icon:Icon=Check}){
 const [busy,setBusy]=useState(false)
 const {notify}=useApp()
 return <button className={'btn '+kind} disabled={busy||disabled} onClick={async()=>{setBusy(true);try{await onClick()}catch(e){notify(e.message,true)}finally{setBusy(false)}}}>{busy?<LoaderCircle className="spin" size={17}/>:Icon&&<Icon size={17}/>}{busy?'处理中…':children}</button>
}
export function related(c,h){
 const files=new Set([...c.files,...c.impacts].map(f=>f.path))
 return h.filter(o=>o!==c&&(c.links.includes(o.id)||o.files.some(f=>files.has(f.path))||o.impacts.some(f=>c.files.some(t=>t.path===f.path))))
}
export function graphPath(points){
 if(!points.length)return ''
 let d='M'+points[0].join(',')
 for(let i=0;i<points.length-1;i++){
   const p=points[i],q=points[i+1],prev=points[i-1]||p,next=points[i+2]||q
   const slope=(x,y,z)=>(y[1]-x[1])*(z[1]-y[1])<=0?0:Math.sign(z[1]-x[1])*Math.min(Math.abs(z[1]-x[1])/6,Math.abs(y[1]-x[1])/2,Math.abs(z[1]-y[1])/2)
   const dx=(q[0]-p[0])/3
   d+=' C'+[p[0]+dx,p[1]+slope(prev,p,q),q[0]-dx,q[1]-slope(p,q,next),...q].join(',')
 }
 return d
}
export function Spark({nums,color}){
 const uid=useId()
 if(nums.length<2)nums=[0,0]
 const lo=Math.min(...nums),hi=Math.max(...nums)
 const path=graphPath(nums.map((n,i)=>[i*100/(nums.length-1),hi===lo?23:34-(n-lo)*29/(hi-lo)]))
 return <svg className="spark" viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden>
   <defs><linearGradient id={uid} x1="0" x2="0" y1="0" y2="1"><stop stopColor={color} stopOpacity=".27"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs>
   <path fill={'url(#'+uid+')'} d={path+' L100,44 L0,44 Z'}/><path d={path} stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
 </svg>
}
