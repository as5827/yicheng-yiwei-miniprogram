<script setup lang="ts">
/**
 * 设置。
 *
 * 分组：城市、通知与权限、隐私、演示与数据、帮助与关于。
 *
 * 城市这块只放「和定位有关」的操作，选城本身仍在 city/select 页：
 * 城市列表拉取、定位状态提示只写一份。
 */
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import { openLocationSettings } from '../../platform/location'
import { listAccounts } from '../../services/accounts'
import { getActiveUserId, switchActiveUser } from '../../services/mock-session'
import { useCityStore } from '../../stores/city'
import { useUserStore } from '../../stores/user'
import { toast } from '../../utils/toast'

const cityStore = useCityStore()
const userStore = useUserStore()

const locating = computed(() => cityStore.locateState === 'locating')

/** 当前账号 id */
const activeUserId = ref(getActiveUserId())

const notifyOn = ref(true)
const personalizedOn = ref(true)

function readPref(key: string): boolean {
  try {
    const raw = uni.getStorageSync(key)
    if (raw === '' || raw === undefined || raw === null) return true
    return Boolean(raw)
  } catch (e) {
    console.warn('[settings] 读取本地偏好失败', e)
    return true
  }
}

onShow(async () => {
  activeUserId.value = getActiveUserId()
  notifyOn.value = readPref('pref:notify')
  personalizedOn.value = readPref('pref:personalized')
  await cityStore.init()
  await userStore.init()
})

function switchAccount() {
  uni.navigateTo({ url: '/pages-sub/user/switch-account' })
}

async function relocate() {
  if (locating.value) return
  const state = await cityStore.locate()
  if (state === 'ok') toast(`已定位到${cityStore.locationCity?.name ?? '河南'}`)
  else if (state === 'out_of_province') toast('当前位置不在河南省内')
  else toast('没定位成功，可以手动选城')
}

function goSelect() {
  uni.navigateTo({ url: '/pages/city/select' })
}

function resetCity() {
  cityStore.resetSelection()
  toast('已恢复默认城市')
}

function toggleNotify() {
  notifyOn.value = !notifyOn.value
  uni.setStorageSync('pref:notify', notifyOn.value)
}

function togglePersonalized() {
  personalizedOn.value = !personalizedOn.value
  uni.setStorageSync('pref:personalized', personalizedOn.value)
}

function openSystemSettings() {
  uni.openSetting({})
}

function goAgreement() {
  uni.navigateTo({ url: '/pages-sub/legal/agreement' })
}

function goPrivacy() {
  uni.navigateTo({ url: '/pages-sub/legal/privacy' })
}

function signOut() {
  uni.showModal({
    title: '退出登录？',
    content: '退出当前账号后将自动切换到另一个演示账号',
    confirmText: '退出',
    confirmColor: '#a8402e',
    success: async (res) => {
      if (!res.confirm) return
      const all = listAccounts()
      const others = all.filter((u) => u.id !== activeUserId.value)
      const next = others[0] ?? all[0]
      switchActiveUser(next.id)
      await userStore.init(true)
      toast('已退出当前账号')
      uni.reLaunch({ url: '/pages/culture/index' })
    }
  })
}
</script>

<template>
  <view class="page">
    <PageHeader title="设置" sub="城市偏好与本地数据" />

    <!-- 城市 -->
    <view class="sec">
      <text class="sec__title">城市</text>
    </view>
    <view class="list">
      <view class="row">
        <text class="row__label">当前城市</text>
        <text class="row__value">{{ cityStore.current.name }} · {{ cityStore.sourceLabel }}</text>
      </view>
      <view class="row" @tap="relocate">
        <text class="row__label">重新定位</text>
        <text class="row__value">{{ locating ? '定位中…' : cityStore.locationCity?.name ?? '未定位' }}</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="goSelect">
        <text class="row__label">选择城市</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="resetCity">
        <text class="row__label">恢复默认城市</text>
        <text class="row__value">定位会重新生效</text>
      </view>
    </view>
    <text class="sec__hint sec__hint--line">决定首页推荐与图鉴默认打开哪一座</text>

    <!-- 通知与权限 -->
    <view class="sec">
      <text class="sec__title">通知与权限</text>
    </view>
    <view class="list">
      <view class="row" @tap="toggleNotify">
        <text class="row__label">新消息提醒</text>
        <text class="row__value">{{ notifyOn ? '已开启' : '已关闭' }}</text>
      </view>
      <view v-if="cityStore.locateState === 'denied'" class="row" @tap="openLocationSettings">
        <text class="row__label">定位权限</text>
        <text class="row__value row__value--link">去系统设置打开</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <!-- #ifdef MP-WEIXIN -->
      <view class="row" @tap="openSystemSettings">
        <text class="row__label">相册与相机</text>
        <text class="row__value">去系统设置</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <!-- #endif -->
    </view>
    <text class="sec__hint sec__hint--line">仅记录在本机，正式版接入订阅消息</text>

    <!-- 隐私 -->
    <view class="sec">
      <text class="sec__title">隐私</text>
    </view>
    <view class="list">
      <view class="row" @tap="goAgreement">
        <text class="row__label">用户协议</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="goPrivacy">
        <text class="row__label">隐私政策</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="togglePersonalized">
        <text class="row__label">个性化推荐</text>
        <text class="row__value">{{ personalizedOn ? '已开启' : '已关闭' }}</text>
      </view>
    </view>
    <text class="sec__hint sec__hint--line">关闭后，首页与问牌牌不再按浏览记录排序</text>

    <!-- 账号 -->
    <block v-if="!userStore.isGuest">
      <view class="sec">
        <text class="sec__title">账号</text>
      </view>
      <view class="list">
        <view class="row" @tap="switchAccount">
          <text class="row__label">切换账号</text>
          <text class="row__value">{{ userStore.me?.nickname ?? '' }}</text>
          <SIcon name="chevron-right" :size="14" />
        </view>
        <view class="row" @tap="signOut">
          <text class="row__label row__label--danger">退出登录</text>
          <SIcon name="chevron-right" :size="14" />
        </view>
      </view>
    </block>

    <view class="foot">
      <text class="foot__text">当前为演示数据，内容仅限河南省</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.list {
  margin: 0 $gap-page;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}
.list--gap {
  margin-top: r(10);
}
.sec--sub {
  margin: r(14) 0 r(10);
  align-items: center;
}
.sec__title--sub {
  font-size: r(14);
  padding-left: 0;
}
.sec__hint {
  font-size: $fs-meta;
  color: $ink-3;
}
.sec__hint--line {
  display: block;
  padding: r(8) $gap-page 0;
  line-height: 1.6;
}

.row {
  display: flex;
  align-items: center;
  min-height: r(46);
  padding: r(11) r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.row__label {
  flex: 1;
  font-size: r(13);
  color: $ink;
}
.row__label--danger {
  color: $clay;
}
.row__value {
  margin-right: r(4);
  font-size: r(11);
  color: $ink-3;
}
.row__value--link {
  color: $clay;
}
.row__body {
  flex: 1;
  min-width: 0;
}
.row__sub {
  display: block;
  margin-top: r(1);
  font-size: r(10);
  color: $ink-3;
}
.seal {
  width: r(30);
  height: r(30);
  margin-right: r(9);
  border-radius: r(8);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.seal__text {
  font-family: $serif;
  font-size: r(14);
  font-weight: 700;
  color: $ink-inverse;
}
.foot {
  padding: r(20) $gap-page 0;
  display: flex;
  justify-content: center;
}
.foot__text {
  font-size: r(10);
  color: $ink-3;
}
</style>
