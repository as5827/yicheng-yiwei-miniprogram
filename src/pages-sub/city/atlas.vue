<script setup lang="ts">
/**
 * 河南十八城图鉴。
 *
 * 两种形态：
 *   1. 列表态（默认进入）：横条卡列表，按「已点亮 / 待点亮」分段；
 *   2. 详情态：某一城的卷——纹样、香方与故事；从列表或城市页的拱形卡进入。
 *
 * 分量差别：拱形卡管「最近四城、点一下就切」，这里管「全量十八城、能浏览状态」。
 */
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import STabBar from '../../components/common/s-tabbar.vue'
import { atlas } from '../../services/atlas'
import { getAttractions } from '../../services/city'
import { useCityStore } from '../../stores/city'
import { toast } from '../../utils/toast'

const store = useCityStore()
const current = ref(-1)
/** 从底部 tab 直接进入（页面栈仅一页）时不显示返回箭头；从二级页跳进来仍保留返回 */
const isRoot = ref(getCurrentPages().length <= 1)
const entry = computed(() => (current.value >= 0 ? atlas[current.value] : null))
const guide = computed(() =>
  entry.value ? store.list.find((c) => c.enabled && c.name === entry.value?.name) : undefined
)

/** 已点亮的城：城市表里 enabled 的那些 */
const litCities = computed(() => store.list.filter((c) => c.enabled))
/** 每城的景点数，给横条卡补一句「少林寺・3 处」 */
const counts = ref<Record<string, number>>({})
/** 已点亮的印章色轮换：朱砂、赭石、青绿 */
const TONES = ['clay', 'ochre', 'celadon'] as const
const lit = computed(() =>
  litCities.value
    .map((c, i) => {
      const folio = atlas.find((a) => a.name === c.name)
      return folio
        ? { folio, count: counts.value[c.name] ?? 0, tone: TONES[i % TONES.length] }
        : null
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
)
const locked = computed(() => atlas.filter((a) => !litCities.value.some((c) => c.name === a.name)))

onLoad(async (q) => {
  // 只有明确带了 index 才进详情态；空值不能当 0，否则一进来就是郑州第 1 卷
  const raw = q?.index
  const i = raw === undefined || raw === null || raw === '' ? NaN : Number(raw)
  if (Number.isInteger(i) && atlas[i]) current.value = i
  await store.init()
  for (const c of litCities.value) {
    try {
      counts.value[c.name] = (await getAttractions(c.id)).length
    } catch {
      counts.value[c.name] = 0
    }
  }
})

function open(name: string) {
  const guide = store.list.find((c) => c.enabled && c.name === name)
  if (!guide) {
    toast('该城市还在更新中')
    return
  }
  // 列表里点已点亮的城：直接进城市导览页，不再先停在图鉴卷
  store.selectManually(guide.id)
  uni.reLaunch({ url: '/pages/city/index' })
}
function backToList() {
  current.value = -1
}
function visit() {
  if (!guide.value) return
  store.selectManually(guide.value.id)
  uni.reLaunch({ url: '/pages/city/index' })
}
function catalog() {
  uni.navigateTo({ url: '/pages-sub/plaque/catalog?city=' + guide.value?.id })
}
</script>
<template>
  <view class="page">
    <PageHeader
      title="河南十八城"
      :sub="current >= 0 ? '城市纹样与香方灵感' : '已点亮与待点亮'"
      :back="!isRoot"
    />

    <!-- 列表态：横条卡，已点亮 / 待点亮两段 -->
    <view v-if="current < 0" class="all">
      <view class="seg">
        <text class="seg__title">已点亮 {{ lit.length }} 城</text>
        <view
          v-for="item in lit"
          :key="item.folio.name"
          class="bar"
          @tap="open(item.folio.name)"
        >
          <view class="bar__body">
            <text class="bar__name">{{ item.folio.name }}</text>
            <text class="bar__sub">{{ item.folio.symbol }}・{{ item.count }} 处</text>
          </view>
          <view class="bar__seal" :class="'bar__seal--' + item.tone">{{
            item.folio.name.slice(0, 1)
          }}</view>
        </view>
      </view>

      <view class="seg">
        <text class="seg__title">待点亮 {{ locked.length }} 城</text>
        <view
          v-for="f in locked"
          :key="f.name"
          class="bar bar--locked"
          @tap="open(f.name)"
        >
          <view class="bar__body">
            <text class="bar__name">{{ f.name }}</text>
            <text class="bar__sub">{{ f.symbol }}</text>
          </view>
          <view class="bar__seal bar__seal--locked">{{ f.name.slice(0, 1) }}</view>
        </view>
      </view>
    </view>

    <!-- 详情态：某一卷 -->
    <block v-else-if="entry">
      <view class="plate" :style="{ backgroundColor: entry.color }">
        <view class="side">
          <text class="num">第 {{ current + 1 }} 卷　/　18</text>
          <text class="place">{{ entry.name }}</text>
          <text class="sign">{{ entry.symbol }}</text>
        </view>
        <image
          v-if="entry.art"
          class="art"
          :src="'/static/scent/' + entry.art + '.jpg'"
          mode="aspectFill"
        />
        <text v-else class="mark">{{ entry.symbol.slice(0, 1) }}</text>
      </view>
      <view v-if="entry.formula" class="formula">
        <view><text class="caption">香材</text>{{ entry.formula.material }}</view>
        <view><text class="caption">香韵</text>{{ entry.formula.note }}</view>
        <view
          ><text class="caption">色泽</text
          ><view class="swatch" :style="{ backgroundColor: entry.color }" />{{
            entry.formula.hue
          }}</view
        >
      </view>
      <text class="story">{{ entry.story }}</text>
      <view class="actions" v-if="guide">
        <text class="visit" @tap="visit">逛{{ entry.name }}</text
        ><text class="pick" @tap="catalog">看本城香牌　→</text>
      </view>
      <text class="pending" v-else>本城导览与香牌尚未开放。</text>
      <text class="backlist" @tap="backToList">← 返回十八城列表</text>
    </block>

    <!-- 列表态作为底部「城市」落地页时保留导航；详情卷是二级页，不放 tabbar -->
    <STabBar v-if="current < 0" current="city" />
  </view>
</template>
<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(92)} + env(safe-area-inset-bottom));
}
/* 列表态：横条卡 */
.all {
  padding-bottom: r(24);
}
.seg {
  margin-top: r(18);
}
.seg__title {
  display: block;
  margin: 0 $gap-page r(8);
  font-family: $serif;
  font-size: r(13);
  font-weight: 700;
  letter-spacing: r(1);
  color: $ink-2;
}
.bar {
  display: flex;
  align-items: center;
  height: r(88);
  margin: 0 $gap-page r(8);
  padding: r(10) r(12);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
  box-shadow: $shadow-card;
}
.bar__body {
  flex: 1;
  min-width: 0;
}
.bar__name {
  display: block;
  font-family: $serif;
  font-size: r(17);
  font-weight: 700;
  letter-spacing: r(1);
  color: $ink;
}
.bar__sub {
  display: block;
  margin-top: r(4);
  font-size: r(10.5);
  color: $ink-3;
}
.bar__seal {
  flex: none;
  width: r(52);
  height: r(52);
  border-radius: r(10);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: $serif;
  font-size: r(22);
  font-weight: 700;
  color: $paper-2;
  transform: rotate(-3deg);
}
.bar__seal--clay {
  background: $clay;
}
.bar__seal--ochre {
  background: $ochre;
}
.bar__seal--celadon {
  background: $celadon;
}
.bar__seal--locked {
  background: $paper-3;
  color: $ink-3;
  transform: none;
}
.bar--locked {
  background: $paper-4;
  box-shadow: none;
}

