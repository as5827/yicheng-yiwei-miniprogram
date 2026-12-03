/**
 * 应用入口。
 *
 * uni-app 要求导出 createApp 函数，小程序端也用 createSSRApp 这个写法。
 * 全局只做两件事：挂 Pinia、挂 App。
 */

import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

export function createApp() {
  const app = createSSRApp(App)
  app.use(createPinia())
  return { app }
}
