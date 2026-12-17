<script setup lang="ts">
/**
 * 城市页。
 *
 * 结构：城市简介 → 城之胜（景点）→ 半日路线 → 出口。
 * 三个接口并行发，城市简介不该等景点列表回来才显示。
 *
 * 这里不提供选城弹层，选城是一个独立页面：
 * 定位失败、省外、想换城三种场景共用同一个入口，逻辑只写一遍。
 */
import { computed, ref, watch } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/common/s-icon.vue'
import STabBar from '../../components/common/s-tabbar.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SError from '../../components/common/s-error.vue'
import SEmpty from '../../components/common/s-empty.vue'
import FolioStrip from '../../components/city/folio-strip.vue'
import AttractionCard from '../../components/city/attraction-card.vue'
import RouteCard from '../../components/city/route-card.vue'
import { getAttractions, getCity, getRoutes } from '../../services/city'
import { atlas } from '../../services/atlas'
import type { Attraction, City, CityRoute } from '../../services/types'
import { useAppStore } from '../../stores/app'
import { useCityStore } from '../../stores/city'
import { errorText } from '../../utils/error'

const app = useAppStore()
const cityStore = useCityStore()

const city = ref<City | null>(null)
const attractions = ref<Attraction[]>([])
const routes = ref<CityRoute[]>([])
const loading = ref(true)
const error = ref('')

/** 当前城市在图鉴里的代表色、文化符号与纹样，用来统一结构里的地域识别 */
const folio = computed(() => atlas.find((a) => a.name === city.value?.name) ?? null)

async function load() {
  const id = cityStore.current.id
  loading.value = true
  error.value = ''
  try {
    const [c, spots, lines] = await Promise.all([getCity(id), getAttractions(id), getRoutes(id)])
    city.value = c
    attractions.value = spots
    routes.value = lines
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onShow(async () => {
  await cityStore.init()
  await load()
})

watch(
  () => cityStore.current.id,
  (id, old) => {
    if (old !== undefined && id !== old) load()
  }
)

onPullDownRefresh(async () => {
  await load()
  uni.stopPullDownRefresh()
})

function goSelect() {
  uni.navigateTo({ url: '/pages/city/select' })
}

function openAttraction(id: string) {
  uni.navigateTo({ url: `/pages-sub/city/attraction?id=${id}` })
}

function openRoute(id: string) {
  uni.navigateTo({ url: `/pages-sub/city/route?id=${id}` })
}

function goCulture() {
  uni.reLaunch({ url: '/pages/culture/index' })
}
</script>

<template>
  <view class="page">
    <view class="head" :style="{ paddingTop: app.system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <view class="head__left">
          <text class="head__title">城市导览</text>
          <text class="head__sub">跟着香牌，走进街巷</text>
        </view>
        <view class="switch" @tap="goSelect">
          <text class="switch__text">切换城市</text>
          <SIcon name="chevron-right" :size="12" />
        </view>
      </view>
    </view>

    <FolioStrip highlight-current />
    <view v-if="loading" class="pad">
      <SSkeleton variant="line" :height="120" />
      <view class="gap" />
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else-if="city">
      <!-- 城市简介 -->
      <view class="intro">
        <view
          class="intro__accent"
          :style="folio ? { backgroundColor: folio.color } : {}"
        />
        <view class="intro__head">
          <view class="intro__title">
            <text class="intro__name">{{ city.name }}</text>
            <text class="intro__sub">{{ city.subtitle }}</text>
          </view>
          <view
            class="intro__emblem"
            :style="folio ? { backgroundColor: folio.color } : {}"
          >
            <image
              v-if="folio?.art"
              class="intro__art"
              :src="`/static/scent/${folio.art}.jpg`"
              mode="aspectFill"
            />
            <text v-else class="intro__symbol">{{ folio?.symbol || city.name.slice(0, 1) }}</text>
          </view>
        </view>
        <view v-if="folio" class="intro__symbol-line">
          <text class="intro__symbol-label">城市符号</text>
          <text class="intro__symbol-value">{{ folio.symbol }}</text>
        </view>
        <text class="intro__text">{{ city.intro }}</text>
        <view class="tags">
          <text v-for="t in city.tags" :key="t" class="tag">{{ t }}</text>
        </view>
        <view class="intro__foot">
          <view class="intro__source">
            <SIcon name="pin" :size="12" />
            <text class="intro__source-text">当前城市来源：{{ cityStore.sourceLabel }}</text>
          </view>
          <text
            v-if="cityStore.canUseRecommended"
            class="intro__reset"
            @tap="cityStore.useRecommended()"
          >
            回到 {{ cityStore.recommended?.name }}
          </text>
        </view>
      </view>

      <!-- 城之胜 -->
      <view class="sec">
        <text class="sec__title">城之胜</text>
        <text class="sec__hint">{{ attractions.length }} 处</text>
      </view>
      <SEmpty v-if="!attractions.length" text="这座城市还没有收录景点" hint="换一座城看看" />
      <view v-else class="list">
        <AttractionCard
          v-for="(a, i) in attractions"
          :key="a.id"
          :item="a"
          :index="i + 1"
          @open="openAttraction"
        />
      </view>

      <!-- 半日路线 -->
      <view class="sec">
        <text class="sec__title">城中小路线</text>
        <text class="sec__hint">{{ routes.length }} 条</text>
      </view>
      <SEmpty v-if="!routes.length" text="还没有整理好的路线" hint="先看看景点，自己拼一条" />
      <view v-else class="list">
        <RouteCard v-for="r in routes" :key="r.id" :item="r" @open="openRoute" />
      </view>

      <view class="enter" @tap="goCulture">
        <text class="enter__text">看 {{ city.name }} 的文化内容</text>
      </view>
      <view class="foot">
        <text class="foot__text">景点与路线的开放时间会调整，出发前再确认一次</text>
      </view>
    </block>

    <STabBar current="city" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(92)} + env(safe-area-inset-bottom));
}

