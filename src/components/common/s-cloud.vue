<script setup lang="ts">
/**
 * 如意云头分隔线。模块之间用它替代空白，兼作节奏点。
 */
</script>

<template>
  <view class="cloud">
    <view class="cloud__line" />
    <view class="cloud__mark" />
    <view class="cloud__line" />
  </view>
</template>

<style lang="scss" scoped>
.cloud {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: r(7);
  padding: r(10) 0;
}
.cloud__line {
  width: r(46);
  height: 1px;
  background: $ochre;
  opacity: 0.45;
}
.cloud__mark {
  width: r(7);
  height: r(7);
  border: 1px solid $ochre;
  transform: rotate(45deg);
  opacity: 0.6;
}
</style>
