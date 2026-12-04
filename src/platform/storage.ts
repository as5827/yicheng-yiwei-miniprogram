/**
 * 本地存储适配。
 *
 * 两条约定来自技术方案 4.3 的踩坑记录：
 *   1. 所有业务键名带用户前缀，否则换账号后仍读到上一个人的缓存；
 *   2. 平台级键（设备标识）不加前缀，它本来就要跨账号共用。
 *
 * 页面不要直接调 uni.setStorageSync，一律走这里，键名规则才收得住。
 */

const NAMESPACE = 'ycyw'

/** 当前数据归属：登录用户 id，或游客的设备标识。由 platform/auth 设置 */
let owner = ''

export function setStorageOwner(id: string) {
  owner = id
}

export function getStorageOwner(): string {
  return owner || 'guest'
}

const scopedKey = (key: string) => `${NAMESPACE}:${getStorageOwner()}:${key}`
const deviceKey = (key: string) => `${NAMESPACE}:${key}`

export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = uni.getStorageSync(scopedKey(key))
      return raw ? (JSON.parse(raw as string) as T) : fallback
    } catch {
      return fallback
    }
  },

  set(key: string, value: unknown) {
    try {
      uni.setStorageSync(scopedKey(key), JSON.stringify(value))
    } catch (e) {
      // 容量满了只影响缓存，不该阻塞主流程
      console.warn('[storage] 写入失败', key, e)
    }
  },

  remove(key: string) {
    try {
      uni.removeStorageSync(scopedKey(key))
    } catch {
      // 忽略
    }
  },

  /** 设备级读写：设备标识、登录态这类不属于某个账号的数据 */
  deviceGet<T>(key: string, fallback: T): T {
    try {
      const raw = uni.getStorageSync(deviceKey(key))
      return raw ? (JSON.parse(raw as string) as T) : fallback
    } catch {
      return fallback
    }
  },

  deviceSet(key: string, value: unknown) {
    try {
      uni.setStorageSync(deviceKey(key), JSON.stringify(value))
    } catch (e) {
      console.warn('[storage] 写入设备级数据失败', key, e)
    }
  },

  deviceRemove(key: string) {
    try {
      uni.removeStorageSync(deviceKey(key))
    } catch {
      // 忽略
    }
  },

  /** 清掉当前归属下的全部业务键，设置页「清除本地记录」用 */
  clearCurrent() {
    const prefix = `${NAMESPACE}:${getStorageOwner()}:`
    try {
      const info = uni.getStorageInfoSync()
      for (const key of info.keys) {
        if (key.startsWith(prefix)) uni.removeStorageSync(key)
      }
    } catch (e) {
      console.warn('[storage] 清理失败', e)
    }
  }
}
