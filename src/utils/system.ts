/**
 * 设备信息：只取页面布局真正会用到的两个值。
 *
 * 小程序的导航栏是系统画的（我们用了 navigationStyle: custom 自己画），
 * 所以顶部要手动让出状态栏高度；底部 tabBar 同理要留出安全区。
 */

import { reactive } from 'vue'

export const system = reactive({
  statusBarHeight: 20, // 状态栏高度（px）
  safeBottom: 0, // 底部安全区（全面屏的横条）
  windowWidth: 375,
  windowHeight: 667
})

/** 在 App.vue 的 onLaunch 里调一次即可 */
export function initSystemInfo() {
  try {
    const info = uni.getSystemInfoSync()
    system.statusBarHeight = info.statusBarHeight ?? 20
    system.windowWidth = info.windowWidth ?? 375
    system.windowHeight = info.windowHeight ?? 667
    // safeAreaInsets 在新基础库才有，老版本给个兜底
    const inset = (info as unknown as { safeAreaInsets?: { bottom?: number } }).safeAreaInsets
    system.safeBottom = inset?.bottom ?? 0
  } catch (e) {
    console.warn('[system] 取设备信息失败，用默认值', e)
  }
}
