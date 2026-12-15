<script setup lang="ts">
/**
 * 二级页导航头。
 *
 * 自绘导航栏要自己补状态栏高度，所以状态栏高度统一从 app store 取，
 * 页面模板里不用再关心 getSystemInfo。
 */
import { useAppStore } from '../../stores/app'
import SIcon from './s-icon.vue'

withDefaults(defineProps<{ title: string; sub?: string; back?: boolean }>(), {
  sub: '',
  back: true
})

const emit = defineEmits<{ (e: 'back'): void }>()
const app = useAppStore()

function onBack() {
  emit('back')
  const pages = getCurrentPages()
  if (pages.length > 1) uni.navigateBack()
  else uni.reLaunch({ url: '/pages/culture/index' })
}
</script>

<template>
  <view class="hdr" :style="{ paddingTop: app.system.statusBarHeight + 'px' }">
    <view class="hdr__inner">
      <view v-if="back" class="hdr__btn" @tap="onBack">
        <SIcon name="back" :size="18" />
      </view>
      <view class="hdr__main" :class="{ 'hdr__main--indent': back }">
        <text class="hdr__title">{{ title }}</text>
        <text v-if="sub" class="hdr__sub">{{ sub }}</text>
      </view>
      <view class="hdr__right">
        <slot name="right" />
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.hdr {
  background: $paper;
}
.hdr__inner {
  display: flex;
  align-items: center;
  padding: r(6) r(16) r(10);
}
/* #ifndef H5 */
.hdr__inner {
  padding-right: 104px;
  min-height: 48px;
}
/* #endif */
.hdr__btn {
  width: r(32);
  height: r(32);
  border-radius: 50%;
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.hdr__main {
  flex: 1;
  min-width: 0;
}
.hdr__main--indent {
  margin-left: r(10);
}
.hdr__title {
  font-family: $serif;
  font-size: r(20);
  font-weight: 700;
  letter-spacing: r(1);
  color: $ink;
}
.hdr__sub {
  display: block;
  margin-top: r(2);
  font-size: r(10.5);
  color: $ink-3;
}
.hdr__right {
  flex: none;
  display: flex;
  align-items: center;
}
</style>
