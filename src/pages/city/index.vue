<script setup lang="ts">
/**
 * 城市导览。
 *
 * 结构：城市切换 → 城市简介 → 城之胜（景点）→ 半日路线。
 * 切换城市只改 city store，然后重新拉景点；列表数据来自 getCitySpots(cityId)。
 *
 * 注意：这里切换城市用的是 selectManually，会写进 selectionSource = 'manual'，
 * 之后定位就不会再覆盖用户的选择了（规则在 stores/city.ts 顶部写着）。
 */
import { ref, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/s-icon.vue'
import STabBar from '../../components/s-tabbar.vue'
import SSkeleton from '../../components/s-skeleton.vue'
import SError from '../../components/s-error.vue'
import { getCitySpots } from '../../services/api'
import type { Attraction, CityRoute } from '../../services/types'
import { useCityStore } from '../../stores/city'
import { system } from '../../utils/system'

const cityStore = useCityStore()

const attractions = ref<Attraction[]>([])
const route = ref<CityRoute | null>(null)
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await getCitySpots(cityStore.current.id)
    attractions.value = res.attractions
    route.value = res.route
  } catch (e) {
    error.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    loading.value = false
  }
}

onShow(async () => {
  await cityStore.init()
  await load()
})

// 城市变了就重拉，不用手动调
watch(() => cityStore.current.id, load)

function pick(id: number) {
  cityStore.selectManually(id)
}

function goHome() {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<template>
  <view class="page">
    <view class="head" :style="{ paddingTop: system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <text class="head__title">城市导览</text>
        <text class="head__sub">选一座城，按它自己的节奏走</text>
      </view>
    </view>

    <!-- 城市切换 -->
    <scroll-view class="cities" scroll-x :show-scrollbar="false">
      <view class="cities__row">
        <view
          v-for="c in cityStore.list"
          :key="c.id"
          class="pit"
          :class="{ on: c.id === cityStore.current.id }"
          @tap="pick(c.id)"
        >
          <text class="pit__text">{{ c.name }}</text>
        </view>
      </view>
    </scroll-view>

    <view class="source">
      <SIcon name="pin" :size="12" />
      <text class="source__text">当前城市来源：{{ cityStore.sourceLabel }}</text>
      <text v-if="cityStore.overridden" class="source__reset" @tap="cityStore.useRecommended()">
        回到定位城市
      </text>
    </view>

    <!-- 城市简介 -->
    <view class="intro">
      <view class="intro__head">
        <text class="intro__name">{{ cityStore.current.name }}</text>
        <image class="intro__illo" src="/static/illos/mountain.png" mode="aspectFit" />
      </view>
      <text class="intro__sub">{{ cityStore.current.subtitle }}</text>
      <text class="intro__text">{{ cityStore.current.intro }}</text>
      <view class="tags">
        <text v-for="t in cityStore.current.tags" :key="t" class="tag">{{ t }}</text>
      </view>
    </view>

    <!-- 城之胜 -->
    <view class="sec">
      <text class="sec__title">城之胜</text>
      <text class="sec__hint">{{ attractions.length }} 处</text>
    </view>

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>
    <SError v-else-if="error" :message="error" @retry="load" />
    <view v-else class="spots">
      <view v-for="(a, i) in attractions" :key="a.id" class="spot">
        <view class="spot__idx">
          <text class="spot__idx-text">{{ i + 1 }}</text>
        </view>
        <view class="spot__body">
          <text class="spot__name">{{ a.name }}</text>
          <text class="spot__brief">{{ a.brief }}</text>
          <text class="spot__meta">{{ a.area }} · {{ a.suggest }}</text>
        </view>
        <view class="spot__illo" :class="`tone-${a.tone}`">
          <image class="spot__img" :src="`/static/illos/${a.illo}.png`" mode="aspectFit" />
        </view>
      </view>
    </view>

    <!-- 半日路线 -->
    <block v-if="route">
      <view class="sec">
        <text class="sec__title">{{ route.title }}</text>
        <text class="sec__hint">{{ route.duration }}</text>
      </view>
      <view class="route">
        <view v-for="(s, i) in route.stops" :key="i" class="stop">
          <view class="stop__line">
            <view class="stop__dot" />
            <view v-if="i < route.stops.length - 1" class="stop__bar" />
          </view>
          <view class="stop__body">
            <text class="stop__time">{{ s.time }}</text>
            <text class="stop__name">{{ s.name }}</text>
            <text class="stop__note">{{ s.note }}</text>
          </view>
        </view>
      </view>
    </block>

    <!-- 入口 -->
    <view class="enter" @tap="goHome">
      <text class="enter__text">回首页看 {{ cityStore.current.name }} 的文化内容</text>
      <SIcon name="chevron-right" :size="14" />
    </view>

    <STabBar current="city" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(70);
}

