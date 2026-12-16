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
import FolioStrip from '../../components/city/folio-strip.vue'
import StoryAudio from '../../components/plaque/story-audio.vue'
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

const month = new Date().getMonth()
const seasonIdx = Math.floor(((month + 1) % 12) / 3)
const season = ['winter', 'spring', 'summer', 'autumn'][seasonIdx]
const seasonLabel = ['冬藏', '春生', '夏长', '秋收'][seasonIdx]
function go(url: string) {
  uni.navigateTo({ url })
}
function showStory() {
  if (spotlight.value) go('/pages-sub/plaque/detail?uid=' + encodeURIComponent(spotlight.value.uid))
  else go('/pages-sub/plaque/catalog')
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
    <view class="cover" :class="'season-' + season" @tap="showStory">
      <image
        class="cover__photo"
        :src="spotlight?.cover || '/static/illos/incense-pendant-plan.jpg'"
        mode="aspectFill"
      />
      <view class="shade" />
      <view class="copy">
        <view class="kicker"
          ><view class="rule" /><text
            >{{ seasonLabel }}选香　·　{{ spotlight?.cityName || '驻马店' }}</text
          ></view
        >
        <text class="headline">{{ spotlight?.name || '梁祝化蝶' }}</text>
        <text class="story-link">{{ spotlight?.scent || '蝴蝶兰' }}　/　看香牌详情　→</text>
      </view>
      <view class="audio" v-if="spotlight?.narration" @tap.stop
        ><StoryAudio :src="spotlight.narration"
      /></view>
    </view>
    <view class="ribbon">
      <view class="ribbon__link" @tap="go('/pages-sub/plaque/bind')">
        <view class="pendant"><view class="dot" /></view><text>绑定香牌</text>
      </view>
      <view class="divider" />
      <view class="ribbon__link" @tap="go('/pages-sub/plaque/catalog')">
        <view class="fold">✥</view><text>选香与搭配</text>
      </view>
    </view>
    <FolioStrip />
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
.ribbon,
.ribbon__link,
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
  font-family: $brush;
  color: #40181c;
  font-size: r(27);
  font-weight: bold;
  letter-spacing: r(2);
}
.seal {
  color: $clay;
  border: 1px solid $clay;
  border-radius: r(3);
  font-size: r(12);
  margin-left: r(4);
  font-family: $serif;
  line-height: 1.25;
  padding: r(1);
  transform: rotate(-6deg);
}
.city {
  gap: r(4);
  height: r(44);
  font-size: r(13);
}
.cover {
  height: r(324);
  position: relative;
  overflow: hidden;
  background: #ac6f54;
  color: #fff4de;
}
.season-spring .kicker {
  color: #ffd7de;
}
.season-summer .kicker {
  color: #c9ffe7;
}
.season-autumn .kicker {
  color: #ffe189;
}
.cover__photo {
  width: 102%;
  height: 102%;
  margin: -1%;
  display: block;
}
.shade {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  left: 0;
  background: linear-gradient(
    0deg,
    #420914 0%,
    rgba(71, 10, 20, 0.74) 15%,
    rgba(68, 10, 18, 0.55) 34%,
    transparent 54%
  );
}
.copy {
  position: absolute;
  bottom: r(24);
  left: r(21);
}
.kicker {
  font-size: r(12);
  color: #ffdfa5;
  letter-spacing: r(1.4);
}
.rule {
  height: 1px;
  width: r(22);
  background: #ffda9e;
  margin-right: r(8);
}
.headline {
  display: block;
  font-family: $brush;
  font-weight: bold;
  font-size: r(43);
  line-height: 1.28;
  letter-spacing: r(3);
  margin: r(4) 0;
}
.story-link {
  font-size: r(13);
  letter-spacing: r(0.7);
}
.audio {
  position: absolute;
  right: r(24);
  bottom: r(25);
}
.ribbon {
  background: #aa1831;
  color: #fff5da;
  padding: r(4) 0;
  border-bottom: r(2) solid #efb664;
}
.ribbon__link {
  flex: 1;
  justify-content: center;
  gap: r(11);
  font-size: r(15);
  height: r(47);
  letter-spacing: r(1);
  font-weight: 600;
}
.divider {
  height: r(18);
  width: 1px;
  background: rgba(255, 230, 183, 0.45);
}
.pendant {
  border: r(1.5) solid #ffe2a0;
  width: r(15);
  height: r(18);
  border-radius: r(7) r(7) r(5) r(5);
  position: relative;
}
.dot {
  position: absolute;
  background: #ffe2a0;
  width: r(4);
  height: r(4);
  border-radius: 50%;
  left: 50%;
  margin-left: r(-2);
  top: r(3);
}
.pendant::before,
.pendant::after {
  content: '';
  position: absolute;
  left: 50%;
  margin-left: -1px;
  width: 2px;
  height: r(5);
  background: #ffe2a0;
  top: r(-6);
}
.pendant::after {
  top: auto;
  bottom: r(-6);
}
.fold {
  font-size: r(25);
  color: #ffe2a0;
  font-weight: 400;
}
.essay {
  position: relative;
  overflow: hidden;
  margin: r(21) $gap-page 0;
  background: #dbe9d5;
  border-radius: r(10);
}
.essay__art {
  position: absolute;
  right: r(-13);
  bottom: r(-16);
  height: r(150);
  width: r(137);
  mix-blend-mode: multiply;
  transform: rotate(-8deg);
}
.essay__copy {
  position: relative;
  padding: r(16);
  color: #183e38;
}
.essay__cap,
.essay__link {
  display: block;
  font-size: r(11.5);
  letter-spacing: r(1);
}
.essay__title {
  font-family: $serif;
  display: block;
  font-size: r(17.5);
  font-weight: bold;
  margin: r(5) 0 r(9);
}
.essay__link {
  font-weight: bold;
}
.section {
  margin-top: r(24);
}
.section__title {
  font-size: r(21);
  font-family: $serif;
  font-weight: 700;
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
