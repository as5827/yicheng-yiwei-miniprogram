/**
 * 登录适配。
 *
 * 三端的登录通道不同：微信、支付宝各自返回不同的临时凭证，H5 没有小程序登录能力。
 * 这里只负责拿到凭证并落一个本地登录态；用凭证换后端 token 是后端接口的事，
 * 接上以后把 login() 里那一步换成 services/user.ts 的请求即可。
 *
 * 没有登录时用设备标识当身份（游客态），收藏与浏览记录按这个身份隔离存储。
 */

import { setStorageOwner, storage } from './storage'

export interface AuthState {
  userId: string
  nickname: string
  isGuest: boolean
  token: string
  avatar: string
}

const SESSION_KEY = 'session'
const DEVICE_KEY = 'device-id'

/** 本机微信账号的固定标识：纯前端拿不到 openid，先用它记住这台设备上的微信账号 */
export const WECHAT_LOCAL_ID = 'u_wechat_local'

let current: AuthState | null = null

const randomId = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`

/** 游客身份就是设备标识，卸载重装才会变 */
export function deviceId(): string {
  const saved = storage.deviceGet<string>(DEVICE_KEY, '')
  if (saved) return saved
  const id = randomId('g')
  storage.deviceSet(DEVICE_KEY, id)
  return id
}

function guestState(): AuthState {
  return { userId: deviceId(), nickname: '游客', isGuest: true, token: '', avatar: '' }
}

/** App 启动时调一次；重复调用直接返回内存里的状态 */
export function initAuth(): AuthState {
  if (current) return current
  const saved = storage.deviceGet<AuthState | null>(SESSION_KEY, null)
  current = saved && saved.token ? saved : guestState()
  setStorageOwner(current.userId)
  return current
}

export function getAuth(): AuthState {
  return current ?? initAuth()
}

export function saveAuth(state: AuthState) {
  current = state
  storage.deviceSet(SESSION_KEY, state)
  setStorageOwner(state.userId)
}

/**
 * 取平台登录凭证。
 * 没有后端时凭证本身没有用处，但流程要真跑一遍，真机才验得出授权弹窗和失败分支。
 */
function requestPlatformCode(): Promise<string> {
  return new Promise((resolve) => {
    // #ifdef H5
    resolve('')
    // #endif
    // #ifndef H5
    uni.login({
      success: (res) => resolve(res.code ?? ''),
      fail: () => resolve('')
    })
    // #endif
  })
}

/** H5 走游客态：方案里写明 H5 只保存本地标识，能看内容、不能收藏 */
export async function login(nickname = '微信用户'): Promise<AuthState> {
  const code = await requestPlatformCode()
  // 没有平台凭证（H5）仍是游客
  if (!code) {
    const g = guestState()
    saveAuth(g)
    return g
  }
  // 小程序视为微信登录：固定到本机微信账号，档案由 accounts 层维护
  const state: AuthState = {
    userId: WECHAT_LOCAL_ID,
    nickname,
    isGuest: false,
    token: `demo_${WECHAT_LOCAL_ID}`,
    avatar: ''
  }
  saveAuth(state)
  return state
}

export function logout(): AuthState {
  storage.deviceRemove(SESSION_KEY)
  const state = guestState()
  saveAuth(state)
  return state
}

/**
 * 香友编号。
 *
 * 正式环境由后端在注册时分配并落库，前端只管展示；
 * Demo 里用身份 id 派生一个稳定的 6 位编号，同一个身份每次算出来都一样，
 * 换账号才会变，够看出「一人一号」的效果。
 */
export function userSerial(userId: string): string {
  let h = 7
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) % 1000000
  return `YC-${String(h).padStart(6, '0')}`
}

