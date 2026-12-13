import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, cpSync, renameSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const upstream = 'https://github.com/chatboxai/chatbox.git'
const revision = '1120dbe63fce3928f7ec0dd59430cd4269f1b2b9'
const src = join(root, '.work', 'chatbox')
const pnpm = process.env.npm_execpath
if (!pnpm || !pnpm.includes('pnpm')) throw Error('Run pnpm run prepare:mobile')
function run(exe, args, options = {}) {
  const result = spawnSync(exe, args, { cwd:src, stdio:'inherit', ...options })
  if (result.error || result.status !== 0) throw result.error ?? Error(exe+' failed with '+result.status)
  return result.stdout
}
const git = (...args) => run('git',args)
mkdirSync(src,{recursive:true})
if (!existsSync(join(src,'.git'))) {
  if (readdirSync(src).length) throw Error('Expected an empty .work/chatbox')
  git('init','-q')
  git('config','core.autocrlf','false')
}
if (!existsSync(join(src,'package.json'))) {
  git('fetch','--depth=1',upstream,revision)
  git('checkout','--detach',revision)
}
const head=run('git',['rev-parse','HEAD'],{stdio:'pipe',encoding:'utf8'}).trim()
if(head!==revision) throw Error('Unexpected Chatbox revision: '+head)
const patch = resolve(root,'renderer/harmony.patch')
if (spawnSync('git',['apply','--reverse','--check',patch],{cwd:src}).status!==0)
  git('apply','--whitespace=nowarn',patch)
for(const name of ['harmony-fetch.ts','harmony-http.ts'])
  copyFileSync(join(root,'renderer',name),join(src,'src/renderer/native',name))
run(process.execPath,[pnpm,'install','--ignore-scripts','--frozen-lockfile'])
const env = {...process.env, CHATBOX_BUILD_TARGET:'mobile_app', CHATBOX_BUILD_PLATFORM:'android',
  CHATBOX_ELECTRON_VITE_TARGET:'renderer', CHATBOX_BUILD_VERSION:'1.25.0'}
delete env.SENTRY_AUTH_TOKEN
run(process.execPath,['--max-old-space-size=7168','node_modules/electron-vite/bin/electron-vite.js','build'],{env})
const dist=join(src,'release/app/dist/renderer')
const out=join(root,'entry/src/main/resources/rawfile')
const temp=join(root,'.work','renderer-'+Date.now())
cpSync(dist,temp,{recursive:true,filter:path=>!path.endsWith('.map')&&!path.endsWith('stats.html')})
const index=join(temp,'index.html')
const html=readFileSync(index,'utf8')
if(!html.includes('<head>')||!html.includes('type="module"'))throw Error('Unexpected renderer output')
const policy=`<meta http-equiv="Content-Security-Policy" content="script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; object-src 'none'; frame-src 'self' blob:; base-uri 'self'; form-action 'none'">`
writeFileSync(index,html.replace('<head>','<head>'+policy))
if(existsSync(out))renameSync(out,join(root,'.work','previous-'+Date.now()))
renameSync(temp,out)
if(!existsSync(join(root,'build-profile.json5')))
  copyFileSync(join(root,'build-profile.example.json5'),join(root,'build-profile.json5'))
console.log('Ready. Open this project in DevEco Studio:',root)
