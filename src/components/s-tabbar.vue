<script setup lang="ts">
/**
 * 底部导航。
 *
 * 没有用小程序原生 tabBar，因为设计上需要顶部那根短横线和小字排版，
 * 原生 tabBar 只能改颜色和图标。代价是切换页面要用 reLaunch（会重进页面）。
 *
 * 如果要换成原生 tabBar：在 pages.json 里配 tabBar 字段 + 准备 8 张 81x81 图标，
 * 然后把这里的 navigate() 换成 uni.switchTab。
 */
import SIcon from './s-icon.vue'

defineProps<{ current: 'home' | 'city' | 'ask' | 'me' }>()

const tabs = [
  { key: 'home', label: '首页', icon: 'home', path: '/pages/index/index' },
  { key: 'city', label: '城市', icon: 'city', path: '/pages/city/index' },
  { key: 'ask', label: '问牌牌', icon: 'ask', path: '/pages/ask/index' },
  { key: 'me', label: '我的', icon: 'me', path: '/pages/me/index' }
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
      <SIcon :name="t.icon" :size="23" :active="current === t.key" />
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
  background: #fffdf8;
  border-top: 1px solid $line;
  padding-bottom: env(safe-area-inset-bottom);
}
.tab {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: r(9) 0 r(8);
}
/* 选中态顶部那条短横线 */
.tab__dot {
  width: r(14);
  height: r(2);
  border-radius: r(2);
  background: transparent;
  margin-bottom: r(3);
}
.tab.on .tab__dot {
  background: $clay;
}
.tab__label {
  margin-top: r(3);
  font-size: r(10.5);
  color: $ink-3;
  letter-spacing: r(0.4);
}
.tab.on .tab__label {
  color: $clay;
  font-weight: 600;
}
</style>
