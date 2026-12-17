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
import { USE_MOCK } from '../../services/config'
import { DEMO_USERS, findDemoUser } from '../../services/demo-users'
import { getActiveUserId, switchActiveUser } from '../../services/mock-session'
import { useCityStore } from '../../stores/city'
import { useUserStore } from '../../stores/user'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const cityStore = useCityStore()
const userStore = useUserStore()

const locating = computed(() => cityStore.locateState === 'locating')

/** 演示身份：一台手机存多个账号，切换即换视角 */
const demoUsers = DEMO_USERS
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

async function switchDemo(id: string) {
  if (id === activeUserId.value) return
  switchActiveUser(id)
  activeUserId.value = id
  await userStore.init(true)
  toast(`已切换到${findDemoUser(id)?.nickname ?? '演示账号'}`)
  uni.reLaunch({ url: '/pages/culture/index' })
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

function resetDemo() {
  uni.showModal({
    title: '重置演示数据？',
    content: '会清空好友、会话、绑定与全部设置，回到初始演示状态',
    confirmText: '重置',
    confirmColor: '#a8402e',
    success: (res) => {
      if (!res.confirm) return
      uni.clearStorageSync()
      uni.reLaunch({ url: '/pages/culture/index' })
    }
  })
}

function clearRecords() {
  uni.showModal({
    title: '清除本地记录？',
    content: '收藏、浏览记录和问答历史都会被删除，无法恢复',
    confirmText: '清除',
    confirmColor: '#a8402e',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await userStore.clearRecords()
        toast('已清除')
      } catch (e) {
        toast(errorText(e, '清除失败'))
      }
    }
  })
}

function signOut() {
  uni.showModal({
    title: '退出登录？',
    content: '退出后回到游客状态，收藏与问答记录仍留在本机',
    confirmText: '退出',
    confirmColor: '#a8402e',
    success: async (res) => {
      if (!res.confirm) return
      await userStore.signOut()
      uni.removeStorageSync('launch:shown')
      uni.reLaunch({ url: '/pages/launch/index' })
    }
  })
}

function feedback() {  uni.showModal({
    title: '意见反馈',
    content: '把问题发到 feedback@yichengyiwei.demo，点确定复制',
    confirmText: '确定',
    success: (res) => {
      if (!res.confirm) return
      uni.setClipboardData({ data: 'feedback@yichengyiwei.demo' })
    }
  })
}

function checkUpdate() {
  // #ifdef MP-WEIXIN
  const manager = uni.getUpdateManager()
  manager.onCheckForUpdate(() => {
    toast('已是最新版本')
  })
  manager.onUpdateReady(() => {
    toast('新版本已就绪，重启后生效')
  })
  // #endif
  // #ifndef MP-WEIXIN
  toast('网页版无需更新')
  // #endif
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
        <view class="row" @tap="signOut">
          <text class="row__label row__label--danger">退出登录</text>
          <text class="row__value">{{ userStore.me?.nickname ?? '' }}</text>
          <SIcon name="chevron-right" :size="14" />
        </view>
      </view>
    </block>

    <!-- 演示与数据：非 mock 模式整块隐藏 -->
    <block v-if="USE_MOCK">
      <view class="sec">
        <text class="sec__title">演示与数据</text>
      </view>
      <view class="sec sec--sub">
        <text class="sec__title sec__title--sub">切换演示身份</text>
        <text class="sec__hint">本机存了多个演示账号，切换即换视角</text>
      </view>
      <view class="list">
        <view v-for="u in demoUsers" :key="u.id" class="row" @tap="switchDemo(u.id)">
          <view class="seal">
            <text class="seal__text">{{ u.seal }}</text>
          </view>
          <view class="row__body">
            <text class="row__label">{{ u.nickname }}</text>
            <text class="row__sub">{{ u.serial }} · {{ u.cityName }}</text>
          </view>
          <SIcon v-if="u.id === activeUserId" name="check" :size="15" />
        </view>
      </view>
      <view class="list list--gap">
        <view class="row" @tap="resetDemo">
          <text class="row__label row__label--danger">重置演示数据</text>
        </view>
        <view class="row" @tap="clearRecords">
          <text class="row__label row__label--danger">清除本地记录</text>
          <text class="row__value">收藏 · 浏览 · 问答</text>
        </view>
      </view>
      <text class="sec__hint sec__hint--line">仅演示版本可见</text>
    </block>

    <!-- 帮助与关于 -->
    <view class="sec">
      <text class="sec__title">帮助与关于</text>
    </view>
    <view class="list">
      <view class="row" @tap="feedback">
        <text class="row__label">意见反馈</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="checkUpdate">
        <text class="row__label">检查更新</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row">
        <text class="row__label">一城一味</text>
        <text class="row__value">v0.5.0 演示版</text>
      </view>
      <view class="row">
        <text class="row__label">备案信息</text>
        <text class="row__value">演示版 · 未备案</text>
      </view>
    </view>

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
