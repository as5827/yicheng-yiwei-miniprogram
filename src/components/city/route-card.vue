<script setup lang="ts">
/**
 * 线路卡。只露前三站，详细行程在 route 详情页。
 */
import type { CityRoute } from '../../services/types'
import SIcon from '../common/s-icon.vue'

defineProps<{ item: CityRoute }>()

const emit = defineEmits<{ (e: 'open', id: string): void }>()
</script>

<template>
  <view class="rt" @tap="emit('open', item.id)">
    <view class="rt__head">
      <view class="rt__body">
        <text class="rt__title">{{ item.title }}</text>
        <text class="rt__meta">{{ item.duration }} · {{ item.stops.length }} 站</text>
      </view>
      <SIcon name="chevron-right" :size="14" />
    </view>
    <view class="rt__stops">
      <text v-for="(s, i) in item.stops.slice(0, 3)" :key="i" class="rt__stop">
        {{ s.name }}{{ i < Math.min(3, item.stops.length) - 1 ? ' · ' : '' }}
      </text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.rt {
  padding: r(14) r(13);
  border-bottom: 1px solid $line-2;
}
.rt:last-child {
  border-bottom: none;
}
.rt__head {
  display: flex;
  align-items: center;
}
.rt__body {
  flex: 1;
  min-width: 0;
}
.rt__title {
  font-family: $serif;
  font-size: r(15);
  font-weight: 700;
  line-height: 1.4;
  color: $ink;
  @include clamp(1);
}
.rt__meta {
  display: block;
  margin-top: r(4);
  font-size: $fs-meta;
  color: $ink-3;
}
.rt__stops {
  margin-top: r(8);
  padding: r(8) r(10);
  border-radius: r(8);
  background: $paper-4;
}
.rt__stop {
  font-size: $fs-meta;
  line-height: 1.65;
  color: $ink-2;
}
</style>
