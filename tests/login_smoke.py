from pathlib import Path
from playwright.sync_api import sync_playwright
import mimetypes, urllib.parse, sys
base=Path('entry/src/main/resources/rawfile').resolve()
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True)
 p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,locale='zh-CN',device_scale_factor=1)
 def route(r):
  u=urllib.parse.urlsplit(r.request.url)
  if u.hostname!='chatbox.invalid':return r.abort()
  f=(base/(u.path.lstrip('/') or 'index.html')).resolve()
  if f.is_relative_to(base) and f.is_file():
   return r.fulfill(path=str(f),content_type={'.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.html':'text/html; charset=utf-8'}.get(f.suffix,mimetypes.guess_type(str(f))[0] or 'application/octet-stream'))
  print('missing',u.path[:120]); r.fulfill(status=404,body='')
 p.route('**/*',route)
 p.on('pageerror',lambda e:print('error',str(e)[:250]))
 p.on('console',lambda x:print(x.text[:160]) if x.type=='error' or x.text.startswith('MOCK') else None)
 p.add_init_script("""window.HarmonyHTTP={cancel(){},start(raw){
 const {url,id,body}=JSON.parse(raw); console.log('MOCK '+new URL(url).pathname);
 const event=(type,data={})=>window.onHarmonyEvent(type,{id,...data});
 setTimeout(()=>{
 if(!url.includes('/api/auth/')){event('error',{error:'offline mock'});return}
 const sse=body&&JSON.parse(body).stream;
 event('response',{status:200,headers:{'content-type':sse?'text/event-stream':'application/json'}});
 const result=url.endsWith('/send_email_login_code')?{data:{result:'sent'}}:url.endsWith('/models')?{data:[{id:'deepseek-v4-flash'}]}:{id:'test',object:'chat.completion',created:1234,model:'deepseek-v4-flash',choices:[{index:0,message:{role:'assistant',content:'Test OK'},finish_reason:'stop'}]};
 event('chunk',{chunk:sse?'data: '+JSON.stringify({id:'test',model:result.model,created:1234,choices:[{index:0,delta:{role:'assistant',content:'Test OK'},finish_reason:'stop'}]})+'\\n\\ndata: [DONE]\\n\\n':JSON.stringify(result)});event('end')},100);return true}}""")
 p.on('console',lambda x:events.append(x.text) if x.text.startswith('MOCK ') else None)
 events=[]
 p.goto('https://chatbox.invalid/index.html')
 p.wait_for_timeout(2100)
 def snap(name):
  print(name,p.locator('body').inner_text()[:320])
  p.screenshot(path=name+'.png')

 snap("guide-test")
 p.get_by_text('跳过引导',exact=True).click(timeout=4000)
 p.wait_for_timeout(1200)

 p.touchscreen.tap(25,24)
 p.wait_for_timeout(600)

 p.touchscreen.tap(61,812)
 p.wait_for_timeout(800)

 print(p.locator('body').inner_text()[-450:])
 p.touchscreen.tap(105,152)
 p.wait_for_timeout(850)
 snap('login-test')
 p.get_by_text('登录',exact=True).first.click(timeout=3000)
 p.locator('input[type=email]').fill('login-test@example.invalid',timeout=2500)
 p.get_by_text('发送验证码',exact=True).first.click(timeout=2500)
 p.wait_for_timeout(1300)
 print(p.locator('body').inner_text()[-270:])
 assert events.count('MOCK /api/auth/send_email_login_code')==1,events
 assert '验证失败' not in p.locator('body').inner_text()
 print('PASS mock send code via native transport')
 b.close()
