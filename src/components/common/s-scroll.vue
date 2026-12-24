<script setup lang="ts">
/**
 * 竖轴：只有竖排书法主字，字背后一条极窄的竖向暖白渐弱底衬。
 *
 * 不用纸面、不用封泥点。底图本身是插画或实拍，糊一块纸上去就成了贴纸；
 * 渐变只比字宽一点、上浓下淡、四边柔化，远看像底图自然提亮了一条，
 * 字再加一层极淡的暖白光晕兜底，压在城市天际线或花瓣上都还能读。
 */
defineProps<{ text: string }>()
</script>

<template>
  <view class="scroll">
    <text class="scroll__text">{{ text }}</text>
  </view>
</template>

<style lang="scss" scoped>
.scroll {
  position: relative;
  width: r(58);
  padding: r(16) 0 r(18);
  display: flex;
  justify-content: center;
}
/* 字背后的渐弱底衬：比字略宽，上浓下淡，没有硬边 */
.scroll::before {
  content: '';
  position: absolute;
  left: r(10);
  right: r(10);
  top: r(2);
  bottom: 0;
  z-index: 0;
  border-radius: r(16);
  background: linear-gradient(
    180deg,
    rgba($paper, 0.34) 0%,
    rgba($paper, 0.22) 44%,
    rgba($paper, 0.07) 78%,
    rgba($paper, 0) 100%
  );
  pointer-events: none;
}
.scroll__text {
  position: relative;
  z-index: 1;
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-family: $brush;
  font-size: r(19);
  font-weight: 700;
  letter-spacing: r(6);
  line-height: 1.1;
  color: $ink;
  text-align: center;
  text-shadow: 0 0 r(5) rgba($paper, 0.55);
}
</style>
