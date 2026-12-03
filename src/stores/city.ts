/**
 * 城市上下文。
 *
 * 产品上最容易出错的地方：定位城市、推荐城市、用户正在看的城市，是三件事。
 * 如果只用一个 currentCity 存，就会出现"在郑州定位、手动切到驻马店、刷新又跳回郑州"。
 *
 * 所以这里存四个字段：
 *   locationCityId    定位识别到的城市
 *   recommendedCityId 系统推荐的城市
 *   currentCityId     用户当前浏览的城市
 *   selectionSource   当前城市是怎么来的：location / manual / default
 *
 * 四条规则（改这里之前先看一眼）：
 *   1. 定位成功只更新 location 和 recommended；
 *   2. 只有来源是 default 时，定位结果才顺带更新 current；
 *   3. 手动选城只改 current，来源置 manual；
 *   4. 只有用户点"使用推荐城市"时，才把 recommended 写回 current。
 */

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getCities, resolveCity } from '../services/api'
import type { City } from '../services/types'

export type SelectionSource = 'location' | 'manual' | 'default'

const STORAGE_KEY = 'ycyw:city'

/** 城市列表还没拉回来时的兜底，避免首屏拿不到 current */
const FALLBACK: City = {
  id: 1,
  name: '郑州',
  subtitle: '',
  intro: '',
  tags: [],
  center: { lat: 34.7466, lng: 113.6253 },
  enabled: true
}

export const useCityStore = defineStore('city', () => {
  const list = ref<City[]>([])
  const locationCityId = ref<number | null>(null)
  const recommendedCityId = ref<number | null>(null)
  const currentCityId = ref<number | null>(null)
  const selectionSource = ref<SelectionSource>('default')
  const locating = ref(false)
  const ready = ref(false)

  const current = computed(() => list.value.find((c) => c.id === currentCityId.value) ?? list.value[0] ?? FALLBACK)
  const recommended = computed(() => list.value.find((c) => c.id === recommendedCityId.value) ?? null)
  /** 用户手选过，且和定位结果不一样 */
  const overridden = computed(
    () =>
      selectionSource.value === 'manual' &&
      locationCityId.value !== null &&
      currentCityId.value !== locationCityId.value
  )
  const sourceLabel = computed(() => {
    if (selectionSource.value === 'manual') return '手动选择'
    if (selectionSource.value === 'location') return '定位推荐'
    return '默认'
  })

  function persist() {
    try {
      uni.setStorageSync(
        STORAGE_KEY,
        JSON.stringify({ currentCityId: currentCityId.value, selectionSource: selectionSource.value })
      )
    } catch (e) {
      console.warn('[city] 保存城市失败', e)
    }
  }

  /** 拉城市列表并恢复上次选择，App 启动时调一次 */
  async function init() {
    if (ready.value) return
    try {
      list.value = await getCities()
    } catch (e) {
      console.warn('[city] 城市列表拉取失败，先用兜底城市', e)
      list.value = [FALLBACK]
      return
    }

    let saved: { currentCityId: number | null; selectionSource: SelectionSource } | null = null
    try {
      const raw = uni.getStorageSync(STORAGE_KEY)
      saved = raw ? JSON.parse(raw as string) : null
    } catch {
      saved = null
    }

    if (saved && saved.currentCityId !== null && list.value.some((c) => c.id === saved.currentCityId)) {
      currentCityId.value = saved.currentCityId
      selectionSource.value = saved.selectionSource ?? 'default'
    } else {
      currentCityId.value = list.value[0]?.id ?? FALLBACK.id
      selectionSource.value = 'default'
    }
    ready.value = true
  }

  /** 模拟一次定位。真实项目换成 uni.getLocation + 后端解析 */
  async function locateByDevice() {
    if (locating.value) return null
    locating.value = true
    try {
      const res = await resolveCity({ latitude: 34.7466, longitude: 113.6253, coordType: 'gcj02' })
      applyLocation(res.cityId)
      return res
    } finally {
      locating.value = false
    }
  }

  /** 定位成功（或失败，cityId 传 null）后调用 */
  function applyLocation(cityId: number | null) {
    locationCityId.value = cityId
    recommendedCityId.value = cityId
    if (selectionSource.value === 'default' && cityId !== null) {
      currentCityId.value = cityId
      persist()
    }
  }

  function selectManually(cityId: number) {
    currentCityId.value = cityId
    selectionSource.value = 'manual'
    persist()
  }

  function useRecommended() {
    if (recommendedCityId.value === null) return
    currentCityId.value = recommendedCityId.value
    selectionSource.value = 'location'
    persist()
  }

  return {
    list,
    locationCityId,
    recommendedCityId,
    currentCityId,
    selectionSource,
    locating,
    ready,
    current,
    recommended,
    overridden,
    sourceLabel,
    init,
    locateByDevice,
    applyLocation,
    selectManually,
    useRecommended
  }
})
