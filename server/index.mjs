import { createServer } from 'node:http'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { Workspace } from './workspace.mjs'
import { contextFor,explain } from './ai.mjs'
import { providers } from './cli.mjs'

const base=fileURLToPath(new URL('../',import.meta.url))
const port=Number(process.env.PORT||4317)
const workspace=new Workspace(process.env.CODETRACE_DATA||path.join(base,'.codetrace'))
const hosts=['localhost:'+port,'127.0.0.1:'+port]
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}
const server=createServer(async (req,res)=>{
  const json=(value,status=200)=>{
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
    res.end(JSON.stringify(value??{}))
  }
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'")
  if(!hosts.includes(req.headers.host)||req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return json({error:'仅允许本机同源访问'},403)
  try{
    const url=new URL(req.url,'http://localhost')
    if(!url.pathname.startsWith('/api/')){
      const name=url.pathname==='/'?'index.html':url.pathname.slice(1)
      if(!/^[\w./-]+$/.test(name)||name.includes('..')||!types[path.extname(name)])return json({},404)
      const file=path.join(base,'dist',name)
      if(!fs.existsSync(file))return json({error:'请先运行 npm run build'},404)
      res.writeHead(200,{'Content-Type':types[path.extname(name)],'Cache-Control':'no-cache'})
      return fs.createReadStream(file).pipe(res)
    }
    if(req.headers['x-codetrace']!=='1')return json({error:'仅允许本机工作台访问'},403)
    const q=Object.fromEntries(url.searchParams)
    const route=url.pathname.slice(5)
    if(req.method==='GET'){
      if(route==='version')return json({version:workspace.version})
      if(route==='providers')return json(providers())
      if(route==='state')return json({...workspace.state(q.project),envEndpoint:process.env.CODETRACE_AI_ENDPOINT,envModel:process.env.CODETRACE_AI_MODEL})
      const p=workspace.get(q.project)
      if(route==='diff')return json(workspace.diff(p,q.cid))
      if(route==='file')return json({text:workspace.getFiles(p).get(q.file)?.text})
      if(route==='context')return json({context:contextFor(p,workspace.getFiles(p))})
    }
    if(req.method!=='POST')return json({},404)
    const chunks=[]
    let bytes=0
    for await(const chunk of req){
      bytes+=chunk.length
      if(bytes>(route==='zip'?48*1024*1024:2*1024*1024))throw Error('上传文件过大，ZIP 限制为 48 MB')
      chunks.push(chunk)
    }
    const buf=Buffer.concat(chunks)
    if(route==='zip'){
      if(q.project){
        const c=workspace.scan(workspace.get(q.project),buf)
        return json({id:q.project,changed:!!c})
      }
      return json({id:workspace.add(null,q.name,buf).id})
    }
    const body=buf.length?JSON.parse(buf.toString()):{}
    if(route==='add')return json({id:workspace.add(body.root,body.name).id})
    if(route==='choose'&&process.platform==='win32'){
      const script="[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Add-Type -AssemblyName System.Windows.Forms; $w = New-Object System.Windows.Forms.Form; $w.TopMost=$true; $dialog=New-Object System.Windows.Forms.FolderBrowserDialog; $dialog.ShowNewFolderButton=$false; if($dialog.ShowDialog($w) -eq 'OK'){[Console]::Write($dialog.SelectedPath)}; $w.Dispose()"
      const result=await promisify(execFile)('powershell.exe',['-NoProfile','-STA','-Command',script],{windowsHide:true,timeout:180000})
      return json({path:result.stdout.trim()})
    }
    const p=workspace.get(body.project)
    if(route==='action')return json({changed:!!workspace.action(p,body)})
    if(route==='ai'){
      const context=contextFor(p,workspace.getFiles(p))
      if(body.context!==context)throw Error('项目有更新，请重新预览要发送的内容')
      const version=p.updated
      const ai=await explain(p,context,body)
      if(version!==p.updated||!workspace.projects.has(p.id)) throw Error('分析期间项目已变化，请重新解析')
      p.ai=ai
      workspace.save(p)
      return json({ok:true})
    }
    json({},404)
  }catch(err){json({error:err.message||'请求失败'},400)}
})
server.on('error',err=>{
  console.error(err.code==='EADDRINUSE'?'端口已占用，请检查已启动的 CodeTrace 窗口':err.message)
  workspace.close()
  process.exit(1)
})
server.listen(port,'127.0.0.1',()=>console.log('CodeTrace  http://127.0.0.1:'+port+'\n保持此窗口打开即可记录修改，按 Ctrl+C 停止。'))
export {server}
for(const name of ['SIGINT','SIGTERM'])process.on(name,()=>{workspace.close();server.close();process.exit(0)})
