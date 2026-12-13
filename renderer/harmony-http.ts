import type { StartStreamOptions } from 'capacitor-stream-http'
type EventData={id:string;status?:number;headers?:Record<string,string>;chunk?:string;error?:string}
type Handler=(e:EventData)=>void
const listeners = new Map<string,Set<Handler>>()
const host=window as Window & typeof globalThis & {
  HarmonyHTTP:{start:(json:string)=>boolean;cancel:(id:string)=>void}
  onHarmonyEvent:(name:string,data:EventData)=>void
}
host.onHarmonyEvent=(name,event)=>{
  for(const fn of listeners.get(name)??[])fn(event)
}
export const StreamHttp={
  async addListener(event:string,fn:Handler){
    const set=listeners.get(event)??new Set<Handler>()
    listeners.set(event,set)
    set.add(fn)
    return {async remove(){set.delete(fn)}}
  },
  async startStream(opts:StartStreamOptions){
    const id=crypto.randomUUID()
    if(new URL(opts.url).protocol!=='https:')throw new Error('请使用 HTTPS 接口')
    if(!host.HarmonyHTTP.start(JSON.stringify({...opts,id})))throw new Error('鸿蒙网络请求未能启动')
    return {id}
  },
  async cancelStream({id}:{id:string}){host.HarmonyHTTP.cancel(id)}
}
