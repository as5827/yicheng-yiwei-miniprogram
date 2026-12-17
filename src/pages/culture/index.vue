<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/common/s-icon.vue'
import STabBar from '../../components/common/s-tabbar.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SError from '../../components/common/s-error.vue'
import CultureCard from '../../components/culture/culture-card.vue'
import CategoryTabs from '../../components/culture/category-tabs.vue'
import { getHome } from '../../services/culture'
import StoryAudio from '../../components/plaque/story-audio.vue'
import SScroll from '../../components/common/s-scroll.vue'
import SCloud from '../../components/common/s-cloud.vue'
import { listCatalog } from '../../services/plaque'
import type { ArticleListItem, Category, IncensePlaque } from '../../services/types'
import { useAppStore } from '../../stores/app'
import { useCityStore } from '../../stores/city'
import { errorText } from '../../utils/error'

const app = useAppStore()
const cityStore = useCityStore()

const categories = ref<Category[]>([])
const featured = ref<ArticleListItem | null>(null)
const list = ref<ArticleListItem[]>([])
const spotlight = ref<IncensePlaque>()
async function loadSpotlight() {
  try {
    const items = await listCatalog()
    spotlight.value = items.find((p) => p.cover && p.narration) ?? items.find((p) => p.cover)
  } catch {
    spotlight.value = undefined
  }
}
const activeCategory = ref('all')
const loading = ref(true)
const error = ref('')

/** 分类筛选在前端做：首页一次已经把当前城市的全量列表拿回来了 */
const filtered = computed(() =>
  activeCategory.value === 'all'
    ? list.value
    : list.value.filter((a) => a.categoryId === activeCategory.value)
)
const rest = computed(() =>
  activeCategory.value === 'all'
    ? filtered.value.filter((a) => a.id !== featured.value?.id)
    : filtered.value
)

const locateHint = computed(() => {
  const state = cityStore.locateState
  if (state === 'denied') return '没拿到定位权限，可手动选城'
  if (state === 'out_of_province') return '你不在河南省内，先看看河南的内容'
  return ''
})

/** 首页轮播用的四城底图，文案沿用启动页四城题词，不新造句子 */
interface BannerItem {
  key: string
  file: string
  mark: string
  cityName: string
  scent: string
  plaqueName: string
  line: string
  narration: string
}
/** 四张轮播共用同一段旁白 */
const BANNER_NARRATION = '/static/scent/butterfly.mp3'

const BASE_BANNERS: BannerItem[] = [
  {
    key: 'zhengzhou',
    file: '/static/scent/banner-zhengzhou.jpg',
    mark: '郑',
    cityName: '郑州',
    scent: '沉香',
    plaqueName: '商都',
    line: '商都遗韵 · 方鼎沉香',
    narration: BANNER_NARRATION
  },
  {
    key: 'luoyang',
    file: '/static/scent/banner-luoyang.jpg',
    mark: '洛',
    cityName: '洛阳',
    scent: '牡丹香',
    plaqueName: '牡丹',
    line: '牡丹倾城 · 一城富贵',
    narration: BANNER_NARRATION
  },
  {
    key: 'kaifeng',
    file: '/static/scent/banner-kaifeng.jpg',
    mark: '开',
    cityName: '开封',
    scent: '菊花香',
    plaqueName: '菊花',
    line: '汴京秋深 · 菊黄满城',
    narration: BANNER_NARRATION
  },
  {
    key: 'zhumadian',
    file: '/static/scent/banner-zhumadian.jpg',
    mark: '驻',
    cityName: '驻马店',
    scent: '蝴蝶兰香',
    plaqueName: '梁祝化蝶',
    line: '梁祝故里 · 蝶翼成双',
    narration: BANNER_NARRATION
  }
]

/** 有真实香牌数据的城，补上详情跳转 */
const banners = computed(() =>
  BASE_BANNERS.map((b) => {
    const hit = spotlight.value && spotlight.value.cityName === b.cityName ? spotlight.value : undefined
    return { ...b, uid: hit?.uid }
  })
)

