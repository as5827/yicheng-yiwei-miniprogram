/**
 * 应用级状态：设备信息、运行平台、分享能力、登录态。
 *
 * 技术方案 4.3 只留 user / city / app 三个 store，设备与平台能力归这里，
 * 页面不再自己调 uni.getSystemInfoSync。
 */

import { reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { getAuth, initAuth, login as platformLogin, logout as platformLogout, type AuthState } from '../platform/auth'
import { USE_MOCK } from '../services/config'
import { ensureDemoSession } from '../services/mock-session'
import { shareCapability, type ShareCapability } from '../platform/share'

export type PlatformName = 'weixin' | 'alipay' | 'h5' | 'other'

export const useAppStore = defineStore('app', () => {
  /** 自绘导航栏需要的两个值，全应用只取一次 */
  const system = reactive({
    statusBarHeight: 20,
    safeBottom: 0,
    windowWidth: 375,
    windowHeight: 667
  })

  const platform = ref<PlatformName>('other')
  const share: ShareCapability = shareCapability()
  const auth = ref<AuthState>({ userId: '', nickname: '游客', isGuest: true, token: '', avatar: '' })

  function init() {
    try {
      const info = uni.getSystemInfoSync()
      system.statusBarHeight = info.statusBarHeight ?? 20
      system.windowWidth = info.windowWidth ?? 375
      system.windowHeight = info.windowHeight ?? 667
      // safeAreaInsets 在新基础库才有，老版本给 0
      const inset = (info as unknown as { safeAreaInsets?: { bottom?: number } }).safeAreaInsets
      system.safeBottom = inset?.bottom ?? 0
    } catch (e) {
      console.warn('[app] 取设备信息失败，用默认值', e)
    }

    // #ifdef MP-WEIXIN
    platform.value = 'weixin'
    // #endif
    // #ifdef MP-ALIPAY
    platform.value = 'alipay'
    // #endif
    // #ifdef H5
    platform.value = 'h5'
    // #endif

    // Demo 里先把身份对齐到本机当前演示账号，再恢复登录态
    if (USE_MOCK) ensureDemoSession()
    auth.value = initAuth()
  }

  async function signIn(nickname?: string) {
    auth.value = await platformLogin(nickname)
    return auth.value
  }

  function signOut() {
    auth.value = platformLogout()
    return auth.value
  }

  /** mock 数据层改完资料后回写，避免两处登录态不一致 */
  function syncAuth(state: AuthState) {
    auth.value = state
  }

  function ensureAuth(): AuthState {
    if (!auth.value.userId) auth.value = getAuth()
    return auth.value
  }

  return { system, platform, share, auth, init, signIn, signOut, syncAuth, ensureAuth }
})
