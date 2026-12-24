<script setup lang="ts">
import { computed } from 'vue'
import { atlas } from '../../services/atlas'
import { useCityStore } from '../../stores/city'
import { toast } from '../../utils/toast'

const cityStore = useCityStore()

const props = withDefaults(defineProps<{ highlightCurrent?: boolean }>(), {
  highlightCurrent: false
})

interface Pick {
  folio: (typeof atlas)[number]
  index: number
}

/**
 * 四张卡固定按 郑州、驻马店、洛阳、开封 展示，避免切换城市时卡片换位。
 * 全量十八城交给标题右侧「全部 18 城」入口。
 */
const names = ['郑州', '驻马店', '洛阳', '开封']
const picks = computed<Pick[]>(() => {
  const result: Pick[] = []
  const seen = new Set<string>()
  const add = (name: string) => {
    if (seen.has(name)) return
    const index = atlas.findIndex((f) => f.name === name)
    if (index === -1) return
    seen.add(name)
    result.push({ folio: atlas[index], index })
  }
  for (const name of names) add(name)
  return result
})

/** 已点亮：城市表里 enabled 的那些；点进现有城市详情页 */
function open(p: Pick) {
  const guide = cityStore.list.find((c) => c.name === p.folio.name)
  if (!guide) {
    toast('该城市还在更新中')
    return
  }
  cityStore.selectManually(guide.id)
  uni.reLaunch({ url: '/pages/city/index' })
}

/** 全量十八城走图鉴页，横条卡列表在那里按已点亮／待点亮分段 */
function openAll() {
  uni.navigateTo({ url: '/pages-sub/city/atlas' })
}
</script>
<template>
  <view class="folio">
    <view class="heading">
      <view class="heading__main">
        <text class="title">河南十八城</text>
        <text v-if="props.highlightCurrent" class="heading__hint"
          >当前 · {{ cityStore.current.name }}</text
        >
      </view>
      <text class="heading__all" @tap="openAll">全部 18 城 ›</text>
    </view>
    <view class="row">
      <view
        class="card"
        :class="{
          'card--current': props.highlightCurrent && p.folio.name === cityStore.current.name
        }"
        v-for="p in picks"
        :key="p.folio.name"
        @tap="open(p)"
      >
        <view class="window" :style="{ backgroundColor: p.folio.color }">
          <image class="art" :src="'/static/scent/' + p.folio.art + '.jpg'" mode="aspectFill" />
        </view>
        <text class="name">{{ p.folio.name }}</text>
        <text class="motif">{{ p.folio.symbol }}</text>
      </view>
    </view>
  </view>
</template>
<style lang="scss" scoped>
.heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: r(18) $gap-page r(13);
}
.heading__main {
  display: flex;
  flex-direction: column;
  gap: r(3);
}
.heading__all {
  font-size: r(11.5);
  color: $celadon;
  font-weight: 600;
}
.title {
  font-family: $serif;
  letter-spacing: r(0.5);
  font-size: r(20);
  font-weight: 700;
}
.heading__hint {
  font-size: $fs-caption;
  color: $ink-3;
  font-family: $serif;
  letter-spacing: r(0.5);
}
.row {
  display: flex;
  gap: r(10);
  padding: 0 $gap-page;
}
.card {
  flex: 1;
  min-width: 0;
  text-align: center;
}
.window {
  position: relative;
  overflow: hidden;
  border-radius: r(48) r(48) r(6) r(6);
  height: r(88);
  border: 1px solid $line;
  background: $paper-2;
}
.window::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(255, 249, 239, 0.62);
  pointer-events: none;
}
.art {
  width: 100%;
  height: 100%;
  mix-blend-mode: multiply;
  display: block;
}
.card--current .window {
  box-shadow: inset 0 0 0 1.5px $clay;
}
.card--current .name {
  color: $clay;
}
.name {
  font-family: $serif;
  font-weight: bold;
  font-size: r(15);
  display: block;
  margin-top: r(5);
  letter-spacing: r(1);
  white-space: nowrap;
}
.motif {
  color: $ink-3;
  font-size: $fs-caption;
  display: block;
  margin-top: r(1);
  white-space: nowrap;
}
</style>