const bannerIdx = ref(0)
const swKey = ref(0)
/** 旁白播放期间锁住自动轮播，避免听到一半被切走 */
const autoPlay = ref(true)
let bannerAligned = false

function onBannerChange(e: any) {
  bannerIdx.value = Number(e?.detail?.current ?? 0)
}

function onAudioState(playing: boolean) {
  const next = !playing
  if (next === autoPlay.value) return
  autoPlay.value = next
  // H5 端 swiper 初始化后不认新的 autoplay，换 key 重建一次才生效；
  // 播放器已经挂在 swiper 外面，重建不会打断音频
  swKey.value++
}

const audioRef = ref<{ pause: () => void } | null>(null)

/**
 * 手动点圆点：H5 端 swiper 的 current 变更不总是驱动滑动，
 * 换 key 让 swiper 以目标 current 重新挂载，最稳。
 */
function pickBanner(i: number) {
  if (i === bannerIdx.value) return
  audioRef.value?.pause()
  bannerIdx.value = i
  swKey.value++
}

/** 左右箭头：循环往前/往后一张。H5 端 tap 可能重复派发，加锁避免一次点两格 */
let stepLockAt = 0
function stepBanner(dir: number) {
  const n = banners.value.length
  if (n < 2) return
  const now = Date.now()
  if (now - stepLockAt < 520) return
  stepLockAt = now
  audioRef.value?.pause()
  bannerIdx.value = (bannerIdx.value + dir + n) % n
  swKey.value++
}

function openBanner(b: { uid?: string }) {
  if (b.uid) go('/pages-sub/plaque/detail?uid=' + encodeURIComponent(b.uid))
  else go('/pages-sub/plaque/catalog')
}

let request = 0
async function load() {
  const serial = ++request
  loading.value = true
  error.value = ''
  try {
    const data = await getHome(cityStore.current.id)
    if (serial !== request) return
    categories.value = data.categories
    featured.value = data.featured
    list.value = data.list.list
  } catch (e) {
    if (serial === request) error.value = errorText(e)
  } finally {
    if (serial === request) loading.value = false
  }
}

onShow(async () => {
  void loadSpotlight()
  await cityStore.init()
  // 首次进首页时，让轮播停在与当前城对应的那张
  if (!bannerAligned) {
    const i = BASE_BANNERS.findIndex((b) => b.cityName === cityStore.current.name)
    if (i >= 0) bannerIdx.value = i
    bannerAligned = true
  }
  // 只在「还没定位过」时定位一次，避免每次回首页都弹系统授权
  if (cityStore.selectionSource === 'default' && cityStore.locateState === 'idle') {
    void cityStore.locate()
  }
  await load()
})

// 定位成功或手动选城都会改 current，跟着重拉，不用页面手动调
watch(
  () => cityStore.current.id,
  (id, old) => {
    if (old !== undefined && id !== old) load()
  }
)

onPullDownRefresh(async () => {
  await Promise.all([load(), loadSpotlight()])
  uni.stopPullDownRefresh()
})

function openArticle(id: string) {
  uni.navigateTo({ url: `/pages-sub/culture/detail?id=${id}` })
}

function goSelect() {
  uni.navigateTo({ url: '/pages/city/select' })
}

/** 十八城是自绘 tab 页，只能 reLaunch 过去 */
function goCity() {
  uni.reLaunch({ url: '/pages/city/index' })
}

