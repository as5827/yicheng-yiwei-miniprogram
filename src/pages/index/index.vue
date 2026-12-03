<script setup lang="ts">
/**
 * 首页。
 *
 * 页面只做三件事：拿数据、管加载/空/错三种状态、跳转。
 * 业务规则都在 store 和 services 里，这里尽量不写判断。
 *
 * 数据来源：
 *   getOverview(cityId)  顶部三个统计
 *   getCategories()      横向分类
 *   getCultures({...})   城中事列表
 */
import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/s-icon.vue'
import STabBar from '../../components/s-tabbar.vue'
import SSkeleton from '../../components/s-skeleton.vue'
import SEmpty from '../../components/s-empty.vue'
import SError from '../../components/s-error.vue'
import { getCategories, getCultures, getOverview } from '../../services/api'
import type { ArticleListItem, Category } from '../../services/types'
import { useCityStore } from '../../stores/city'
import { system } from '../../utils/system'

const cityStore = useCityStore()

const categories = ref<Category[]>([])
const activeCategory = ref('all')
const list = ref<ArticleListItem[]>([])
const overview = ref<{ articles: number; attractions: number; routes: number } | null>(null)

const loading = ref(true)
const error = ref('')

/** 今日一味：优先取省级通用内容，没有就退而取列表第一条 */
const featured = computed(() => list.value.find((a) => a.cityId === null) ?? list.value[0] ?? null)
const rest = computed(() => list.value.filter((a) => a.id !== featured.value?.id))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const cityId = cityStore.current.id
    const [cats, page, ov] = await Promise.all([
      getCategories(),
      getCultures({
        cityId,
        categoryId: activeCategory.value === 'all' ? undefined : activeCategory.value,
        pageSize: 20
      }),
      getOverview(cityId)
    ])
    categories.value = cats
    list.value = page.list
    overview.value = ov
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

onPullDownRefresh(async () => {
  await load()
  uni.stopPullDownRefresh()
})

function pickCategory(id: string) {
  if (activeCategory.value === id) return
  activeCategory.value = id
  load()
}

/** 城市切换：目前只有两个城市，直接轮换；城市多了要做选择页 */
function switchCity() {
  const next = cityStore.list.find((c) => c.id !== cityStore.current.id)
  if (!next) return
  cityStore.selectManually(next.id)
  load()
}

function openArticle(id: string) {
  uni.navigateTo({ url: `/pages/article/index?id=${id}` })
}

function goCity() {
  uni.reLaunch({ url: '/pages/city/index' })
}
</script>

<template>
  <view class="page">
    <!-- 顶部：城市 + 搜索 -->
    <view class="topbar" :style="{ paddingTop: system.statusBarHeight + 'px' }">
      <view class="topbar__inner">
        <view class="city" @tap="switchCity">
          <SIcon name="pin" :size="15" />
          <text class="city__name">{{ cityStore.current.name }}</text>
          <SIcon name="chevron-down" :size="14" />
        </view>
        <view class="search">
          <SIcon name="search" :size="17" />
        </view>
      </view>
    </view>

    <!-- 品牌头 -->
    <view class="brand">
      <text class="brand__kicker">河南 · {{ cityStore.current.name }}</text>
      <text class="brand__title">一城一味</text>
      <text class="brand__sub">从仰韶的陶纹，到汝窑的天青</text>
    </view>

    <!-- 统计 -->
    <view class="stats">
      <view class="stat">
        <text class="stat__num">{{ overview?.articles ?? '-' }}</text>
        <text class="stat__label">篇文化</text>
      </view>
      <view class="stat__sep" />
      <view class="stat">
        <text class="stat__num">{{ overview?.attractions ?? '-' }}</text>
        <text class="stat__label">处古迹</text>
      </view>
      <view class="stat__sep" />
      <view class="stat">
        <text class="stat__num">{{ overview?.routes ?? '-' }}</text>
        <text class="stat__label">条路线</text>
      </view>
    </view>

    <!-- 分类 -->
    <scroll-view class="chips" scroll-x :show-scrollbar="false">
      <view class="chips__row">
        <view class="chip" :class="{ on: activeCategory === 'all' }" @tap="pickCategory('all')">
          <text class="chip__text">全部</text>
        </view>
        <view
          v-for="c in categories"
          :key="c.id"
          class="chip"
          :class="{ on: activeCategory === c.id }"
          @tap="pickCategory(c.id)"
        >
          <text class="chip__text">{{ c.name }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 加载 -->
    <view v-if="loading" class="skbody">
      <SSkeleton variant="line" :height="150" />
      <view class="gap" />
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <!-- 错误 -->
    <SError v-else-if="error" :message="error" @retry="load" />

    <!-- 空 -->
    <SEmpty
      v-else-if="!list.length"
      text="这个分类下还没有内容"
      hint="换个分类看看，或者切到别的城市"
      action="看全部"
      @action="pickCategory('all')"
    />

    <!-- 内容 -->
    <block v-else>
      <view class="sec">
        <text class="sec__title">今日一味</text>
        <text class="sec__hint">每日更新</text>
      </view>

      <view v-if="featured" class="feature" @tap="openArticle(featured.id)">
        <view class="feature__illo" :class="`tone-${featured.tone}`">
          <image class="feature__img" :src="`/static/illos/${featured.illo}.png`" mode="aspectFit" />
        </view>
        <view class="feature__body">
          <text class="feature__tag">{{ featured.tag }}</text>
          <text class="feature__title">{{ featured.title }}</text>
          <text class="feature__excerpt">{{ featured.excerpt }}</text>
          <text class="feature__meta">收藏 {{ featured.collections }} · {{ featured.minutes }} 分钟读完</text>
        </view>
      </view>

      <view class="sec">
        <text class="sec__title">城中事</text>
        <text class="sec__hint" @tap="goCity">{{ cityStore.current.name }} · 全部 ›</text>
      </view>

      <view class="rows">
        <view v-for="a in rest" :key="a.id" class="row" @tap="openArticle(a.id)">
          <view class="row__illo" :class="`tone-${a.tone}`">
            <image class="row__img" :src="`/static/illos/${a.illo}.png`" mode="aspectFit" />
          </view>
          <view class="row__body">
            <text class="row__title">{{ a.title }}</text>
            <text class="row__excerpt">{{ a.excerpt }}</text>
            <text class="row__meta">{{ a.tag }} · {{ a.minutes }} 分钟读完</text>
          </view>
        </view>
      </view>
    </block>

    <STabBar current="home" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(70);
}

