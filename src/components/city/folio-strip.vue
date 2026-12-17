<script setup lang="ts">
import { computed } from 'vue'
import { atlas } from '../../services/atlas'
import { useCityStore } from '../../stores/city'

const cityStore = useCityStore()

const props = withDefaults(defineProps<{ highlightCurrent?: boolean }>(), {
  highlightCurrent: false
})

interface Pick {
  folio: (typeof atlas)[number]
  index: number
}

/** 当前城市优先，再补开封、洛阳、郑州；不足三个按 atlas 顺序兜底 */
const picks = computed<Pick[]>(() => {
  const names = [cityStore.current.name, '开封', '洛阳', '郑州']
  const result: Pick[] = []
  const seen = new Set<string>()
  const add = (name: string) => {
    if (seen.has(name)) return
    const index = atlas.findIndex((f) => f.name === name)
    if (index === -1) return
    seen.add(name)
    result.push({ folio: atlas[index], index })
  }
  for (const name of names) {
    if (result.length === 3) break
    add(name)
  }
  for (let i = 0; i < atlas.length && result.length < 3; i++) {
    add(atlas[i].name)
  }
  return result
})

function open(index: number) {
  uni.navigateTo({ url: '/pages-sub/city/atlas?index=' + index })
}
</script>
<template>
  <view class="folio">
    <view class="heading">
      <text class="title">河南十八城</text>
      <text v-if="props.highlightCurrent" class="heading__hint"
        >当前 · {{ cityStore.current.name }}</text
      >
    </view>
    <view class="row">
      <view
        class="card"
        :class="{
          'card--current': props.highlightCurrent && p.folio.name === cityStore.current.name
        }"
        v-for="p in picks"
        :key="p.folio.name"
        @tap="open(p.index)"
      >
        <view class="window" :style="{ backgroundColor: p.folio.color }">
          <image class="art" :src="'/static/scent/' + p.folio.art + '.jpg'" mode="aspectFill" />
        </view>
        <text class="name">{{ p.folio.name }}</text>
        <text class="motif">{{ p.folio.symbol }}</text>
      </view>
      <view class="card" @tap="open(0)">
        <view class="window window--more"><text class="more-mark">十八</text></view>
        <text class="name">更多</text>
        <text class="motif">全图鉴</text>
      </view>
    </view>
  </view>
</template>
<style lang="scss" scoped>
.heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: r(18) $gap-page r(13);
}
.title {
  font-family: $serif;
  letter-spacing: r(1);
  font-size: r(21);
  font-weight: 700;
}
.heading__hint {
  font-size: $fs-caption;
  color: $ink-3;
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
}
.window::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(255, 249, 239, 0.62);
  pointer-events: none;
}
.window--more {
  background: $paper-3;
  display: flex;
  align-items: center;
  justify-content: center;
}
.window--more::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  opacity: 0.12;
  pointer-events: none;
  background-image:
    linear-gradient(rgba($ink, 0.9) 1px, transparent 1px),
    linear-gradient(90deg, rgba($ink, 0.9) 1px, transparent 1px),
    linear-gradient(rgba($ink, 0.9) 1px, transparent 1px),
    linear-gradient(90deg, rgba($ink, 0.9) 1px, transparent 1px);
  background-size:
    r(8) r(8),
    r(8) r(8),
    r(16) r(16),
    r(16) r(16);
  background-position:
    0 0,
    0 0,
    r(4) r(4),
    r(4) r(4);
}
.more-mark {
  position: relative;
  z-index: 2;
  font-family: $serif;
  font-size: r(20);
  letter-spacing: r(1);
  color: $ink-2;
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
  color: $ink-2;
  font-size: $fs-caption;
  display: block;
  margin-top: r(1);
  white-space: nowrap;
}
</style>
