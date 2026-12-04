<script setup lang="ts">
/**
 * 选择城市。
 *
 * 定位失败、省外、想手动换城，三种场景都进这一页，页面只做一件事：
 * 把「定位结果」和「用户选择」的关系摆清楚，不让用户猜现在在哪个城市。
 *
 * 文案按定位状态分四种，超时和设备不可用不吓唬人，直接给手动入口。
 */
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import CityCard from '../../components/city/city-card.vue'
import SIcon from '../../components/common/s-icon.vue'
import { openLocationSettings } from '../../platform/location'
import { useCityStore } from '../../stores/city'
import { toast } from '../../utils/toast'

const cityStore = useCityStore()

const locating = computed(() => cityStore.locateState === 'locating')

const locateText = computed(() => {
  switch (cityStore.locateState) {
    case 'locating':
      return '正在定位…'
    case 'ok':
      return `已定位到${cityStore.locationCity?.name ?? '河南'}`
    case 'denied':
      return '定位权限被拒绝，可以手动选一座城'
    case 'timeout':
      return '定位超时了，重试一次或直接选城'
    case 'out_of_province':
      return '你当前不在河南省内，内容仍按河南展示'
    case 'unavailable':
      return '这台设备暂时拿不到定位，手动选城即可'
    default:
      return '还没定位，点右侧重新定位'
  }
})

const canOpenSetting = computed(() => cityStore.locateState === 'denied')

onShow(async () => {
  await cityStore.init()
})

async function locate() {
  if (locating.value) return
  const state = await cityStore.locate()
  if (state === 'ok') toast(`已定位到${cityStore.locationCity?.name ?? '河南'}`)
  else if (state === 'out_of_province') toast('当前位置不在河南省内')
  else if (state !== 'locating') toast('没定位成功，直接选城也可以')
}

/** 从首页/城市页进来都能返回；直接打开时回首页，避免停在空栈 */
function leave() {
  const pages = getCurrentPages()
  if (pages.length > 1) uni.navigateBack()
  else uni.reLaunch({ url: '/pages/culture/index' })
}

function pick(id: number) {
  cityStore.selectManually(id)
  leave()
}

function useRecommended() {
  cityStore.useRecommended()
  leave()
}
</script>

<template>
  <view class="page">
    <PageHeader title="选择城市" sub="河南 · 一座城一种味道" />

    <!-- 定位 -->
    <view class="locate">
      <view class="locate__head">
        <view class="locate__icon">
          <SIcon name="pin" :size="15" />
        </view>
        <view class="locate__body">
          <text class="locate__title">定位</text>
          <text class="locate__text">{{ locateText }}</text>
        </view>
        <view class="locate__btn" :class="{ off: locating }" @tap="locate">
          <text class="locate__btn-text">{{ locating ? '定位中' : '重新定位' }}</text>
        </view>
      </view>
      <view v-if="canOpenSetting" class="locate__link" @tap="openLocationSettings">
        <text class="locate__link-text">去系统设置里打开定位权限</text>
        <SIcon name="chevron-right" :size="12" />
      </view>
    </view>

    <!-- 推荐城市 -->
    <view v-if="cityStore.recommended" class="recommend">
      <view class="recommend__body">
        <text class="recommend__label">系统推荐</text>
        <text class="recommend__name">{{ cityStore.recommended.name }}</text>
        <text class="recommend__sub">{{ cityStore.recommended.subtitle }}</text>
      </view>
      <view
        v-if="cityStore.canUseRecommended"
        class="recommend__btn"
        @tap="useRecommended"
      >
        <text class="recommend__btn-text">使用推荐</text>
      </view>
      <view v-else class="recommend__on">
        <SIcon name="check" :size="14" :active="true" />
        <text class="recommend__on-text">正在使用</text>
      </view>
    </view>

    <!-- 城市列表 -->
    <view class="sec">
      <text class="sec__title">河南省内城市</text>
      <text class="sec__hint">{{ cityStore.list.length }} 座</text>
    </view>
    <view class="list">
      <CityCard
        v-for="c in cityStore.list"
        :key="c.id"
        :city="c"
        :active="c.id === cityStore.current.id"
        @pick="pick"
      />
    </view>

    <view class="foot">
      <text class="foot__text">省级内容（非遗、饮食通识）在任何城市都能看到</text>
      <text class="foot__text">切换城市只影响景点与地方内容，不会清空收藏</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(24);
}

/* 定位卡 */
.locate {
  margin: r(6) $gap-page 0;
  padding: r(13);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.locate__head {
  display: flex;
  align-items: center;
}
.locate__icon {
  width: r(30);
  height: r(30);
  border-radius: r(9);
  background: $celadon-soft;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.locate__body {
  flex: 1;
  min-width: 0;
  margin-left: r(9);
}
.locate__title {
  font-size: r(12.5);
  font-weight: 600;
  color: $ink;
}
.locate__text {
  display: block;
  margin-top: r(1);
  font-size: r(10.5);
  line-height: 1.5;
  color: $ink-3;
}
.locate__btn {
  flex: none;
  padding: r(6) r(11);
  border-radius: $radius-pill;
  border: 1px solid $clay;
}
.locate__btn.off {
  border-color: $line;
}
.locate__btn-text {
  font-size: r(10.5);
  color: $clay;
}
.locate__btn.off .locate__btn-text {
  color: $ink-3;
}
.locate__link {
  display: flex;
  align-items: center;
  margin-top: r(10);
  padding-top: r(9);
  border-top: 1px solid $line-2;
}
.locate__link-text {
  flex: 1;
  font-size: r(10.5);
  color: $clay;
}

/* 推荐 */
.recommend {
  display: flex;
  align-items: center;
  margin: r(10) $gap-page 0;
  padding: r(13);
  border-radius: $radius-card;
  background: $clay-soft;
}
.recommend__body {
  flex: 1;
  min-width: 0;
}
.recommend__label {
  font-size: r(9.5);
  letter-spacing: r(0.6);
  color: #8a5a4d;
}
.recommend__name {
  display: block;
  margin-top: r(2);
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  color: #6d3327;
}
.recommend__sub {
  display: block;
  margin-top: r(1);
  font-size: r(10.5);
  color: #8a5a4d;
}
.recommend__btn {
  flex: none;
  padding: r(7) r(13);
  border-radius: $radius-pill;
  background: $clay;
}
.recommend__btn-text {
  font-size: r(11);
  font-weight: 600;
  color: $ink-inverse;
}
.recommend__on {
  display: flex;
  align-items: center;
  flex: none;
}
.recommend__on-text {
  margin-left: r(3);
  font-size: r(10.5);
  color: #8a5a4d;
}

.list {
  margin: 0 $gap-page;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}

.foot {
  padding: r(16) $gap-page 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.foot__text {
  font-size: r(10);
  line-height: 1.9;
  color: $ink-3;
}
</style>
