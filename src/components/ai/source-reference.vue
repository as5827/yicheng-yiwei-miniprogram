<script setup lang="ts">
/**
 * 依据卡片。只有正常作答（state = ok）才有内容，拒答时 sources 为空、整块不渲染。
 */
import type { Source } from '../../services/types'
import SIcon from '../common/s-icon.vue'

defineProps<{ sources: Source[] }>()
</script>

<template>
  <view v-if="sources.length" class="src">
    <view class="src__head">
      <SIcon name="book-open" :size="12" />
      <text class="src__title">依据 {{ sources.length }} 条</text>
    </view>
    <view v-for="s in sources" :key="s.id" class="item">
      <text class="item__idx">{{ s.id }}</text>
      <view class="item__body">
        <text class="item__title">{{ s.title }}</text>
        <text class="item__from">{{ s.from }}</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.src {
  margin-top: r(8);
  padding: r(10);
  border-radius: r(11);
  background: $paper-3;
}
.src__head {
  display: flex;
  align-items: center;
  margin-bottom: r(7);
}
.src__title {
  margin-left: r(4);
  font-size: r(10.5);
  color: $ink-3;
  letter-spacing: r(0.4);
}
.item {
  display: flex;
  align-items: flex-start;
  margin-top: r(7);
}
.item__idx {
  width: r(15);
  height: r(15);
  border-radius: r(4);
  background: $paper-3;
  color: $ink-2;
  font-size: r(9.5);
  text-align: center;
  line-height: r(15);
  flex: none;
  margin-right: r(7);
}
.item__body {
  flex: 1;
}
.item__title {
  font-size: r(11.5);
  color: $ink;
  font-weight: 600;
}
.item__from {
  display: block;
  margin-top: r(1);
  font-size: r(10);
  color: $ink-3;
}
</style>
