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
import { ref, watch } from 'vue'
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
          <text class="switch__text">切换</text>
          <SIcon name="chevron-right" :size="12" />
        </view>
      </view>
    </view>

    <FolioStrip />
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
        <view class="intro__head">
          <text class="intro__name">{{ city.name }}</text>
          <image class="intro__illo" src="/static/illos/mountain.png" mode="aspectFit" />
        </view>
        <text class="intro__sub">{{ city.subtitle }}</text>
        <text class="intro__text">{{ city.intro }}</text>
        <view class="tags">
          <text v-for="t in city.tags" :key="t" class="tag">{{ t }}</text>
        </view>
      </view>

      <view class="source">
        <SIcon name="pin" :size="12" />
        <text class="source__text">当前城市来源：{{ cityStore.sourceLabel }}</text>
        <text
          v-if="cityStore.canUseRecommended"
          class="source__reset"
          @tap="cityStore.useRecommended()"
        >
          回到 {{ cityStore.recommended?.name }}
        </text>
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
  margin: r(22) $gap-page 0;
  padding: r(16);
  border-radius: $radius-card;
  background: linear-gradient(145deg, #fff8e9 0%, #f3dfbf 100%);
  border: 1px solid #e2c89f;
  box-shadow: $shadow-card;
}
.intro__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.intro__name {
  font-family: $serif;
  font-size: r(24);
  font-weight: 700;
  letter-spacing: r(2);
  color: $ink;
}
.intro__illo {
  width: r(56);
  height: r(56);
  opacity: 1;
  filter: drop-shadow(0 r(3) r(4) rgba(99, 51, 26, 0.15));
}
.intro__sub {
  display: block;
  margin-top: r(-2);
  font-size: r(11.5);
  color: $clay;
  letter-spacing: r(0.5);
}
.intro__text {
  display: block;
  margin-top: r(9);
  font-size: r(12.5);
  line-height: 1.85;
  color: $ink-2;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  margin-top: r(11);
}
.tags .tag {
  margin: 0 r(6) r(6) 0;
}

.source {
  display: flex;
  align-items: center;
  padding: r(10) $gap-page 0;
}
.source__text {
  margin-left: r(4);
  font-size: r(10.5);
  color: $ink-3;
}
.source__reset {
  margin-left: auto;
  font-size: r(10.5);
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
  border: 1px solid rgba(187, 56, 38, 0.28);
  background: $clay;
}
.enter__text {
  margin-right: r(4);
  font-size: r(12);
  color: #fff5df;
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