/* 顶部 */
.topbar {
  background: $paper;
}
.topbar__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: r(8) r(18);
}
.city {
  display: flex;
  align-items: center;
}
.city__name {
  margin: 0 r(3);
  font-size: r(14);
  font-weight: 600;
  color: $ink;
}
.search {
  width: r(34);
  height: r(34);
  border-radius: 50%;
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 品牌头 */
.brand {
  position: relative;
  margin: r(6) r(18) 0;
  padding: r(20) r(18) r(18);
  border-radius: r(18);
  border: 1px solid $line;
  background: linear-gradient(150deg, #fffdf8 0%, #f6efe1 62%, #f2e8d6 100%);
  overflow: hidden;
}
.brand::after {
  content: '味';
  position: absolute;
  right: r(-6);
  bottom: r(-26);
  font-family: $serif;
  font-size: r(96);
  color: rgba(168, 64, 46, 0.07);
  font-weight: 700;
}
.brand__kicker {
  font-size: r(10.5);
  letter-spacing: r(1.6);
  color: $ink-3;
}
.brand__title {
  display: block;
  margin: r(6) 0 r(4);
  font-family: $serif;
  font-size: r(30);
  font-weight: 700;
  letter-spacing: r(2);
  color: $ink;
}
.brand__sub {
  font-size: r(12);
  color: $ink-2;
}

/* 统计 */
.stats {
  display: flex;
  align-items: center;
  margin: r(14) r(18) 0;
  padding: r(12) 0;
  border-radius: r(14);
  background: $paper-2;
  border: 1px solid $line;
}
.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.stat__num {
  font-family: $serif;
  font-size: r(19);
  font-weight: 700;
  color: $clay;
}
.stat__label {
  margin-top: r(2);
  font-size: r(10.5);
  color: $ink-3;
}
.stat__sep {
  width: 1px;
  height: r(20);
  background: $line;
}

/* 分类 */
.chips {
  margin-top: r(14);
  white-space: nowrap;
}
.chips__row {
  display: inline-flex;
  padding: 0 r(18);
}
.chip {
  flex: none;
  white-space: nowrap;
  margin-right: r(8);
  padding: r(6) r(13);
  border-radius: r(999);
  background: $paper-2;
  border: 1px solid $line;
}
.chip.on {
  background: $clay;
  border-color: $clay;
}
.chip__text {
  white-space: nowrap;
  font-size: r(12);
  color: $ink-2;
}
.chip.on .chip__text {
  color: #fff;
  font-weight: 600;
}

.skbody {
  padding: r(16) r(18);
}
.gap {
  height: r(10);
}

/* 今日一味 */
.feature {
  display: flex;
  margin: 0 r(18);
  padding: r(12);
  border-radius: r(16);
  background: $paper-2;
  border: 1px solid $line;
}
.feature__illo {
  width: r(92);
  height: r(112);
  border-radius: r(10);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.feature__img {
  width: r(74);
  height: r(74);
}
.feature__body {
  flex: 1;
  margin-left: r(12);
  display: flex;
  flex-direction: column;
}
.feature__tag {
  align-self: flex-start;
  font-size: r(10);
  color: $clay;
  background: $clay-soft;
  padding: r(1) r(6);
  border-radius: r(4);
}
.feature__title {
  margin-top: r(6);
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  line-height: 1.35;
  color: $ink;
  @include clamp(2);
}
.feature__excerpt {
  margin-top: r(5);
  font-size: r(11.5);
  line-height: 1.55;
  color: $ink-2;
  @include clamp(2);
}
.feature__meta {
  margin-top: auto;
  padding-top: r(6);
  font-size: r(10);
  color: $ink-3;
}

/* 列表行 */
.rows {
  margin: 0 r(18);
  border-radius: r(16);
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}
.row {
  display: flex;
  padding: r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.row__illo {
  width: r(64);
  height: r(64);
  border-radius: r(10);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.row__img {
  width: r(50);
  height: r(50);
}
.row__body {
  flex: 1;
  margin-left: r(11);
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.row__title {
  font-family: $serif;
  font-size: r(14.5);
  font-weight: 600;
  line-height: 1.4;
  color: $ink;
  @include clamp(2);
}
.row__excerpt {
  margin-top: r(3);
  font-size: r(11);
  color: $ink-2;
  @include clamp(1);
}
.row__meta {
  margin-top: r(4);
  font-size: r(10);
  color: $ink-3;
}

/* 插画底色：类名由 tone 字段拼出来 */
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
