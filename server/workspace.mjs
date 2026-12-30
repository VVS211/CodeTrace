import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { gzipSync,gunzipSync } from 'node:zlib'
import { randomUUID } from 'node:crypto'
import { watch } from 'chokidar'
import { unzipSync } from 'fflate'
import { parseFile,analyze,defaultCriteria,impacted,patchFor,rate,ignored,allowed } from './analysis.mjs'

const pack=v=>gzipSync(JSON.stringify(v),{level:3})
const unpack=v=>JSON.parse(gunzipSync(v).toString())
const id=()=>randomUUID().slice(0,12)
const maxFile=512*1024
const limit='项目过大，请选择子目录（最多 3000 个文件、共 32 MB）'
function guard(files,total){
  if(files.size>=3000||total>32*1024**2) throw Error(limit)
}
function parse(path,text,stamp){
  return {text,stamp,info:parseFile(path,text)}
}
function fromZip(data){
  const files=new Map()
  let total=0, count=0, skipped=0
  let raw
  try {
    raw=unzipSync(data,{filter:f=>{
      const name=f.name.replaceAll('\\','/')
      if(name.split('/').includes('..')||!allowed(name))return false
      if(f.originalSize>maxFile){skipped++;return false}
      total+=f.originalSize
      if(++count>3000||total>32*1024**2)throw Error(limit)
      return true
    }})
  } catch(e){throw Error(e.message===limit?limit:'无法读取 ZIP，请使用未加密的标准 ZIP 文件')}
  const entries=Object.entries(raw).map(([k,v])=>[k.replaceAll('\\','/'),v])
  const prefix=entries[0]?.[0].split('/')[0]+'/'
  const unwrap=entries.every(([p])=>p.startsWith(prefix))
  for(const [p,b] of entries){
    const file=unwrap?p.slice(prefix.length):p
    if(b.includes(0)){skipped++;continue}
    files.set(file,parse(file,Buffer.from(b).toString('utf8')))
  }
  return {files,skipped}
}
function fromDisk(root,old=new Map(),force=false){
  const files=new Map()
  let total=0,skipped=0
  function walk(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      if(ignored(entry.name)||entry.isSymbolicLink())continue
      const absolute=path.join(dir,entry.name)
      if(entry.isDirectory()){walk(absolute);continue}
      const file=path.relative(root,absolute).replaceAll('\\','/')
      if(!entry.isFile()||!allowed(file))continue
      const stat=fs.statSync(absolute)
      if(stat.size>maxFile){skipped++;continue}
      total+=stat.size
      guard(files,total)
      const stamp=stat.mtimeMs+':'+stat.size+':'+stat.ctimeMs
      const cached=old.get(file)
      if(cached&&!force&&stamp===cached.stamp){files.set(file,cached);continue}
      const b=fs.readFileSync(absolute)
      if(b.includes(0)){skipped++;continue}
      const text=b.toString('utf8')
      files.set(file,cached?.text===text?{...cached,stamp}:parse(file,text,stamp))
    }
  }
  walk(root)
  return {files,skipped}
}
function branch(root){
  try{
    const value=fs.readFileSync(path.join(root,'.git','HEAD'),'utf8').trim()
    return value.startsWith('ref: refs/heads/')?value.slice(16):value.slice(0,8)
  }catch{return ''}
}
function validateCriteria(input){
  if(!Array.isArray(input)||!input.length||input.length>10)throw Error('请设置 1 至 10 个评分维度')
  const names=new Set(),ids=new Set()
  return input.map(c=>{
    const name=String(c.name||'').trim()
    const key=String(c.id||id())
    if(!/^[\w-]{1,50}$/.test(key)||ids.has(key)||!name||name.length>24||names.has(name))throw Error('请填写不重复的维度名称（最多 24 字）')
    names.add(name);ids.add(key)
    if(!['clarity','simplicity','coupling','hygiene','tests','manual'].includes(c.kind))throw Error('请选择评分方式')
    if(!(c.weight>0&&c.weight<=100))throw Error('每项权重应大于 0 且不超过 100')
    if(c.kind==='manual' && !(Number(c.initial)>=0&&Number(c.initial)<=100))throw Error('初始分应在 0 到 100 之间')
    const extra={}
    for(const f of ['unit','direction','guardrail','highTarget','refNote']){
      if(typeof c[f]==='string'&&c[f].trim()) extra[f]=c[f].trim().slice(0,120)
    }
    return {id:key,name,kind:c.kind,weight:Number(c.weight),initial:Number(c.initial??80),...extra}
  })
}
const values=r=>Object.fromEntries((r?.items||[]).map(i=>[i.id,i.value]))
function summarize(c) {
  const {patches,...meta}=c
  return {...meta,id:id(),notes:'',links:[],files:patches.map(({hunks,...info})=>info)}
}
export class Workspace {
  constructor(folder) {
    fs.mkdirSync(folder,{recursive:true})
    this.db=new DatabaseSync(path.join(folder,'workspace.sqlite'))
    this.db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, data BLOB); CREATE TABLE IF NOT EXISTS files(project TEXT,path TEXT,data BLOB, PRIMARY KEY(project,path)); CREATE TABLE IF NOT EXISTS history(id TEXT PRIMARY KEY,project TEXT,meta BLOB,diff BLOB); CREATE INDEX IF NOT EXISTS byproject ON history(project)')
    this.projects=new Map()
    this.cache=new Map()
    this.watchers=new Map()
    this.timers=new Map()
    this.version=Date.now()
    for(const row of this.db.prepare('SELECT data FROM projects').all()){
      const p=unpack(row.data)
      this.projects.set(p.id,p)
    }
    for(const p of this.projects.values()){
      if(p.mode==='local'&&!p.paused)this.listen(p)
    }
  }
  transaction(fn) {
    this.db.exec('BEGIN')
    try{fn();this.db.exec('COMMIT')}catch(e){this.db.exec('ROLLBACK');throw e}
  }
  save(p){
    this.db.prepare('INSERT OR REPLACE INTO projects VALUES(?,?)').run(p.id,pack(p))
    this.projects.set(p.id,p)
    this.version++
  }
  create(p,files){
    this.save(p)
    const add=this.db.prepare('INSERT INTO files VALUES(?,?,?)')
    for(const [file,info] of files)add.run(p.id,file,pack(info))
    this.cache.set(p.id,files)
  }
  getFiles(p){
    if(!this.cache.has(p.id)){
      const rows=this.db.prepare('SELECT path,data FROM files WHERE project=?').all(p.id)
      this.cache.set(p.id,new Map(rows.map(r=>[r.path,unpack(r.data)])))
    }
    return this.cache.get(p.id)
  }
  insert(p,c){
    const m=summarize(c)
    this.db.prepare('INSERT INTO history VALUES(?,?,?,?)').run(m.id,p.id,pack(m),pack(c.patches))
    this.version++
    return m
  }
  edit(c){
    this.db.prepare('UPDATE history SET meta=? WHERE id=?').run(pack(c),c.id)
    this.version++
  }
  history(p) {
    return this.db.prepare('SELECT meta FROM history WHERE project=? ORDER BY rowid DESC').all(p.id).map(r=>unpack(r.meta))
  }
  get(id){
    const p=this.projects.get(id)
    if(!p)throw Error('找不到项目，请刷新页面')
    return p
  }
  state(project){
    const p=this.projects.get(project)||[...this.projects.values()].at(-1)||null
    const projects=[...this.projects.values()].map(({id,name,mode,root,paused,error,watchMode})=>({id,name,mode,root,paused,error,watchMode}))
    return {version:this.version,projects,project:p,history:p?this.history(p):[],native:process.platform==='win32',envKey:!!process.env.CODETRACE_AI_KEY}
  }
  add(root,name,zip){
    if(!zip){
      if(!root?.trim()||!path.isAbsolute(root)) throw Error('请填写完整的本地项目目录')
      root=fs.realpathSync(root)
      if(!fs.statSync(root).isDirectory()||root===path.parse(root).root)throw Error('请选择一个具体的项目文件夹')
      const existing=[...this.projects.values()].find(p=>p.root===root)
      if(existing)return existing
    }
    const {files,skipped}=zip?fromZip(zip):fromDisk(root)
    if(!files.size)throw Error('未找到可读取的源文件，请确认项目位置和文件类型')
    const analysis=analyze(files)
    const p={id:id(),name:(name?.trim()||path.basename(root||'导入项目')).slice(0,60),mode:zip?'zip':'local',root:zip?undefined:root,branch:zip?'':branch(root),created:Date.now(),skipped,analysis,criteria:defaultCriteria,marks:{},base:rate(defaultCriteria,analysis.stats)}
    this.transaction(()=>this.create(p,files))
    if(!zip)this.listen(p)
    return p
  }
  stop(p){
    clearTimeout(this.timers.get(p.id))
    this.watchers.get(p.id)?.close()
    this.watchers.delete(p.id)
  }
  listen(p){
    this.stop(p)
    // Windows UNC / WSL paths (\\wsl.localhost\...) can stall or throw under native fs.watch;
    // gracefully degrade to safe on-demand manual scanning without crashing or blocking the server.
    if(/^\\\\/.test(p.root||'')){
      p.watchMode='manual'
      return
    }
    const queue=()=>{
      clearTimeout(this.timers.get(p.id))
      this.timers.set(p.id,setTimeout(()=>{
        try{this.scan(p)}catch(e){p.error=e.message;this.save(p)}
      },650))
    }
    try{
      const watcher=watch(p.root,{ignoreInitial:true,followSymlinks:false,ignorePermissionErrors:true,ignored:(file,stats)=>{
        if(file===p.root)return false
        return ignored(path.basename(file)) || (!!stats?.isFile()&&!allowed(path.relative(p.root,file).replaceAll('\\','/')))
      }})
      this.watchers.set(p.id,watcher)
      watcher.on('all',queue).on('ready',queue).on('error',e=>{p.error=e.message;this.save(p)})
    }catch(e){
      p.watchMode='manual'
      p.error='自动监听降级为手动扫描：'+(e.message||'路径不支持实时监听')
      this.save(p)
    }
  }
  scan(p,zip,force=false) {
    if(p.mode==='demo'||(p.mode==='zip')!==!!zip)throw Error('请选择匹配的项目来源')
    const old=this.getFiles(p)
    const {files,skipped}=zip?fromZip(zip):fromDisk(p.root,old,force)
    if(zip&&!files.size)throw Error('压缩包中未找到可用源文件')
    const changed=[...new Set([...files.keys(),...old.keys()])].filter(key=>files.get(key)?.text!==old.get(key)?.text)
    const newBranch=p.root?branch(p.root):''
    const statusChanged=p.error||p.skipped!==skipped||p.branch!==newBranch
    p.skipped=skipped;p.error='';p.branch=newBranch
    if(!changed.length){
      this.cache.set(p.id,files)
      if(statusChanged)this.save(p)
      return null
    }
    const analysis=analyze(files)
    const impacts=impacted(changed,p.analysis,analysis)
    const patches=changed.map(key=>patchFor(key,old.get(key)?.text,files.get(key)?.text))
    const previous=this.db.prepare('SELECT meta FROM history WHERE project=? ORDER BY rowid DESC LIMIT 1').get(p.id)
    const last=previous?unpack(previous.meta).rating:p.base
    const rating=rate(p.criteria,analysis.stats,values(last))
    const tag=patches.every(f=>f.kind==='新增')?'新增':patches.every(f=>f.kind==='删除')?'删除':'修改'
    const before=old.get(changed[0])?.info.symbols||[]
    const after=files.get(changed[0])?.info.symbols||[]
    const added=after.filter(s=>!before.includes(s)),removed=before.filter(s=>!after.includes(s))
    let detail=''
    if(changed.length===1&&tag==='修改'){
      if(added.length&&!removed.length)detail=' · 新增 '+added.slice(0,2).join('、')
      if(removed.length&&!added.length)detail=' · 移除 '+removed.slice(0,2).join('、')
    }
    const title=(tag+' '+path.posix.basename(changed[0])+(changed.length>1?' 等 '+changed.length+' 个文件':detail)).slice(0,120)
    const time=Date.now()
    let record
    this.transaction(()=>{
      const upsert=this.db.prepare('INSERT OR REPLACE INTO files VALUES(?,?,?)')
      const remove=this.db.prepare('DELETE FROM files WHERE project=? AND path=?')
      for(const key of changed) {
        if(files.has(key))upsert.run(p.id,key,pack(files.get(key)))
        else remove.run(p.id,key)
      }
      record=this.insert(p,{title,tag,time,patches,impacts,read:!impacts.length,rating,branch:newBranch})
      p.analysis=analysis;p.updated=time
      this.save(p)
    })
    this.cache.set(p.id,files)
    return record
  }
  diff(p,cid){
    const row=this.db.prepare('SELECT diff FROM history WHERE project=? AND id=?').get(p.id,cid)
    if(!row)throw Error('找不到修改记录')
    return unpack(row.diff)
  }
  action(p,body){
    const {action,cid}=body
    if(action==='scan')return this.scan(p,null,true)
    if(action==='pause'&&p.mode==='local'){
      p.paused=!p.paused
      if(p.paused)this.stop(p)
      else this.listen(p)
    } else if(action==='remove'&&p.mode!=='demo'){
      this.stop(p)
      this.transaction(()=>{
        this.db.prepare('DELETE FROM files WHERE project=?').run(p.id)
        this.db.prepare('DELETE FROM history WHERE project=?').run(p.id)
        this.db.prepare('DELETE FROM projects WHERE id=?').run(p.id)
      })
      this.cache.delete(p.id);this.projects.delete(p.id);this.version++
      return
    } else if(action==='mark'){
      if(!/^[a-zA-Z0-9_-]+$/.test(body.lesson))throw Error('无效的知识点')
      const card=[...p.analysis.lessons,...(p.ai?.lessons||[]),...Object.values(p.savedLessons||{})].find(l=>l.id===body.lesson)
      if(!card)throw Error('该原理已更新，请刷新项目')
      const mark=p.marks[body.lesson]||{}
      const key=body.star?'star':'learned'
      p.marks[body.lesson]={...mark,[key]:!mark[key]}
      const current=p.marks[body.lesson]
      p.savedLessons??={}
      if(current.star||current.learned)p.savedLessons[card.id]=card
      else delete p.savedLessons[card.id]
    } else if(action==='criteria'){
      p.criteria=validateCriteria(body.criteria)
      const last=this.history(p)[0]
      const r=rate(p.criteria,p.analysis.stats,values(last?.rating||p.base))
      if(last){
        const manual=Object.fromEntries(last.rating.items.filter(i=>!i.pending).map(i=>[i.id,i.value]))
        last.rating=rate(p.criteria,p.analysis.stats,values(last.rating),manual)
        this.edit(last)
      }else p.base=r
    } else if(['read','update','score'].includes(action)){
      const all=this.history(p)
      if(action==='read'){
        for(const c of all) if(!c.read&&(!cid||cid===c.id)){c.read=true;this.edit(c)}
        return
      }
      const c=all.find(c=>c.id===cid)
      if(!c)throw Error('找不到记录')
      if(action==='update'){
        const title=String(body.title||'').trim()
        if(!title)throw Error('请输入修改标题')
        c.title=title.slice(0,120)
        c.notes=String(body.notes||'').slice(0,4000)
        if(['新增','优化','修改','重构','修复','删除'].includes(body.tag))c.tag=body.tag
        const ids=new Set(body.links||[])
        for(const other of all){
          if(other.id===c.id)continue
          if(ids.has(other.id)!==other.links.includes(c.id)){
            other.links=ids.has(other.id)?[...other.links,c.id]:other.links.filter(k=>k!==c.id)
            this.edit(other)
          }
        }
        c.links=all.filter(o=>ids.has(o.id)&&o.id!==c.id).map(o=>o.id)
      }else {
        const manual={}
        for(const item of c.rating.items) {
          const x=body.values[item.id]
          if(typeof x!=='number'||!(x>=0&&x<=100))throw Error('分数必须在 0 和 100 之间')
          manual[item.id]=x
        }
        c.rating=rate(c.rating.items,{}, {},manual)
        c.scored=true
      }
      this.edit(c)
      return
    } else throw Error('不支持的操作')
    this.save(p)
  }
  close(){
    for(const p of this.projects.values())this.stop(p)
    this.db.close()
  }
}