const month = new Date().getMonth()
const seasonIdx = Math.floor(((month + 1) % 12) / 3)
const season = ['winter', 'spring', 'summer', 'autumn'][seasonIdx]
const seasonLabel = ['冬藏', '春生', '夏长', '秋收'][seasonIdx]
function go(url: string) {
  uni.navigateTo({ url })
}
</script>
<template>
  <view class="page">
    <view class="mast" :style="{ paddingTop: app.system.statusBarHeight + 'px' }">
      <view class="brand"><text class="logo">一城一味</text><text class="seal">非遗</text></view>
      <view class="city" @tap="go('/pages-sub/plaque/list')"
        ><text>我的香牌</text><SIcon name="chevron-right" :size="14"
      /></view>
    </view>
    <view class="hero">
      <swiper
        :key="swKey"
        class="cover"
        :current="bannerIdx"
        circular
        :autoplay="autoPlay"
        :interval="5200"
        :duration="480"
        @change="onBannerChange"
      >
        <swiper-item v-for="b in banners" :key="b.key">
          <view class="slide" :class="'season-' + season" @tap="openBanner(b)">
            <image class="cover__photo" :src="b.file" mode="aspectFill" />
            <view class="cover__wash" />
            <view class="shade" />
            <view class="cover__stamp">
              <text class="cover__stamp-text">{{ b.mark }}</text>
            </view>
            <SScroll class="cover__scroll" :text="b.plaqueName" />
            <view class="copy">
              <view class="kicker"
                ><view class="rule" /><text>{{ seasonLabel }}选香　·　本期香牌</text></view
              >
              <view class="cover__meta">
                <text class="cover__city">{{ b.cityName }}</text>
                <text class="cover__sep">·</text>
                <text class="cover__scent">{{ b.scent }}</text>
              </view>
              <text class="cover__meaning">{{ b.line }}</text>
              <text class="story-link">看香牌详情　→</text>
            </view>
          </view>
        </swiper-item>
      </swiper>
      <view class="audio" @tap.stop>
        <StoryAudio
          ref="audioRef"
          :src="banners[bannerIdx]?.narration || BANNER_NARRATION"
          @state="onAudioState"
        />
      </view>
      <view class="arrow arrow--prev" @tap.stop="stepBanner(-1)">
        <view class="arrow__chev" />
      </view>
      <view class="arrow arrow--next" @tap.stop="stepBanner(1)">
        <view class="arrow__chev" />
      </view>
      <view class="dots">
        <view
          class="dot"
          v-for="(b, i) in banners"
          :key="b.key"
          :class="{ 'dot--on': i === bannerIdx }"
          @tap="pickBanner(i)"
        />
      </view>
    </view>
    <view class="entries">
      <view class="entry" @tap="go('/pages-sub/plaque/list')">
        <view class="entry__disc"><image class="entry__img" src="/static/illos/vessel.png" mode="aspectFit" /></view>
        <text class="entry__label">香牌</text>
      </view>
      <view class="entry" @tap="goCity">
        <view class="entry__disc entry__disc--alt"><image class="entry__img" src="/static/illos/tower.png" mode="aspectFit" /></view>
        <text class="entry__label">十八城</text>
      </view>
      <view class="entry" @tap="go('/pages-sub/plaque/catalog')">
        <view class="entry__disc"><image class="entry__img" src="/static/illos/grain.png" mode="aspectFit" /></view>
        <text class="entry__label">香材</text>
      </view>
      <view class="entry" @tap="go('/pages-sub/plaque/catalog?craft=1')">
        <view class="entry__disc entry__disc--alt"><image class="entry__img" src="/static/illos/gate.png" mode="aspectFit" /></view>
        <text class="entry__label">手艺</text>
      </view>
    </view>
    <SCloud />
    <view class="essay" @tap="go('/pages-sub/plaque/catalog?craft=1')">
      <image class="essay__art" src="/static/scent/mugwort.jpg" mode="aspectFill" />
      <view class="essay__copy">
        <text class="essay__cap">耿氏制香　／　手艺小记</text>
        <text class="essay__title">一撮香粉，怎样变成蝶翼？</text>
        <text class="essay__link">看制香四步　→</text>
      </view>
    </view>
    <view class="section"
      ><text class="section__title">{{ cityStore.current.name }}风物志</text
      ><text class="switch" @tap="goSelect">切换城市　→</text></view
    >
    <view v-if="locateHint" class="hint">
      <text class="hint__text">{{ locateHint }}</text>
      <text class="hint__action" @tap="goSelect">去选城</text>
    </view>
    <view v-else-if="cityStore.overridden" class="hint">
      <text class="hint__text">你手动选了 {{ cityStore.current.name }}</text>
      <text class="hint__action" @tap="cityStore.useRecommended()">
        回到 {{ cityStore.recommended?.name }}
      </text>
    </view>

    <CategoryTabs v-model="activeCategory" :list="categories" />

    <view v-if="loading" class="pad">
      <SSkeleton variant="line" :height="150" />
      <view class="gap" />
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else>
      <CultureCard
        v-if="activeCategory === 'all' && featured"
        :item="featured"
        variant="feature"
        @open="openArticle"
      />

      <SEmpty
        v-if="!filtered.length"
        text="这个分类下还没有内容"
        hint="换个分类，或者下拉刷新试试"
      />
      <view v-else-if="rest.length" class="list">
        <CultureCard v-for="a in rest" :key="a.id" :item="a" variant="row" @open="openArticle" />
      </view>

      <view class="more" @tap="goSelect">
        <text class="more__text">换一座城看看</text>
        <SIcon name="chevron-right" :size="13" />
      </view>
    </block>

    <STabBar current="culture" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(90)} + env(safe-area-inset-bottom));
}
.mast,
.brand,
.city,
.kicker,
.section,
.more,
.hint {
  display: flex;
  align-items: center;
}
.mast,
.section {
  justify-content: space-between;
  padding: 0 $gap-page;
}
.mast {
  min-height: r(58);
  box-sizing: content-box;
}
/* #ifndef H5 */
.mast {
  padding-right: 104px;
}
@media (max-width: 360px) {
  .mast .logo {
    font-size: r(23);
  }
  .mast .city {
    font-size: r(12);
  }
}
/* #endif */
.logo {
  font-family: $serif;
  color: $ink;
  font-size: r(24);
  font-weight: 700;
  letter-spacing: r(1);
}
.seal {
  color: $paper-2;
  background: $clay;
  border: 1px solid $ink;
  border-radius: r(3);
  font-size: r(11);
  margin-left: r(5);
  font-family: $serif;
  font-weight: 700;
  line-height: 1.3;
  padding: r(1) r(3);
  transform: rotate(-4deg);
  box-shadow: r(1.5) r(1.5) 0 rgba(141, 42, 34, 0.4);
}
.city {
  gap: r(4);
  height: r(44);
  font-size: r(13);
}
.hero {
  position: relative;
}
.cover {
  height: r(330);
  position: relative;
  overflow: hidden;
  background: $ink-2;
  color: $ink-inverse;
}
.slide {
  position: relative;
  height: 100%;
  overflow: hidden;
}
.arrow {
  position: absolute;
  top: 50%;
  margin-top: r(-26);
  width: r(52);
  height: r(52);
  border-radius: 50%;
  background: rgba($ink, 0.34);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 4;
}
.arrow--prev {
  left: r(10);
}
.arrow--next {
  right: r(10);
}
.arrow__chev {
  width: r(9);
  height: r(9);
  border-top: r(1.7) solid rgba($paper, 0.94);
  border-right: r(1.7) solid rgba($paper, 0.94);
}
.arrow--next .arrow__chev {
  transform: rotate(45deg);
  margin-left: r(-2);
}
.arrow--prev .arrow__chev {
  transform: rotate(-135deg);
  margin-right: r(-2);
}
.dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  height: r(24);
  background: $paper;
}
.dot {
  padding: r(10) r(4);
  box-sizing: content-box;
  display: flex;
  align-items: center;
}
.dot::before {
  content: '';
  display: block;
  width: r(4);
  height: r(4);
  border-radius: r(2);
  background: rgba($ink-3, 0.32);
  transition: width 0.25s ease, background 0.25s ease;
}
.dot--on::before {
  width: r(15);
  background: $clay;
}
.season-spring .kicker {
  color: $paper;
}
.season-summer .kicker {
  color: $paper;
}
.season-autumn .kicker {
  color: $paper;
}
.cover__photo {
  width: 102%;
  height: 102%;
  margin: -1%;
  display: block;
}
.cover__wash {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  left: 0;
  background: linear-gradient(
    180deg,
    rgba($paper, 0.5) 0%,
    rgba($paper, 0.34) 42%,
    rgba($paper, 0.12) 68%,
    rgba($paper, 0) 100%
  );
}
.shade {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  left: 0;
  background: linear-gradient(
    0deg,
    rgba($ink, 0.9) 0%,
    rgba($ink, 0.68) 22%,
    rgba($ink, 0.36) 48%,
    transparent 70%
  );
}
.cover__stamp {
  position: absolute;
  right: r(18);
  bottom: r(14);
  width: r(34);
  height: r(34);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: r(4);
  background: $clay;
  border: 1px solid rgba(255, 253, 248, 0.35);
  transform: rotate(-3deg);
}
.cover__stamp-text {
  font-family: $serif;
  font-size: r(20);
  font-weight: 700;
  color: $ink-inverse;
  line-height: 1;
}
.cover__scroll {
  position: absolute;
  right: r(21);
  top: r(28);
  z-index: 3;
}
.copy {
  position: absolute;
  bottom: r(20);
  left: r(21);
  right: r(96);
}
.kicker {
  font-size: $fs-caption;
  color: $paper;
  letter-spacing: r(1.4);
}
.rule {
  height: 1px;
  width: r(20);
  background: $paper;
  margin-right: r(8);
}
.cover__meta {
  display: flex;
  align-items: center;
  font-size: r(12);
  letter-spacing: r(0.6);
  color: $paper;
}
.cover__sep {
  margin: 0 r(6);
  opacity: 0.65;
}
.cover__meaning {
  display: block;
  margin-top: r(6);
  font-size: r(11.5);
  line-height: 1.6;
  color: rgba(255, 249, 239, 0.82);
  @include clamp(2);
}
.story-link {
  display: inline-block;
  margin-top: r(9);
  padding-bottom: r(2);
  font-size: r(12.5);
  font-weight: 600;
  letter-spacing: r(0.7);
  color: $paper;
  border-bottom: 1px solid rgba(255, 249, 239, 0.6);
}
.audio {
  position: absolute;
  left: r(18);
  top: r(15);
  z-index: 5;
}
/* 圆形工笔入口：敦煌首页那种功能行 */
.entries {
  display: flex;
  padding: r(22) $gap-page r(6);
}
.entry {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: r(6);
}
.entry__disc {
  width: r(48);
  height: r(48);
  border-radius: 50%;
  background: $ochre-soft;
  border: 1px solid rgba($ochre, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
}
.entry__disc--alt {
  background: $celadon-soft;
  border-color: rgba($celadon, 0.32);
}
.entry__img {
  width: r(28);
  height: r(28);
}
.entry__label {
  font-family: $serif;
  font-size: r(11);
  letter-spacing: r(0.5);
  color: $ink-2;
}
.essay {
  position: relative;
  overflow: hidden;
  margin: r(4) $gap-page 0;
  background: $paper-2;
  border: 1px solid $line;
  border-radius: $radius-card;
  box-shadow: $shadow-card;
}
.essay__art {
  position: absolute;
  right: r(-13);
  bottom: r(-16);
  height: r(142);
  width: r(130);
  opacity: 0.5;
  transform: rotate(-8deg);
}
.essay__copy {
  position: relative;
  padding: r(16);
  color: $ink;
}
.essay__cap,
.essay__link {
  display: block;
  font-size: $fs-caption;
  letter-spacing: r(1);
}
.essay__cap {
  color: $clay;
}
.essay__title {
  font-family: $serif;
  display: block;
  font-size: r(17.5);
  font-weight: bold;
  color: $ink;
  margin: r(5) 0 r(9);
}
.essay__link {
  font-weight: 600;
  color: $clay;
}
.section {
  margin-top: r(24);
}
.section__title {
  font-size: r(20);
  font-family: $serif;
  font-weight: 700;
  letter-spacing: r(0.5);
}
.switch,
.hint__action {
  color: $clay;
  font-size: r(12);
}
.hint {
  margin: r(7) $gap-page 0;
  justify-content: space-between;
  font-size: r(12);
  color: $ink-2;
}
.pad {
  padding: $gap-page;
}
.gap {
  height: r(10);
}
.list {
  margin-top: r(14);
}
.more {
  justify-content: center;
  padding: r(18);
  color: $clay;
}
</style>
