<script setup lang="ts">
/**
 * 启动页。
 *
 * 封面选择优先级：
 *   1. 已绑定香牌 → 第一枚绑定香牌的 cityId；
 *   2. 未绑定 → 按日期在四城顺序表里轮换；
 *   3. 不在四城表里 → 回落到驻马店。
 *
 * 一天只展示一次（游客），已登录用户直接进首页。
 */
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { atlas } from '../../services/atlas'
import { USE_MOCK } from '../../services/config'
import { getPlaque, listPlaques } from '../../services/plaque'
import SScroll from '../../components/common/s-scroll.vue'
import { useAppStore } from '../../stores/app'
import { useCityStore } from '../../stores/city'
import { useUserStore } from '../../stores/user'
import { toast } from '../../utils/toast'

interface LaunchCover {
  file: string
  slogan: string
  sub: string
  mark: string
  cityName: string
  plaqueName: string
}

/**
 * 四城 cityId：郑州(1)、驻马店(2) 与现有城市表一致；
 * 洛阳、开封暂未开放导览，按预留序号 3、4 占位，确保启动页封面可独立切换。
 * 同时用 atlas 校验城市确实存在于河南十八城图鉴中。
 */
const CITY_IDS = {
  zhengzhou: 1,
  zhumadian: 2,
  luoyang: 3,
  kaifeng: 4
} as const

function assertInAtlas(name: string) {
  if (!atlas.some((a) => a.name === name)) {
    console.warn(`[launch] 图鉴中未找到城市：${name}`)
  }
}
assertInAtlas('郑州')
assertInAtlas('洛阳')
assertInAtlas('开封')
assertInAtlas('驻马店')

const LAUNCH_COVERS: Record<number, LaunchCover> = {
  [CITY_IDS.zhengzhou]: {
    file: '/static/scent/launch-zhengzhou.jpg',
    slogan: '一鼎商风起中原',
    sub: '商都遗韵 · 方鼎沉香',
    mark: '郑',
    cityName: '郑州',
    plaqueName: '商都'
  },
  [CITY_IDS.luoyang]: {
    file: '/static/scent/launch-luoyang.jpg',
    slogan: '指尖拈得牡丹香',
    sub: '牡丹倾城 · 一城富贵',
    mark: '洛',
    cityName: '洛阳',
    plaqueName: '牡丹'
  },
  [CITY_IDS.kaifeng]: {
    file: '/static/scent/launch-kaifeng.jpg',
    slogan: '一城菊色入秋来',
    sub: '汴京秋深 · 菊黄满城',
    mark: '开',
    cityName: '开封',
    plaqueName: '菊花'
  },
  [CITY_IDS.zhumadian]: {
    file: '/static/scent/launch-zhumadian.jpg',
    slogan: '蝶翼未落香先至',
    sub: '梁祝故里 · 蝶翼成双',
    mark: '驻',
    cityName: '驻马店',
    plaqueName: '梁祝化蝶'
  }
}

const LAUNCH_ORDER = [
  CITY_IDS.zhengzhou,
  CITY_IDS.luoyang,
  CITY_IDS.kaifeng,
  CITY_IDS.zhumadian
]

const SHOWN_KEY = 'launch:shown'
const FALLBACK_CITY_ID = CITY_IDS.zhumadian

const userStore = useUserStore()
const cityStore = useCityStore()
const app = useAppStore()

const ready = ref(false)
const busy = ref(false)
const coverCityId = ref<number>(FALLBACK_CITY_ID)
const plaqueNameOverride = ref('')
let checked = false

const cover = computed<LaunchCover>(
  () => LAUNCH_COVERS[coverCityId.value] ?? LAUNCH_COVERS[FALLBACK_CITY_ID]
)
const captionName = computed(() => plaqueNameOverride.value || cover.value.plaqueName)

function todayStr() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function goHome() {
  uni.reLaunch({ url: '/pages/culture/index' })
}

async function chooseCover() {
  let bound: Awaited<ReturnType<typeof listPlaques>> = []
  try {
    bound = await listPlaques()
  } catch (e) {
    console.warn('[launch] 读取绑定香牌失败', e)
  }

  if (bound.length) {
    const first = bound[0]
    if (LAUNCH_COVERS[first.cityId]) {
      coverCityId.value = first.cityId
      plaqueNameOverride.value = first.name
    } else {
      coverCityId.value = FALLBACK_CITY_ID
      plaqueNameOverride.value = ''
    }
    return
  }

  const idx = Math.floor(Date.now() / 86400000) % LAUNCH_ORDER.length
  coverCityId.value = LAUNCH_ORDER[idx]
  plaqueNameOverride.value = ''
}

function switchCity() {
  const ids = [
    CITY_IDS.zhengzhou,
    CITY_IDS.luoyang,
    CITY_IDS.kaifeng,
    CITY_IDS.zhumadian
  ]
  uni.showActionSheet({
    itemList: ids.map((id) => LAUNCH_COVERS[id].cityName),
    success: (res) => {
      const id = ids[res.tapIndex]
      if (!id || !LAUNCH_COVERS[id]) return
      coverCityId.value = id
      plaqueNameOverride.value = ''
    }
  })
}

