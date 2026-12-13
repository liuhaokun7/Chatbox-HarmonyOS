import { stripTypeScriptTypes } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const code=stripTypeScriptTypes(readFileSync('entry/src/main/ets/Transport.ets','utf8').replace(/^import .*$/gm,'')).replace('export class','class')
let hooks,closed,finish,requests
const util={TextDecoder:{create:()=>{const d=new TextDecoder();return {decodeToString:(b,o)=>d.decode(b,o)}}}}
const http={createHttp(){
  hooks={}; closed=false
  return {on(k,fn){hooks[k]=fn},destroy(){closed=true},requestInStream(url,opt){requests={url,opt};return new Promise(r=>finish=r)}}
}}
const Transport=new Function('http','util',code+';return Transport')(http,util)
const events=[]
const web={async runJavaScript(js){
 const args=js.slice('window.onHarmonyEvent?.('.length,-1)
 events.push(JSON.parse('['+args+']'))
}}
const bridge=new Transport(web)
const id='01111111-2222-4333-8444-555555555555'
const data={id,method:'POST',url:'https://example.test/v1/chat/completions',headers:{Authorization:'Bearer fake',Cookie:'private'},body:'{}'}
for(const url of ['file:///tmp','http://example.test','https://one.test@two.test'])assert.equal(bridge.start(JSON.stringify({...data,url})),false)
for(const early of [true,false]){
 events.length=0
 assert.equal(bridge.start(JSON.stringify(data)),true)
 assert.equal(requests.opt.header.Authorization,'Bearer fake')
 assert.equal(requests.opt.header.Cookie,undefined)
 hooks.headersReceive({'Content-Type':'text/event-stream'})
 if(early){finish(200);await Promise.resolve()}
 for(const b of Buffer.from('你好😀'))hooks.dataReceive(new Uint8Array([b]).buffer)
 hooks.dataEnd()
 if(!early){finish(200);await Promise.resolve()}
 assert.equal(events[0][0],'response')
 assert.equal(events.at(-1)[0],'end')
 assert.equal(events.map(e=>e[1].chunk||'').join(''),'你好😀')
 assert(closed)
}
events.length=0
bridge.start(JSON.stringify(data));bridge.cancel(id);finish(200);await Promise.resolve()
assert(closed);assert.equal(events.length,0)
console.log('PASS: native adapter with simulated NetworkKit, headers before/after chunks, Unicode, cancellation, URL policy')
