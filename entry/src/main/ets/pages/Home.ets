import { webview } from '@kit.ArkWeb'
import { picker } from '@kit.CoreFileKit'
import { common } from '@kit.AbilityKit'
import { Transport } from '../Transport'
const ORIGIN='https://chatbox.invalid/'
const TYPES:Record<string,string>={'js':'application/javascript','mjs':'application/javascript','css':'text/css',
  'html':'text/html','png':'image/png','ico':'image/x-icon','gif':'image/gif','woff':'font/woff','woff2':'font/woff2','ttf':'font/ttf'}

@Entry
@Component
struct Home {
  private browser:webview.WebviewController=new webview.WebviewController()
  private bridge:Transport=new Transport(this.browser)
  private permit:string='{"javascriptProxyPermission":{"urlPermissionList":[{"scheme":"https","host":"chatbox.invalid","port":"","path":""}]}}'
  aboutToDisappear():void{this.bridge.close()}
  onBackPress():boolean{
    if(this.browser.accessBackward()){
      this.browser.backward()
      return true
    }
    return false
  }
  private resource(url:string):WebResourceResponse | null{
    if(!url.startsWith(ORIGIN))return null
    const name=url.slice(ORIGIN.length).split(/[?#]/)[0]||'index.html'
    const res=new WebResourceResponse()
    const ext=name.split('.').pop()??''
    if(!TYPES[ext] || name.includes('..') || !/^[\w./-]+$/.test(name) || (ext==='html' && name!=='index.html')){
      res.setResponseCode(404)
      res.setReasonMessage('Not Found')
      res.setResponseData('')
      return res
    }
    res.setResponseCode(200)
    res.setReasonMessage('OK')
    res.setResponseEncoding('utf-8')
    res.setResponseMimeType(TYPES[ext])
    res.setResponseData($rawfile(name))
    return res
  }
  private async select(e:OnShowFileSelectorEvent):Promise<void>{
    try{
      const ctx=this.getUIContext().getHostContext() as common.UIAbilityContext
      const dialog=new picker.DocumentViewPicker(ctx)
      const max=e.fileSelector.getMode()===FileSelectorMode.FileOpenMultipleMode?20:1
      const files=await dialog.select({maxSelectNumber:max})
      e.result.handleFileList(files)
    }catch{e.result.handleFileList([])}
  }
  build(){
    Stack(){
    Web({src:ORIGIN+'index.html',controller:this.browser})
      .width('100%').height('100%')
      .javaScriptAccess(true).domStorageAccess(true).databaseAccess(true)
      .fileAccess(false).multiWindowAccess(false)
      .javaScriptProxy({object:this.bridge,name:'HarmonyHTTP',methodList:['start','cancel'],controller:this.browser,permission:this.permit})
      .onPageEnd(()=>{
        // Invalid local payload must return false without creating a request.
        this.browser.runJavaScript("(()=>{try{return window.HarmonyHTTP.start('{}')===false?'allowed':'unexpected'}catch(e){return 'denied'}})()")
          .then((result:string)=>{console.info('CBBridgeCheck '+result)})
          .catch(()=>{console.warn('CBBridgeCheck unavailable')})
      })
      .onInterceptRequest((event:OnInterceptRequestEvent)=>this.resource(event.request.getRequestUrl()))
      .onLoadIntercept((event:OnLoadInterceptEvent)=>{
        const url=event.data.getRequestUrl()
        if(!event.data.isMainFrame())return !url.startsWith(ORIGIN) && !url.startsWith('blob:') && !url.startsWith('about:')
        if(url.startsWith(ORIGIN))return false
        if(url.startsWith('https://')){
          const ctx=this.getUIContext().getHostContext() as common.UIAbilityContext
          ctx.openLink(url).catch(()=>{})
        }
        return true
      })
      .onShowFileSelector((e:OnShowFileSelectorEvent)=>{this.select(e);return true})
    }
  }
}
