// Chatbox CE HarmonyOS adapter. GPL-3.0
import { http } from '@kit.NetworkKit'
import { util } from '@kit.ArkTS'
import { webview } from '@kit.ArkWeb'

interface Options {
  id: string
  url: string
  method: string
  body?: string
  headers?: Record<string,string>
}
interface Packet {
  id: string
  chunk?: string
  status?: number
  headers?: Record<string,string>
  error?: string
}
export class Transport {
  private web:webview.WebviewController
  private active:Map<string,http.HttpRequest> = new Map()
  constructor(web:webview.WebviewController){this.web=web}
  private emit(name:string,data:Packet):void {
    const js = 'window.onHarmonyEvent?.(' + JSON.stringify(name) + ',' + JSON.stringify(data) + ')'
    this.web.runJavaScript(js).catch(()=>this.cancel(data.id))
  }
  cancel(id:string):void{
    const req=this.active.get(id)
    if(!req)return
    this.active.delete(id)
    req.destroy()
  }
  close():void{
    this.active.forEach((req:http.HttpRequest,id:string)=>this.cancel(id))
  }
  start(raw:string):boolean{
    if(this.active.size>=20 || raw.length>16000000)return false
    try {
      const opts=JSON.parse(raw) as Options
      if(!/^[a-f0-9-]{36}$/.test(opts.id)||this.active.has(opts.id))return false
      if(!/^https:\/\/[a-z0-9.-]+(:\d+)?([/?][^\s\\]*)?$/i.test(opts.url))return false
      if(!['GET','POST','DELETE','PUT','PATCH','HEAD'].includes(opts.method))return false
      const headers:Record<string,string>={}
      if(opts.headers){
        for(const key of Object.keys(opts.headers)){
          if(!/^[\w-]+$/.test(key) || /^(host|content-length|connection|cookie|transfer-encoding)$/i.test(key))continue
          const value=opts.headers[key]
          if(typeof value!=='string'||/[\r\n]/.test(value))return false
          headers[key]=value
        }
      }
      const request:http.HttpRequestOptions={method:opts.method as http.RequestMethod,header:headers,
        usingCache:false,connectTimeout:25000,readTimeout:180000,maxRedirects:0}
      if(typeof opts.body==='string')request.extraData=opts.body
      const req=http.createHttp()
      this.active.set(opts.id,req)
      this.run(req,opts.id,opts.url,request).catch(()=>this.fail(opts.id))
      return true
    }catch{return false}
  }
  private fail(id:string):void{
    if(!this.active.has(id))return
    this.emit('error',{id:id,error:'Network request failed'})
    this.cancel(id)
  }
  private async run(req:http.HttpRequest,id:string,url:string,opts:http.HttpRequestOptions):Promise<void>{
    const decoder=util.TextDecoder.create('utf-8')
    let sent=false
    let ended=false
    let pending=''
    const meta:Record<string,string>={}
    const drain=():void=>{
      if(!sent||!this.active.has(id))return
      if(pending){
        this.emit('chunk',{id:id,chunk:pending})
        pending=''
      }
      if(ended){
        this.emit('end',{id:id})
        this.cancel(id)
      }
    }
    req.on('headersReceive',(header:Object)=>{
      const values=header as Record<string,string>
      for(const name of Object.keys(values)){
        const key=name.toLowerCase()
        if(['content-type','retry-after','mcp-session-id','x-request-id'].includes(key))meta[key]=String(values[name])
      }
    })
    req.on('dataReceive',(bytes:ArrayBuffer)=>{
      pending+=decoder.decodeToString(new Uint8Array(bytes),{stream:true})
      if(pending.length>16777216){this.fail(id);return}
      drain()
    })
    req.on('dataEnd',()=>{
      pending+=decoder.decodeToString(new Uint8Array(0))
      ended=true
      drain()
    })
    const status=await req.requestInStream(url,opts)
    if(url==='https://api.chatboxai.app/api/api_origins'||url==='https://api.chatboxai.app/api/chatbox_ai/model_list'){
      console.info('CBPublicCheck HTTP '+status)
    }
    if(!this.active.has(id))return
    this.emit('response',{id:id,status:status,headers:meta})
    sent=true
    drain()
  }
}
