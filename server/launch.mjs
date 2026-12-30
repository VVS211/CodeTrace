import { execFile } from 'node:child_process'
import { once } from 'node:events'
const url = 'http://127.0.0.1:' + Number(process.env.PORT || 4317)
const status = await fetch(url + '/api/version', {
  headers: {'X-CodeTrace': '1'}, signal: AbortSignal.timeout(1500)
}).then(r=>r.json()).catch(()=>null)
if (!Number.isFinite(status?.version)) {
  const {server} = await import('./index.mjs')
  if (!server.listening) await once(server, 'listening')
}
if (process.platform === 'win32') execFile('explorer.exe', [url + '/'], {windowsHide:true}, ()=>{})