/* 详情态 */
.plate,
.actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: r(10) $gap-page 0;
}
.plate {
  border-radius: r(10);
  height: r(215);
  overflow: hidden;
  position: relative;
}
.side {
  margin-left: r(17);
  z-index: 1;
  color: $ink-2;
}
.num,
.sign {
  display: block;
  font-size: r(12);
  letter-spacing: r(1);
}
.place {
  display: block;
  font-family: $serif;
  font-size: r(32);
  font-weight: 700;
  margin: r(12) 0 r(5);
}
.art,
.mark {
  position: absolute;
  right: r(-7);
  width: r(219);
  height: r(218);
}
.art {
  opacity: 0.55;
}
.mark {
  text-align: center;
  font-family: $brush;
  font-size: r(172);
  line-height: 1.2;
  color: rgba($celadon, 0.4);
}
.formula {
  display: flex;
  justify-content: space-between;
  margin: r(16) $gap-page 0;
  padding: 0 r(10) r(14);
  border-bottom: 1px solid $line;
  font-family: $serif;
  font-size: r(15);
  font-weight: bold;
}
.caption {
  display: block;
  color: $ink-2;
  font: normal r(11) $sans;
  margin-bottom: r(4);
}
.swatch {
  display: inline-block;
  width: r(12);
  height: r(12);
  margin-right: r(5);
  border: 1px solid rgba($ink, 0.1);
  border-radius: 50%;
}
.story {
  display: block;
  margin: r(17) $gap-page;
  font-size: r(15);
  line-height: 1.9;
}
.visit,
.pick {
  width: 48%;
  border: 1px solid $clay;
  border-radius: r(7);
  padding: r(10) 0;
  text-align: center;
  color: $clay;
}
.pick {
  background: $clay;
  color: $paper-2;
}
.pending {
  display: block;
  margin: 0 $gap-page;
  color: $ink-2;
  font-size: r(12);
}
.backlist {
  display: block;
  margin: r(20) 0 r(8);
  text-align: center;
  font-size: r(12);
  color: $celadon;
}
</style>
