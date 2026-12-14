<script setup lang="ts">
/**
 * 设置。
 *
 * 分四块：城市偏好、账号、本地记录、关于。
 *
 * 城市这块只放「和定位有关」的操作，选城本身仍在 city/select 页：
 * 城市列表拉取、定位状态提示只写一份。
 */
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import { chooseImage } from '../../platform/media'
import { openLocationSettings } from '../../platform/location'
import { useCityStore } from '../../stores/city'
import { useUserStore } from '../../stores/user'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const cityStore = useCityStore()
const userStore = useUserStore()

const locating = computed(() => cityStore.locateState === 'locating')

onShow(async () => {
  await cityStore.init()
  await userStore.init()
})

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

async function changeAvatar() {
  const paths = await chooseImage(1)
  if (!paths.length) return
  try {
    await userStore.updateProfile({ avatar: paths[0] })
    toast('头像已更新')
  } catch (e) {
    toast(errorText(e, '头像更新失败'))
  }
}

async function toggleAuth() {
  if (userStore.isGuest) {
    await userStore.signIn()
    toast(userStore.isGuest ? '当前环境不支持登录，仍是游客' : '已登录')
  } else {
    await userStore.signOut()
    toast('已退出登录')
  }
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

function about() {
  uni.showModal({
    title: '关于一城一味',
    content: '河南地域文化导览 Demo v0.4.0\n内容仅限河南省，资料经人工审核。',
    showCancel: false,
    confirmText: '知道了'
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
      <view v-if="cityStore.locateState === 'denied'" class="row" @tap="openLocationSettings">
        <text class="row__label">定位权限</text>
        <text class="row__value row__value--link">去系统设置打开</text>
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

    <!-- 账号 -->
    <view class="sec">
      <text class="sec__title">账号</text>
    </view>
    <view class="list">
      <view class="row" @tap="changeAvatar">
        <text class="row__label">头像</text>
        <image
          v-if="userStore.me?.avatar"
          class="row__avatar"
          :src="userStore.me.avatar"
          mode="aspectFill"
        />
        <text v-else class="row__value">未设置</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row">
        <text class="row__label">香友编号</text>
        <text class="row__value">{{ userStore.me?.serial ?? '--' }}</text>
      </view>
      <view class="row" @tap="toggleAuth">
        <text class="row__label">{{ userStore.isGuest ? '登录' : '退出登录' }}</text>
        <text class="row__value">{{ userStore.me?.nickname ?? '游客' }}</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
    </view>

    <!-- 本地记录 -->
    <view class="sec">
      <text class="sec__title">本地记录</text>
    </view>
    <view class="list">
      <view class="row" @tap="clearRecords">
        <text class="row__label row__label--danger">清除本地记录</text>
        <text class="row__value">收藏 · 浏览 · 问答</text>
      </view>
    </view>

    <!-- 关于 -->
    <view class="sec">
      <text class="sec__title">关于</text>
    </view>
    <view class="list">
      <view class="row" @tap="about">
        <text class="row__label">一城一味</text>
        <text class="row__value">v0.4.0 演示版</text>
        <SIcon name="chevron-right" :size="14" />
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
.row__avatar {
  width: r(30);
  height: r(30);
  border-radius: r(8);
  margin-right: r(6);
  background: $paper-3;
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
