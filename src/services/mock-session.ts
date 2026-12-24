/**
 * 当前身份对齐。
 *
 * 当前身份存设备级键（跨身份共用），其余业务数据按身份分区，
 * 切换身份后收藏、好友、会话各读各的，互不串数据。
 * 账号档案统一走 accounts 服务：演示账号 + 本机微信账号。
 */

import { getAuth, saveAuth } from '../platform/auth'
import { storage } from '../platform/storage'
import { PRIMARY_USER } from './demo-users'
import { getAccount, listAccounts, type LocalAccount } from './accounts'

const KEY_ACTIVE = 'demo:v2:active-user'

export function getActiveUserId(): string {
  const saved = storage.deviceGet<string>(KEY_ACTIVE, '')
  return getAccount(saved) ? saved : PRIMARY_USER.id
}

export function getActiveUser(): LocalAccount {
  return getAccount(getActiveUserId()) ?? listAccounts()[0]
}

/** 切换后注册中心、收藏、好友、会话都换一份，调用方负责 reLaunch 刷新页面 */
export function switchActiveUser(id: string) {
  const user = getAccount(id) ?? getActiveUser()
  storage.deviceSet(KEY_ACTIVE, user.id)
  saveAuth({
    userId: user.id,
    nickname: user.nickname,
    isGuest: false,
    token: `demo_${user.id}`,
    avatar: user.avatar
  })
}

/** 启动时对齐：登录态里的 userId 必须是当前账号 */
export function ensureDemoSession(): LocalAccount {
  const id = getActiveUserId()
  if (getAuth().userId !== id) switchActiveUser(id)
  return getActiveUser()
}
