<script setup lang="ts">
/**
 * 底部导航。
 *
 * 没有用小程序原生 tabBar，因为设计上需要顶部那根短横线和小字排版，
 * 原生 tabBar 只能改颜色和图标。代价是切换页面要用 reLaunch（会重进页面）。
 */
import SIcon from './s-icon.vue'

defineProps<{ current: 'culture' | 'city' | 'community' | 'user' }>()

const tabs = [
  { key: 'culture', label: '香文化', icon: 'home', path: '/pages/culture/index' },
  { key: 'city', label: '城市', icon: 'city', path: '/pages-sub/city/atlas' },
  { key: 'community', label: '社群', icon: 'community', path: '/pages/community/index' },
  { key: 'user', label: '我的', icon: 'me', path: '/pages/user/index' }
] as const

function navigate(key: string, path: string, current: string) {
  if (key === current) return
  // reLaunch 会清掉页面栈，来回切不叠页
  uni.reLaunch({ url: path })
}
</script>

<template>
  <view class="tabbar">
    <view
      v-for="t in tabs"
      :key="t.key"
      class="tab"
      :class="{ on: current === t.key }"
      @tap="navigate(t.key, t.path, current)"
    >
      <view class="tab__dot" />
      <view class="tab__icon">
        <SIcon :name="t.icon" :size="22" :active="current === t.key" />
      </view>
      <text class="tab__label">{{ t.label }}</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  display: flex;
  background: $paper-2;
  border-top: 1px solid $line;
  box-shadow: 0 r(-4) r(18) rgba(91, 43, 23, 0.08);
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}
.tab {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: r(8) 0 r(8);
}
/* 选中态顶部那条短横线 */
.tab__dot {
  width: r(14);
  height: r(2);
  border-radius: r(2);
  background: transparent;
  margin-bottom: r(4);
}
.tab.on .tab__dot {
  width: r(18);
  background: $celadon;
}
.tab__icon {
  height: r(25);
  display: flex;
  align-items: center;
  justify-content: center;
}
.tab.on .tab__icon {
  width: r(38);
  border-radius: r(13);
  background: $celadon-soft;
}
.tab__label {
  margin-top: r(4);
  font-family: $serif;
  font-size: r(11);
  line-height: 1.2;
  color: $ink-3;
  letter-spacing: r(0.5);
}
.tab.on .tab__label {
  color: $celadon;
  font-weight: 700;
}
</style>
