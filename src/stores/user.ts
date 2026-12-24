/**
 * 用户态：游客 / 登录、收藏、浏览记录。
 *
 * Demo 阶段默认游客：身份是平台适配层给的设备标识，收藏和浏览记录存在本机。
 * 接登录后把 services/user.ts 换成真实接口即可，这里的方法名不变。
 */

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  clearUserRecords,
  getMe,
  listCollections,
  listHistory,
  recordView,
  toggleCollection,
  updateMe,
  type ProfilePatch
} from '../services/user'
import type { HistoryItem, Me } from '../services/types'
import { useAppStore } from './app'

export const useUserStore = defineStore('user', () => {
  const app = useAppStore()

  const me = ref<Me | null>(null)
  const collectionIds = ref<string[]>([])
  const history = ref<HistoryItem[]>([])
  const loading = ref(false)
  const inited = ref(false)

  const isGuest = computed(() => me.value?.isGuest ?? true)
  const collectionCount = computed(() => collectionIds.value.length)
  const historyCount = computed(() => history.value.length)

  async function refreshCollections() {
    const rows = await listCollections()
    collectionIds.value = rows.map((r) => r.id)
  }

  async function refreshHistory() {
    history.value = await listHistory()
  }

  async function init(force = false) {
    if (inited.value && !force) return
    loading.value = true
    try {
      const [user, cols, hist] = await Promise.all([getMe(), listCollections(), listHistory()])
      me.value = user
      collectionIds.value = cols.map((r) => r.id)
      history.value = hist
      inited.value = true
    } catch (e) {
      console.warn('[user] 初始化失败', e)
    } finally {
      loading.value = false
    }
  }

  const isCollected = (id: string) => collectionIds.value.includes(id)

  /** 返回切换后的状态，页面据此提示 */
  async function toggle(id: string) {
    const on = !isCollected(id)
    await toggleCollection(id, on)
    await refreshCollections()
    return on
  }

  async function view(id: string) {
    try {
      await recordView(id)
      await refreshHistory()
    } catch (e) {
      // 记录失败不影响阅读，不打扰用户
      console.warn('[user] 记录浏览失败', e)
    }
  }

  async function signIn() {
    await app.signIn()
    await init(true)
    return me.value
  }

  async function signOut() {
    app.signOut()
    // 身份变了，收藏与浏览记录跟着换一份
    inited.value = false
    await init(true)
  }

  async function updateProfile(patch: ProfilePatch) {
    me.value = await updateMe(patch)
    app.auth.nickname = me.value.nickname
    app.auth.avatar = me.value.avatar
    app.loadProfile()
    return me.value
  }

  async function clearRecords() {
    await clearUserRecords()
    collectionIds.value = []
    history.value = []
  }

  return {
    me,
    loading,
    isGuest,
    collectionIds,
    collectionCount,
    history,
    historyCount,
    init,
    isCollected,
    toggle,
    view,
    refreshCollections,
    refreshHistory,
    signIn,
    signOut,
    updateProfile,
    clearRecords
  }
})
