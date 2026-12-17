<script setup lang="ts">
/**
 * 景点卡。城市页列表用，order 由页面传入（接口返回的顺序就是游线顺序）。
 */
import type { Attraction } from '../../services/types'

withDefaults(defineProps<{ item: Attraction; index?: number }>(), { index: 0 })

const emit = defineEmits<{ (e: 'open', id: string): void }>()
</script>

<template>
  <view class="ac" @tap="emit('open', item.id)">
    <view v-if="index" class="ac__idx">
      <text class="ac__idx-text">{{ index }}</text>
    </view>
    <view class="ac__body" :class="{ 'ac__body--indent': index }">
      <text class="ac__name">{{ item.name }}</text>
      <text class="ac__brief">{{ item.brief }}</text>
      <text class="ac__meta">{{ item.area }} · {{ item.suggest }}</text>
    </view>
    <view class="ac__illo" :class="`tone-${item.tone}`">
      <image class="ac__img" :src="`/static/illos/${item.illo}.png`" mode="aspectFit" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.ac {
  display: flex;
  align-items: flex-start;
  padding: r(14) r(13);
  border-bottom: 1px solid $line-2;
}
.ac:last-child {
  border-bottom: none;
}
.ac__idx {
  margin-top: r(2);
  width: r(24);
  height: r(24);
  border-radius: 50%;
  background: $paper-4;
  border: 1px solid $line-2;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.ac__idx-text {
  font-family: $serif;
  font-size: r(11.5);
  font-weight: 600;
  color: $ink-2;
}
.ac__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.ac__body--indent {
  margin-left: r(10);
}
.ac__name {
  font-family: $serif;
  font-size: r(15);
  font-weight: 700;
  line-height: 1.4;
  color: $ink;
}
.ac__brief {
  margin-top: r(4);
  font-size: $fs-note;
  line-height: 1.6;
  color: $ink-2;
  @include clamp(2);
}
.ac__meta {
  margin-top: r(6);
  font-size: $fs-meta;
  letter-spacing: r(0.2);
  color: $ink-3;
}
.ac__illo {
  width: r(56);
  height: r(56);
  border-radius: r(12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-left: r(10);
  margin-top: r(2);
}
.ac__img {
  width: r(42);
  height: r(42);
}
</style>
