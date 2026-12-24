<script setup lang="ts">
/**
 * 香文化页（首页）。
 *
 * 结构：四城轮播 → 三个圆形入口（香文化历史 / 香方 / 制香科普）→ 固定更新帖子列表。
 * 帖子是省级通用内容，不按当前城市收窄；轮播仍跟随当前城市。
 */
import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/common/s-icon.vue'
import STabBar from '../../components/common/s-tabbar.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import CultureCard from '../../components/culture/culture-card.vue'
import StoryAudio from '../../components/plaque/story-audio.vue'
import SScroll from '../../components/common/s-scroll.vue'
import SCloud from '../../components/common/s-cloud.vue'
import { listCatalog } from '../../services/plaque'
import { getHomePosts } from '../../services/culture'
import type { ArticleListItem, IncensePlaque } from '../../services/types'
import { useAppStore } from '../../stores/app'
import { useCityStore } from '../../stores/city'

const app = useAppStore()
const cityStore = useCityStore()

const spotlight = ref<IncensePlaque>()
async function loadSpotlight() {
  try {
    const items = await listCatalog()
    spotlight.value = items.find((p) => p.cover && p.narration) ?? items.find((p) => p.cover)
  } catch {
    spotlight.value = undefined
  }
}

/** 固定更新帖子：省级通用，按时间倒序 */
const posts = ref<ArticleListItem[]>([])
const loadingPosts = ref(true)

async function loadPosts() {
  loadingPosts.value = true
  try {
    posts.value = await getHomePosts()
  } catch {
    posts.value = []
  } finally {
    loadingPosts.value = false
  }
}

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
  await loadPosts()
})

onPullDownRefresh(async () => {
  await Promise.all([loadPosts(), loadSpotlight()])
  uni.stopPullDownRefresh()
})

function openArticle(id: string) {
  uni.navigateTo({ url: `/pages-sub/culture/detail?id=${id}` })
}

function goMore() {
  uni.navigateTo({ url: '/pages-sub/culture/list' })
}

const month = new Date().getMonth()
const seasonIdx = Math.floor(((month + 1) % 12) / 3)
const season = ['winter', 'spring', 'summer', 'autumn'][seasonIdx]
const seasonLabel = ['冬藏', '春生', '夏长', '秋收'][seasonIdx]
function go(url: string) {
  uni.navigateTo({ url })
}

/** 三个圆形入口：历史 / 香方 / 手艺，现阶段分别顶替香牌页、香材页、手艺页 */
const entries = [
  { label: '香文化历史', icon: 'vessel', alt: false, path: '/pages-sub/topic/index?type=history' },
  { label: '香方', icon: 'grain', alt: true, path: '/pages-sub/topic/index?type=formula' },
  { label: '制香科普', icon: 'gate', alt: false, path: '/pages-sub/topic/index?type=craft' }
]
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
      <view class="entry" v-for="e in entries" :key="e.label" @tap="go(e.path)">
        <view class="entry__disc" :class="{ 'entry__disc--alt': e.alt }">
          <image class="entry__img" :src="`/static/illos/${e.icon}.png`" mode="aspectFit" />
        </view>
        <text class="entry__label">{{ e.label }}</text>
      </view>
    </view>

    <SCloud />
    <view class="section">
      <text class="section__title">香文化 · 最新</text>
    </view>

    <view v-if="loadingPosts" class="pad">
      <SSkeleton variant="line" :height="150" />
      <view class="gap" />
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SEmpty v-else-if="!posts.length" text="这里还没有更新帖子" hint="下拉刷新试试" />

    <view v-else class="list">
      <CultureCard v-for="a in posts" :key="a.id" :item="a" variant="row" @open="openArticle" />
    </view>

    <view v-if="posts.length" class="more" @tap="goMore">
      <text class="more__text">查看更多</text>
      <SIcon name="chevron-right" :size="13" />
    </view>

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
.section {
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
/* 圆形工笔入口：三枚一排 */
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
.section {
  margin-top: r(6);
}
.section__title {
  font-size: r(20);
  font-family: $serif;
  font-weight: 700;
  letter-spacing: r(0.5);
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
  display: flex;
  align-items: center;
  justify-content: center;
  gap: r(3);
  margin-top: r(16);
}
.more__text {
  font-size: r(12);
  color: $celadon;
  font-weight: 600;
  letter-spacing: r(0.5);
}
</style>
