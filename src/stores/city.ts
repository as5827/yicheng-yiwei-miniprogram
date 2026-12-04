/**
 * 城市上下文。
 *
 * 产品上最容易出错的地方：定位城市、推荐城市、用户正在看的城市，是三件事。
 * 只用一个 currentCity 存，就会出现「在郑州定位、手动切到驻马店、刷新又跳回郑州」。
 *
 * 所以这里存四个字段（对应技术方案 4.3 的 CityContext）：
 *   locationCityId    定位识别到的城市
 *   recommendedCityId 系统推荐的城市
 *   currentCityId     用户当前浏览的城市
 *   selectionSource   当前城市是怎么来的：location / manual / default
 *
 * 四条规则（改这里之前先看一眼）：
 *   1. 定位成功只更新 location 和 recommended；
 *   2. 只有来源是 default 时，定位结果才顺带更新 current；
 *   3. 手动选城只改 current，来源置 manual；
 *   4. 只有用户点「使用推荐城市」时，才把 recommended 写回 current。
 */

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getCities, resolveCity } from '../services/city'
import { setCityPreference } from '../services/user'
import { getCurrentLocation, type LocationStatus } from '../platform/location'
import { storage } from '../platform/storage'
import type { City } from '../services/types'

export type SelectionSource = 'location' | 'manual' | 'default'

/** 定位过程的状态：页面据此决定提示文案，不靠 try/catch 猜 */
export type LocateState = 'idle' | 'locating' | LocationStatus | 'out_of_province'

const STORAGE_KEY = 'city:context'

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
  const locateState = ref<LocateState>('idle')
  const ready = ref(false)

  const current = computed(() => list.value.find((c) => c.id === currentCityId.value) ?? list.value[0] ?? FALLBACK)
  const locationCity = computed(() => list.value.find((c) => c.id === locationCityId.value) ?? null)
  const recommended = computed(() => list.value.find((c) => c.id === recommendedCityId.value) ?? null)
  /** 用户手选过，且和定位结果不一样 */
  const overridden = computed(
    () =>
      selectionSource.value === 'manual' &&
      locationCityId.value !== null &&
      currentCityId.value !== locationCityId.value
  )
  /** 推荐城市和当前城市不同，才值得给「回到推荐城市」入口 */
  const canUseRecommended = computed(
    () => recommended.value !== null && recommended.value.id !== currentCityId.value
  )
  const sourceLabel = computed(() => {
    if (selectionSource.value === 'manual') return '手动选择'
    if (selectionSource.value === 'location') return '定位推荐'
    return '默认'
  })

  function persist() {
    const pref = { currentCityId: currentCityId.value, selectionSource: selectionSource.value }
    storage.set(STORAGE_KEY, pref)
    // 后端落库失败不该影响浏览，静默处理
    setCityPreference(pref).catch(() => undefined)
  }

  /** 拉城市列表并恢复上次选择，页面 onShow 调用，重复调用直接返回 */
  async function init() {
    if (ready.value) return
    try {
      list.value = await getCities()
    } catch (e) {
      console.warn('[city] 城市列表拉取失败，先用兜底城市', e)
      list.value = [FALLBACK]
      ready.value = true
      return
    }

    const saved = storage.get<{ currentCityId: number | null; selectionSource: SelectionSource } | null>(
      STORAGE_KEY,
      null
    )

    if (saved && saved.currentCityId !== null && list.value.some((c) => c.id === saved.currentCityId)) {
      currentCityId.value = saved.currentCityId
      selectionSource.value = saved.selectionSource ?? 'default'
    } else {
      currentCityId.value = list.value[0]?.id ?? FALLBACK.id
      selectionSource.value = 'default'
    }
    ready.value = true
  }

  /** App 冷启动用：没初始化过就初始化一次，不阻塞 */
  function restore() {
    if (!ready.value) void init()
  }

  /**
   * 定位 → 解析城市。
   * 失败分四种，前三种交给页面引导手动选城，第四种静默回退（方案 5.4）。
   */
  async function locate(): Promise<LocateState> {
    if (locateState.value === 'locating') return locateState.value
    locateState.value = 'locating'

    const pos = await getCurrentLocation()
    if (pos.status !== 'ok' || pos.latitude == null || pos.longitude == null) {
      locateState.value = pos.status
      return locateState.value
    }

    try {
      const res = await resolveCity({ latitude: pos.latitude, longitude: pos.longitude, coordType: pos.coordType })
      if (!res.resolved || res.cityId === null) {
        locateState.value = 'out_of_province'
        return locateState.value
      }
      if (!ready.value) await init()
      applyLocation(res.cityId)
      locateState.value = 'ok'
      return locateState.value
    } catch (e) {
      console.warn('[city] 定位解析失败，按不可用处理', e)
      locateState.value = 'unavailable'
      return locateState.value
    }
  }

  /** 定位成功（或失败，cityId 传 null）后调用，只按规则 1、2 改字段 */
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

  /** 设置页「恢复默认」：回到系统默认城市，定位可以重新生效 */
  function resetSelection() {
    currentCityId.value = list.value[0]?.id ?? FALLBACK.id
    selectionSource.value = 'default'
    persist()
  }

  return {
    list,
    locationCityId,
    recommendedCityId,
    currentCityId,
    selectionSource,
    locateState,
    ready,
    current,
    locationCity,
    recommended,
    overridden,
    canUseRecommended,
    sourceLabel,
    init,
    restore,
    locate,
    applyLocation,
    selectManually,
    useRecommended,
    resetSelection
  }
})
