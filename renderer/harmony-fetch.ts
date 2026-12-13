import { isChatboxAPI } from '@shared/request/chatboxai_pool'
// Use HarmonyOS transport for authenticated provider SDK calls as well as Chatbox's own API client.
import { nativeFetch } from './native-fetch'
const original = window.fetch.bind(window)
window.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input), location.href)
  if (url.origin === location.origin || url.protocol !== 'https:') return original(input, init)
  const h = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
  const type = h.get('content-type') || ''
  // Login and origin probes have no bearer token and must also use NetworkKit.
  const isProvider = isChatboxAPI(url) || ['authorization','x-api-key','api-key','x-goog-api-key'].some(key=>h.has(key))
    || /\/(chat\/completions|completions|responses|models|messages|embeddings|images\/generations)\/?$/.test(url.pathname)
    || /:streamGenerateContent|:generateContent/.test(url.pathname)
  if (!isProvider || /multipart|audio|octet-stream/i.test(type) || (init?.body && typeof init.body !== 'string')) {
    return original(input, init)
  }
  // NetworkKit does not read the web engine cookie jar.
  return nativeFetch(input, {...init, credentials:'same-origin'})
}