function scanPlaque() {
  uni.scanCode({
    success: async (res) => {
      const uid = (res.result || '').trim()
      try {
        if (!uid) throw new Error('empty uid')
        const plaque = await getPlaque(uid)
        const mapped = LAUNCH_COVERS[plaque.cityId] ? plaque.cityId : FALLBACK_CITY_ID
        coverCityId.value = mapped
        plaqueNameOverride.value = mapped === plaque.cityId ? plaque.name : ''
        toast(`已识别：${plaque.cityName} · ${plaque.name}`)
      } catch {
        toast('没识别到这枚牌')
      }
    },
    fail: () => toast('没识别到这枚牌')
  })
}

async function enter(withLogin: boolean) {
  if (busy.value) return
  busy.value = true
  try {
    if (withLogin) await userStore.signIn()
    await cityStore.init()
    cityStore.selectManually(coverCityId.value)
    goHome()
  } finally {
    busy.value = false
  }
}

onShow(async () => {
  if (checked) return
  checked = true
  await userStore.init()

  // Mock 演示身份会在 App 启动时自动登录，不能因此把开屏永远拦掉；
  // 接真实登录后（USE_MOCK=false）才按「已登录直接进首页」跳过。
  if (!USE_MOCK && !userStore.isGuest) {
    goHome()
    return
  }

  const today = todayStr()
  if (uni.getStorageSync(SHOWN_KEY) === today) {
    goHome()
    return
  }

  uni.setStorageSync(SHOWN_KEY, today)
  await chooseCover()
  ready.value = true
})
</script>

<template>
  <view v-if="ready" class="launch">
    <image class="launch__bg" :src="cover.file" mode="aspectFill" />
    <view class="launch__veil" />
    <view class="launch__fade" />

    <view class="launch__seal" :style="{ top: app.system.statusBarHeight + 46 + 'px' }">
      <text class="launch__seal-text">{{ cover.mark }}</text>
    </view>

    <text class="launch__caption">{{ cover.cityName }} · {{ captionName }}</text>
    <SScroll class="launch__scroll" :text="cover.slogan" />

    <view class="launch__bottom">
      <view class="btn btn--primary" @tap="enter(true)">
        <text class="btn__text">登录 / 注册</text>
      </view>
      <view class="btn--ghost" @tap="enter(false)">
        <text class="btn--ghost-text">先随便看看</text>
      </view>
      <text class="launch__foot">NFC 碰牌自动识别 · 或扫描香牌背面二维码</text>
    </view>

    <view class="launch__tools">
      <text class="tool" @tap="scanPlaque">扫香牌</text>
      <text class="tool" @tap="switchCity">切换城市</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.launch {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: $paper;
}
.launch__bg {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 0;
}
.launch__veil {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba($paper, 0.52) 0%,
    rgba($paper, 0.34) 46%,
    rgba($paper, 0.22) 100%
  );
}
.launch__fade {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 32%;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(
    0deg,
    rgba($paper, 0.95) 0%,
    rgba($paper, 0.74) 48%,
    rgba($paper, 0) 100%
  );
}
.launch__seal {
  position: absolute;
  right: r(26);
  z-index: 2;
  width: r(30);
  height: r(30);
  border-radius: r(4);
  background: $clay;
  box-shadow: r(2) r(2) 0 rgba(141, 42, 34, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-3deg);
}
.launch__seal-text {
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  line-height: 1;
  color: $white;
}
.launch__scroll {
  position: absolute;
  left: 50%;
  top: 118px;
  transform: translateX(-50%);
  z-index: 3;
}
.launch__caption {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  top: 92px;
  z-index: 3;
  font-family: $serif;
  font-size: r(11.5);
  letter-spacing: r(2);
  line-height: 1.2;
  color: $ink-2;
  white-space: nowrap;
}
.launch__bottom {
  position: absolute;
  left: $gap-page;
  right: $gap-page;
  bottom: calc(env(safe-area-inset-bottom) + #{r(42)});
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.btn--primary {
  height: r(46);
  border-radius: 999rpx;
  background: $clay;
  box-shadow: 0 r(3) 0 rgba(141, 42, 34, 0.55);
}
.btn__text {
  font-size: r(15);
  font-weight: 700;
  letter-spacing: r(1);
  color: $white;
}
.btn--ghost {
  margin: r(12) 0;
  padding: r(2) r(10);
  text-align: center;
}
.btn--ghost-text {
  font-size: r(12);
  font-family: $serif;
  letter-spacing: r(1);
  color: $ink-2;
}
.launch__foot {
  font-size: r(9);
  line-height: 1.5;
  text-align: center;
  color: $ink-3;
}
.launch__tools {
  position: absolute;
  right: $gap-page;
  bottom: calc(env(safe-area-inset-bottom) + #{r(12)});
  z-index: 3;
  display: flex;
  align-items: center;
}
.tool {
  margin-left: r(14);
  font-size: r(10);
  color: $ink-3;
  text-decoration: underline;
}
</style>
