<script setup lang="ts">
/**
 * 文化首页。
 *
 * 数据一次拿全（getHome 聚合），避免统计、分类、列表三个请求串行。
 *
 * 定位提示只处理三种能引导用户的情况：
 *   拒绝授权 / 省外  → 给「去选城」；
 *   手动改过城市     → 给「回到推荐城市」；
 *   超时、不可用     → 静默，不打扰浏览。
 */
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
import type { ArticleListItem, Category, Overview } from '../../services/types'
import { useAppStore } from '../../stores/app'
import { useCityStore } from '../../stores/city'
import { errorText } from '../../utils/error'

const app = useAppStore()
const cityStore = useCityStore()

const overview = ref<Overview | null>(null)
const categories = ref<Category[]>([])
const featured = ref<ArticleListItem | null>(null)
const list = ref<ArticleListItem[]>([])
const activeCategory = ref('all')
const loading = ref(true)
const error = ref('')

/** 分类筛选在前端做：首页一次已经把当前城市的全量列表拿回来了 */
const filtered = computed(() =>
  activeCategory.value === 'all'
    ? list.value
    : list.value.filter((a) => a.categoryId === activeCategory.value)
)
const rest = computed(() => filtered.value.filter((a) => a.id !== featured.value?.id))

const locateHint = computed(() => {
  const state = cityStore.locateState
  if (state === 'denied') return '没拿到定位权限，先按默认城市看内容'
  if (state === 'out_of_province') return '你不在河南省内，先看看河南的内容'
  return ''
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const data = await getHome(cityStore.current.id)
    overview.value = data.overview
    categories.value = data.categories
    featured.value = data.featured
    list.value = data.list.list
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onShow(async () => {
  await cityStore.init()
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
  await load()
  uni.stopPullDownRefresh()
})

function openArticle(id: string) {
  uni.navigateTo({ url: `/pages-sub/culture/detail?id=${id}` })
}

function goSelect() {
  uni.navigateTo({ url: '/pages/city/select' })
}

function goCommunity() {
  uni.navigateTo({ url: '/pages/community/forum' })
}
</script>

<template>
  <view class="page">
    <view class="head" :style="{ paddingTop: app.system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <view class="head__left">
          <text class="head__title">一城一味</text>
          <text class="head__sub">河南地域文化导览</text>
        </view>
        <view class="city" @tap="goSelect">
          <SIcon name="pin" :size="12" />
          <text class="city__text">{{ cityStore.current.name }}</text>
          <SIcon name="chevron-down" :size="11" />
        </view>
      </view>
    </view>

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

    <view v-if="overview" class="stats">
      <view class="stat">
        <text class="stat__num">{{ overview.articles }}</text>
        <text class="stat__label">篇内容</text>
      </view>
      <view class="stat__sep" />
      <view class="stat">
        <text class="stat__num">{{ overview.attractions }}</text>
        <text class="stat__label">处景点</text>
      </view>
      <view class="stat__sep" />
      <view class="stat">
        <text class="stat__num">{{ overview.routes }}</text>
        <text class="stat__label">条路线</text>
      </view>
    </view>

    <!-- 香友会：香友发帖、点赞、评论的地方 -->
    <view class="feat" @tap="goCommunity">
      <view class="feat__mark">
        <SIcon name="community" :size="18" />
      </view>
      <view class="feat__body">
        <text class="feat__title">香友会</text>
        <text class="feat__sub">香友动态 · 发帖聊河南，点赞评论都在这儿</text>
      </view>
      <SIcon name="chevron-right" :size="13" />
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
      <view v-if="activeCategory === 'all' && featured" class="sec">
        <text class="sec__title">今日一味</text>
        <text class="sec__hint">{{ cityStore.current.name }}</text>
      </view>
      <CultureCard
        v-if="activeCategory === 'all' && featured"
        :item="featured"
        variant="feature"
        @open="openArticle"
      />

      <view class="sec">
        <text class="sec__title">城中事</text>
        <text class="sec__hint">{{ rest.length }} 篇</text>
      </view>

      <SEmpty v-if="!rest.length" text="这个分类下还没有内容" hint="换个分类，或者下拉刷新试试" />
      <view v-else class="list">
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
  padding-bottom: r(70);
}

.head__inner {
  display: flex;
  align-items: center;
}
.head__left {
  flex: 1;
}
.city {
  display: flex;
  align-items: center;
  flex: none;
  padding: r(5) r(11);
  border-radius: $radius-pill;
  background: $paper-2;
  border: 1px solid $line;
}
.city__text {
  margin: 0 r(4);
  font-size: r(11.5);
  color: $ink-2;
}

/* 定位提示 */
.hint {
  display: flex;
  align-items: center;
  margin: r(8) $gap-page 0;
  padding: r(8) r(11);
  border-radius: r(9);
  background: $ochre-soft;
}
.hint__text {
  flex: 1;
  font-size: r(10.5);
  color: #7a5a24;
  line-height: 1.55;
}
.hint__action {
  flex: none;
  margin-left: r(8);
  font-size: r(10.5);
  font-weight: 600;
  color: $clay;
}

/* 统计 */
.stats {
  display: flex;
  align-items: center;
  margin: r(12) $gap-page 0;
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
  font-size: r(18);
  font-weight: 700;
  color: $ink;
}
.stat__label {
  margin-top: r(1);
  font-size: r(10);
  color: $ink-3;
}
.stat__sep {
  width: 1px;
  height: r(22);
  background: $line;
}

/* 香友会特色入口 */
.feat {
  display: flex;
  align-items: center;
  margin: r(12) $gap-page 0;
  padding: r(11) r(12);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.feat__mark {
  width: r(32);
  height: r(32);
  border-radius: r(9);
  background: $clay-soft;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.feat__body {
  flex: 1;
  min-width: 0;
  margin: 0 r(8) 0 r(10);
}
.feat__title {
  font-family: $serif;
  font-size: r(14.5);
  font-weight: 700;
  color: $ink;
}
.feat__sub {
  display: block;
  margin-top: r(2);
  font-size: r(10.5);
  color: $ink-3;
  @include clamp(1);
}

.pad {
  padding: r(10) $gap-page 0;
}
.gap {
  height: r(10);
}

.list {
  margin: 0 $gap-page;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}

.more {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: r(20) $gap-page r(8);
  padding: r(11);
  border-radius: $radius-pill;
  border: 1px dashed $line;
}
.more__text {
  margin-right: r(4);
  font-size: r(12);
  color: $ink-2;
}
</style>
