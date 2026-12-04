<script setup lang="ts">
/**
 * 城市卡。选城页列表用，带当前城市标记。
 */
import type { City } from '../../services/types'
import SIcon from '../common/s-icon.vue'

defineProps<{ city: City; active?: boolean }>()

const emit = defineEmits<{ (e: 'pick', id: number): void }>()
</script>

<template>
  <view class="cc" :class="{ on: active }" @tap="emit('pick', city.id)">
    <view class="cc__body">
      <view class="cc__name-row">
        <text class="cc__name">{{ city.name }}</text>
        <view v-if="active" class="cc__badge">
          <text class="cc__badge-text">当前</text>
        </view>
      </view>
      <text class="cc__sub">{{ city.subtitle }}</text>
      <view class="cc__tags">
        <text v-for="t in city.tags" :key="t" class="tag">{{ t }}</text>
      </view>
    </view>
    <SIcon v-if="active" name="check" :size="16" :active="true" />
    <SIcon v-else name="chevron-right" :size="14" />
  </view>
</template>

<style lang="scss" scoped>
.cc {
  display: flex;
  align-items: center;
  padding: r(13) r(13);
  border-bottom: 1px solid $line-2;
}
.cc:last-child {
  border-bottom: none;
}
.cc.on {
  background: $paper-4;
}
.cc__body {
  flex: 1;
  min-width: 0;
}
.cc__name-row {
  display: flex;
  align-items: center;
}
.cc__name {
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  letter-spacing: r(1);
  color: $ink;
}
.cc__badge {
  margin-left: r(7);
  padding: r(1) r(7);
  border-radius: r(5);
  background: $clay-soft;
}
.cc__badge-text {
  font-size: r(9.5);
  color: $clay;
}
.cc__sub {
  display: block;
  margin-top: r(2);
  font-size: r(11);
  color: $ink-3;
}
.cc__tags {
  display: flex;
  flex-wrap: wrap;
  margin-top: r(7);
}
.cc__tags .tag {
  margin: 0 r(6) 0 0;
}
</style>
