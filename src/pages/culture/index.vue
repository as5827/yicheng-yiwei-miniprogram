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

    <view class="hero">
      <view class="hero__copy">
        <text class="hero__eyebrow">ZHONGYUAN · HENAN</text>
        <text class="hero__title">一城一味</text>
        <text class="hero__line">沿着黄河，读懂一方烟火</text>
        <view class="hero__cta" @tap="goCommunity">
          <text class="hero__cta-text">听听河南人的故事</text>
          <SIcon name="chevron-right" :size="12" />
        </view>
      </view>
      <image class="hero__art" src="/static/illos/tower.png" mode="aspectFit" />
      <text class="hero__seal">豫</text>
      <view class="hero__sun" />
      <view class="hero__river" />
    </view>

    <view class="quick-links">
      <view class="quick quick--gold" @tap="goCommunity"><text class="quick__glyph">游</text><text class="quick__label">逛河南</text><text class="quick__sub">听乡音</text></view>
      <view class="quick quick--green" @tap="goSelect"><text class="quick__glyph">城</text><text class="quick__label">寻古城</text><text class="quick__sub">看风物</text></view>
      <view class="quick quick--blue" @tap="goCommunity"><text class="quick__glyph">问</text><text class="quick__label">问牌牌</text><text class="quick__sub">有问有答</text></view>
      <view class="quick quick--pink" @tap="goCommunity"><text class="quick__glyph">友</text><text class="quick__label">香友会</text><text class="quick__sub">聊聊家乡</text></view>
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

.hero {
  position: relative;
  display: flex;
  align-items: center;
  min-height: r(214);
  margin: r(14) $gap-page r(8);
  padding: r(22) r(18);
  overflow: hidden;
  border-radius: r(20);
  background: linear-gradient(140deg, #6e211e 0%, #a52e23 47%, #d05b2d 100%);
  box-shadow: 0 r(10) r(25) rgba(120, 39, 28, 0.25);
  border: 1px solid rgba(255, 213, 147, .4);
}
.hero__copy { position: relative; z-index: 2; width: 72%; }
.hero__eyebrow { display: block; color: #f4c894; font-size: r(8.5); letter-spacing: r(2); }
.hero__title { display: block; margin-top: r(5); color: #fff2d9; font-family: $serif; font-size: r(30); font-weight: 700; letter-spacing: r(3); }
.hero__line { display: block; margin-top: r(3); color: rgba(255, 243, 222, .86); font-family: $serif; font-size: r(12); letter-spacing: r(.5); }
.hero__cta { display: flex; align-items: center; align-self: flex-start; margin-top: r(13); padding: r(6) r(10); border: 1px solid rgba(255, 238, 205, .48); border-radius: $radius-pill; background: rgba(83, 22, 20, .24); }
.hero__cta-text { margin-right: r(3); color: #fff3df; font-size: r(10); }
.hero__art { position: absolute; z-index: 2; right: r(2); bottom: r(7); width: r(136); height: r(152); opacity: 1; filter: brightness(0) saturate(100%) invert(88%) sepia(32%) saturate(560%) hue-rotate(334deg) brightness(104%); }
.hero__seal { position: absolute; right: r(15); top: r(8); color: rgba(255, 220, 155, .2); font-family: $serif; font-size: r(56); font-weight: 700; }
.hero__sun { position: absolute; right: r(31); top: r(23); width: r(73); height: r(73); border-radius: 50%; background: radial-gradient(circle, #f1bd63 0 48%, rgba(241,189,99,.18) 50% 100%); }
.hero__river { position: absolute; right: r(-14); bottom: r(-32); width: r(245); height: r(83); border: r(2) solid rgba(255, 217, 150, .46); border-radius: 50%; transform: rotate(-15deg); box-shadow: 0 r(-6) 0 rgba(255, 217, 150, .17), 0 r(-12) 0 rgba(255, 217, 150, .12); }
.quick-links { display:flex; justify-content:space-between; gap:r(8); margin:r(12) $gap-page r(8); }
.quick { position:relative; display:flex; flex:1; min-width:0; flex-direction:column; align-items:center; padding:r(11) r(4) r(9); border-radius:r(14); overflow:hidden; box-shadow:0 r(5) r(13) rgba(89, 49, 27, .12); }
.quick::after { content:''; position:absolute; width:r(38); height:r(38); right:r(-12); top:r(-12); border:1px solid rgba(255,255,255,.35); border-radius:50%; box-shadow:0 0 0 r(5) rgba(255,255,255,.08); }
.quick--gold { background:linear-gradient(145deg,#e6a444,#bf702b); color:#fff4d7; }
.quick--green { background:linear-gradient(145deg,#6f9781,#3d6e60); color:#f1f5dd; }
.quick--blue { background:linear-gradient(145deg,#547d88,#315a67); color:#e6f2ec; }
.quick--pink { background:linear-gradient(145deg,#bd6654,#914535); color:#fff0df; }
.quick__glyph { font-family:$serif; font-size:r(23); font-weight:700; line-height:1.15; }
.quick__label { margin-top:r(4); font-size:r(10.5); font-weight:700; }
.quick__sub { margin-top:r(2); font-size:r(8.5); opacity:.8; }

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
  background: linear-gradient(110deg, #fff7e7, #f2dfbd);
  border: 1px solid #e4c696;
  box-shadow: $shadow-card;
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
  background: linear-gradient(105deg, #fff9eb, #f5e2c5);
  border: 1px solid #e8cfaa;
  box-shadow: $shadow-card;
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
