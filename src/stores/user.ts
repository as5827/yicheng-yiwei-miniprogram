/**
 * 用户态。
 *
 * Demo 阶段恒为游客：身份是本地生成的游客标识，收藏和浏览记录存在本机存储里。
 * 接登录后，这里换成拿到 openid 再调后端，方法名保持不变即可。
 */

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getMe, listCollections, listHistory, recordView, toggleCollection } from '../services/api'
import type { HistoryItem, Me } from '../services/types'

export const useUserStore = defineStore('user', () => {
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

  async function init() {
    if (inited.value) return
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
    refreshHistory
  }
})