.head {
  background: $paper;
}
.head__inner {
  padding: r(8) r(18) r(10);
}
.head__title {
  font-family: $serif;
  font-size: r(22);
  font-weight: 700;
  letter-spacing: r(1);
  color: $ink;
}
.head__sub {
  display: block;
  margin-top: r(2);
  font-size: r(11.5);
  color: $ink-3;
}

/* 城市切换 */
.cities {
  white-space: nowrap;
  margin-top: r(4);
}
.cities__row {
  display: inline-flex;
  padding: 0 r(18);
}
.pit {
  flex: none;
  white-space: nowrap;
  margin-right: r(8);
  padding: r(7) r(16);
  border-radius: r(999);
  background: $paper-2;
  border: 1px solid $line;
}
.pit.on {
  background: $clay;
  border-color: $clay;
}
.pit__text {
  font-size: r(13);
  color: $ink-2;
}
.pit.on .pit__text {
  color: #fff;
  font-weight: 600;
}

.source {
  display: flex;
  align-items: center;
  padding: r(10) r(18) 0;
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

/* 城市简介 */
.intro {
  margin: r(10) r(18) 0;
  padding: r(16);
  border-radius: r(16);
  background: $paper-2;
  border: 1px solid $line;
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
  opacity: 0.9;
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
.tag {
  margin: r(0) r(6) r(6) 0;
  padding: r(3) r(9);
  border-radius: r(6);
  background: $paper-3;
  font-size: r(10.5);
  color: $ink-2;
}

/* 城之胜 */
.pad {
  padding: 0 r(18);
}
.spots {
  margin: 0 r(18);
  border-radius: r(16);
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}
.spot {
  display: flex;
  align-items: flex-start;
  padding: r(13) r(12);
  border-bottom: 1px solid $line-2;
}
.spot:last-child {
  border-bottom: none;
}
.spot__idx {
  margin-top: r(3);
  width: r(22);
  height: r(22);
  border-radius: 50%;
  background: $paper-3;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.spot__idx-text {
  font-family: $serif;
  font-size: r(11);
  color: $ink-2;
}
.spot__body {
  flex: 1;
  margin-left: r(10);
  display: flex;
  flex-direction: column;
}
.spot__name {
  font-family: $serif;
  font-size: r(14.5);
  font-weight: 600;
  color: $ink;
}
.spot__brief {
  margin-top: r(3);
  font-size: r(11);
  line-height: 1.5;
  color: $ink-2;
  @include clamp(2);
}
.spot__meta {
  margin-top: r(4);
  font-size: r(10);
  color: $ink-3;
}
.spot__illo {
  width: r(52);
  height: r(52);
  border-radius: r(10);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-left: r(10);
}
.spot__img {
  width: r(40);
  height: r(40);
}

/* 半日路线 */
.route {
  margin: 0 r(18);
  padding: r(14) r(12) r(4);
  border-radius: r(16);
  background: $paper-2;
  border: 1px solid $line;
}
.stop {
  display: flex;
}
.stop__line {
  width: r(20);
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: none;
}
.stop__dot {
  width: r(7);
  height: r(7);
  border-radius: 50%;
  background: $clay;
  margin-top: r(6);
}
.stop__bar {
  flex: 1;
  width: 1px;
  background: $line;
  margin: r(3) 0;
}
.stop__body {
  flex: 1;
  padding: 0 0 r(16) r(6);
}
.stop__time {
  font-size: r(10);
  color: $clay;
  letter-spacing: r(0.6);
}
.stop__name {
  display: block;
  margin-top: r(1);
  font-family: $serif;
  font-size: r(13.5);
  font-weight: 600;
  color: $ink;
}
.stop__note {
  display: block;
  margin-top: r(2);
  font-size: r(11);
  line-height: 1.5;
  color: $ink-2;
}

/* 底部入口 */
.enter {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: r(20) r(18) r(8);
  padding: r(11);
  border-radius: r(999);
  border: 1px dashed $line;
}
.enter__text {
  font-size: r(12);
  color: $ink-2;
  margin-right: r(4);
}

.tone-clay {
  background: $clay-soft;
}
.tone-celadon {
  background: $celadon-soft;
}
.tone-ochre {
  background: $ochre-soft;
}
.tone-plum {
  background: $plum-soft;
}
.tone-paper {
  background: $paper-3;
}
</style>
