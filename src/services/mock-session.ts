/**
 * 演示身份。
 *
 * 当前身份存设备级键（跨身份共用），其余业务数据按身份分区，
 * 切换身份后收藏、好友、会话各读各的，互不串数据。
 */

import { getAuth, saveAuth } from '../platform/auth'
import { storage } from '../platform/storage'
import { PRIMARY_USER, findDemoUser, type DemoUser } from './demo-users'

const KEY_ACTIVE = 'demo:v2:active-user'

export function getActiveUserId(): string {
  const saved = storage.deviceGet<string>(KEY_ACTIVE, '')
  return findDemoUser(saved) ? saved : PRIMARY_USER.id
}

export function getActiveUser(): DemoUser {
  return findDemoUser(getActiveUserId()) ?? PRIMARY_USER
}

/** 切换后注册中心、收藏、好友、会话都换一份，调用方负责 reLaunch 刷新页面 */
export function switchActiveUser(id: string) {
  const user = findDemoUser(id) ?? PRIMARY_USER
  storage.deviceSet(KEY_ACTIVE, user.id)
  saveAuth({
    userId: user.id,
    nickname: user.nickname,
    isGuest: false,
    token: `demo_${user.id}`,
    avatar: ''
  })
}

/** 启动时对齐：登录态里的 userId 必须是当前演示账号 */
export function ensureDemoSession(): DemoUser {
  const id = getActiveUserId()
  if (getAuth().userId !== id) switchActiveUser(id)
  return getActiveUser()
}