.head__inner {
  display: flex;
  align-items: center;
}
.head__left {
  flex: 1;
}
.switch {
  display: flex;
  align-items: center;
  flex: none;
  padding: r(5) r(10);
  border-radius: $radius-pill;
  background: $paper-2;
  border: 1px solid $line;
}
.switch__text {
  margin-right: r(2);
  font-size: r(11);
  color: $ink-2;
}

.pad {
  padding: r(10) $gap-page 0;
}
.gap {
  height: r(10);
}

.intro {
  position: relative;
  margin: r(18) $gap-page 0;
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
  box-shadow: $shadow-card;
  overflow: hidden;
}
.intro__accent {
  height: r(4);
  background: $line;
}
.intro__head {
  display: flex;
  align-items: flex-start;
  padding: r(14) r(15) 0;
}
.intro__title {
  flex: 1;
  min-width: 0;
}
.intro__name {
  display: block;
  font-family: $serif;
  font-size: r(23);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: r(2);
  color: $ink;
}
.intro__sub {
  display: block;
  margin-top: r(4);
  font-size: $fs-note;
  letter-spacing: r(0.5);
  color: $clay;
}
.intro__emblem {
  width: r(62);
  height: r(62);
  flex: none;
  margin-left: r(12);
  border-radius: r(10);
  border: 1px solid $line;
  background: $paper-3;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.intro__art {
  width: 100%;
  height: 100%;
  display: block;
  mix-blend-mode: multiply;
}
.intro__symbol {
  font-family: $serif;
  font-size: r(20);
  font-weight: 700;
  color: $ink;
  line-height: 1;
}
.intro__symbol-line {
  display: flex;
  align-items: center;
  margin: r(12) r(15) 0;
  padding: r(6) r(9);
  border-radius: r(7);
  background: $paper-4;
}
.intro__symbol-label {
  flex: none;
  font-size: $fs-caption;
  letter-spacing: r(0.5);
  color: $ink-3;
}
.intro__symbol-value {
  flex: 1;
  min-width: 0;
  margin-left: r(8);
  font-family: $serif;
  font-size: $fs-note;
  font-weight: 600;
  color: $ink;
  @include clamp(1);
}
.intro__text {
  display: block;
  margin: r(11) r(15) 0;
  font-size: $fs-body;
  line-height: 1.85;
  color: $ink-2;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  margin: r(11) r(15) 0;
}
.tags .tag {
  margin: 0 r(6) r(6) 0;
}
.intro__foot {
  display: flex;
  align-items: center;
  margin-top: r(6);
  padding: r(9) r(15);
  border-top: 1px solid $line-2;
  background: $paper-4;
}
.intro__source {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}
.intro__source-text {
  margin-left: r(4);
  font-size: $fs-caption;
  color: $ink-3;
  @include clamp(1);
}
.intro__reset {
  flex: none;
  margin-left: r(8);
  font-size: $fs-caption;
  color: $clay;
}

.list {
  margin: 0 $gap-page;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}

.enter {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: r(20) $gap-page 0;
  padding: r(11);
  border-radius: $radius-pill;
  border: 1px solid $line;
  background: $paper-2;
}
.enter__text {
  margin-right: r(4);
  font-size: r(12);
  color: $ink;
}

.foot {
  padding: r(12) $gap-page 0;
  display: flex;
  justify-content: center;
}
.foot__text {
  font-size: r(10);
  color: $ink-3;
}
</style>
