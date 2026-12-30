import fs from 'node:fs'
import {zipSync,unzipSync} from 'fflate'
import assert from 'node:assert/strict'

// Explicit input list: never include local snapshots, browser profiles, or test fixtures.
const archive={}
function add(name){
  const meta=fs.lstatSync(name)
  if(meta.isSymbolicLink()||name.split('/').some(k=>k.startsWith('.')))return
  if(meta.isDirectory())for(const child of fs.readdirSync(name))add(name+'/'+child)
  else if(meta.isFile())archive['CodeTrace/'+name]=fs.readFileSync(name)
}
for(const file of ['启动 CodeTrace.cmd','README.md','package.json','package-lock.json','index.html','vite.config.js','dist','src','public','server','scripts','tests'])add(file)
for(const name of ['diff','fflate','typescript','chokidar','readdirp'])add('node_modules/'+name)
for(const name of ['lucide-react','react','react-dom','scheduler'])add('node_modules/'+name+'/LICENSE')
const zip=zipSync(archive,{level:6})
const files=unzipSync(zip)
assert.deepEqual(Object.keys(files).sort(),Object.keys(archive).sort())
for(const [name,buf] of Object.entries(archive))assert.ok(buf.equals(files[name]),name)
assert.ok(files['CodeTrace/dist/index.html'])
assert.ok(!Object.keys(files).some(file=>file.includes('.sqlite')||file.includes('.codetrace')))
fs.writeFileSync('CodeTrace.zip',zip)
console.log('CodeTrace.zip, '+Object.keys(files).length+' files checked, '+(zip.length/1048576).toFixed(2)+' MiB')
