<script setup lang="ts">
/**
 * 加载占位。
 *
 * 两种形态：
 *   line  —— 一条灰块，用于整块内容（卡片、封面）
 *   card  —— 缩略图 + 三行文字，用于列表项
 *
 * 骨架只做形状提示，不做动画（小程序里 animation 一多就掉帧）。
 */
withDefaults(defineProps<{ variant?: 'line' | 'card'; height?: number }>(), {
  variant: 'card',
  height: 72
})
</script>

<template>
  <view v-if="variant === 'line'" class="sk-line" :style="{ height: height * 1.923 + 'rpx' }" />
  <view v-else class="sk-card">
    <view class="sk-card__thumb" />
    <view class="sk-card__body">
      <view class="sk-bar" style="width: 38%" />
      <view class="sk-bar" style="width: 86%" />
      <view class="sk-bar" style="width: 64%" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.sk-card {
  display: flex;
  padding: r(13) r(12);
  background: $paper-2;
}
.sk-card__thumb {
  width: r(66);
  height: r(66);
  border-radius: r(10);
  background: $paper-3;
  margin-right: r(12);
}
.sk-card__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.sk-bar {
  height: r(10);
  border-radius: r(4);
  background: $paper-3;
  margin-bottom: r(8);
}
.sk-line {
  border-radius: r(10);
  background: $paper-3;
}
</style>
