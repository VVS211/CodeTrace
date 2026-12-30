import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFile} from 'node:child_process'

const win=process.platform==='win32'
const labels={codex:'Codex',agy:'Antigravity'}
function locate(provider){
  const dirs=(process.env.PATH||'').split(path.delimiter).filter(path.isAbsolute)
  if(win){
    const npm=path.join(process.env.APPDATA||os.homedir(),'npm','node_modules','@openai','codex')
    const arch=process.arch==='arm64'?'aarch64':'x86_64'
    dirs.unshift(provider==='agy'?path.join(process.env.LOCALAPPDATA||os.homedir(),'agy','bin'):
      path.join(npm,'node_modules','@openai','codex-win32-'+process.arch,'vendor',arch+'-pc-windows-msvc','bin'))
  }
  return dirs.map(dir=>path.join(dir,provider+(win?'.exe':''))).find(file=>fs.statSync(file,{throwIfNoEntry:false})?.isFile())
}
export function providers(){
 return Object.fromEntries(Object.keys(labels).map(k=>[k,!!locate(k)]))
}
const running=new Set()
export async function runCLI(provider,prompt){
 if(!Object.hasOwn(labels,provider))throw Error('未知的解析服务')
 const exe=locate(provider),label=labels[provider]
 if(!exe)throw Error('未检测到 '+label+' 命令行工具，请安装后重新启动工作台')
 if(running.has(provider))throw Error(label+' 已在解析，请稍后重试')
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'codetrace-ai-'))
 const codex=provider==='codex'
 const args=codex?['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','--sandbox','read-only','--web-search','disabled','--no-subagents','-']:
   ['--no-server','--mode','plan','--disable-slash-commands','--input-format','stream-json','--output-format','stream-json','--print-timeout','180s']
 const env={...process.env}
 for(const key of Object.keys(env))if(key.startsWith('CODETRACE_')||['OPENAI_API_KEY','CODEX_API_KEY','GEMINI_API_KEY'].includes(key))delete env[key]
 running.add(provider)
 try{
  return await new Promise((resolve,reject)=>{
    const child=execFile(exe,args,{cwd,env,timeout:200000,maxBuffer:8*1024*1024,windowsHide:true},(err,stdout,stderr)=>{
      let reply=codex?stdout.trim():''
      if(!codex)for(const line of stdout.split('\n')){
        try{const e=JSON.parse(line);if(e.event==='result')reply=e.result?.response||''}catch{}
      }
      if(!err&&typeof reply==='string'&&reply)return resolve(reply)
      const hint=stderr+' '+stdout
      const reason=err?.killed?'请求超时':/quota|rate.limit|429|capacity/i.test(hint)?'当前额度或服务容量不足':/unauthorized|login|authenticate|sign in|401|oauth/i.test(hint)?'请先在终端运行 '+provider+' login 完成登录':'请检查本机命令行登录、网络和版本'
      reject(Error(label+' 未返回结果，'+reason))
    })
    child.stdin.on('error',()=>{})
    child.stdin.end(codex?prompt:JSON.stringify({event:'user',message:{content:prompt}})+'\n')
  })
 }finally{
   running.delete(provider)
   try{fs.rmdirSync(cwd)}catch{}
 }
}
