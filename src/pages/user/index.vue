<script setup lang="ts">
/**
 * 我的。
 *
 * 三个数字各来自一处，不重复计算：
 *   收藏 / 浏览 → user store
 *   问答        → 会话列表长度（后端口径与历史页一致）
 *
 * 收藏、浏览、问答历史都是独立页面，不再用底部弹层：
 * 条目会越积越多，弹层里滚动和返回手势都不好用。
 */
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/common/s-icon.vue'
import SAvatar from '../../components/common/s-avatar.vue'
import STabBar from '../../components/common/s-tabbar.vue'
import { listConversations } from '../../services/ai'
import { listPlaques } from '../../services/plaque'
import type { BoundPlaque } from '../../services/types'
import { useAppStore } from '../../stores/app'
import { useCityStore } from '../../stores/city'
import { useUserStore } from '../../stores/user'
import { toast } from '../../utils/toast'

const app = useAppStore()
const userStore = useUserStore()
const cityStore = useCityStore()

/** 已点亮的城：城市足迹只列这些 */
const litCities = computed(() => cityStore.list.filter((c) => c.enabled))
/** 足迹印章色轮换：朱砂、赭石、青绿 */
const SEAL_TONES = ['clay', 'ochre', 'celadon'] as const

const sessions = ref(0)
const plaques = ref(0)
const latestPlaque = ref<BoundPlaque | null>(null)

/** 头像印字固定为昵称首字 */
const avatarChar = computed(() => {
  const nick = userStore.me?.nickname || app.profile.nickname || ''
  return nick.trim().slice(0, 1) || '香'
})

onShow(async () => {
  await userStore.init()
  await cityStore.init()
  app.loadProfile()
  try {
    sessions.value = (await listConversations()).length
  } catch (e) {
    console.warn('[user] 会话数拉取失败', e)
  }
  try {
    const mine = await listPlaques()
    plaques.value = mine.length
    latestPlaque.value = mine[0] ?? null
  } catch (e) {
    console.warn('[user] 香牌数拉取失败', e)
  }
})

function go(url: string) {
  uni.navigateTo({ url })
}

function editProfile() {
  if (userStore.isGuest) return
  uni.navigateTo({ url: '/pages-sub/user/profile' })
}

/** 整卡点击：游客去登录，已登录去编辑资料 */
function onProfileTap() {
  if (userStore.isGuest) void toggleAuth()
  else editProfile()
}

function openAbout() {
  uni.navigateTo({ url: '/pages-sub/about/index' })
}

function goCity(id: number) {
  cityStore.selectManually(id)
  uni.reLaunch({ url: '/pages/city/index' })
}

async function toggleAuth() {
  if (userStore.isGuest) {
    await userStore.signIn()
    toast(userStore.isGuest ? '当前环境不支持登录，仍是游客' : '已登录')
  } else {
    await userStore.signOut()
    uni.removeStorageSync('launch:shown')
    uni.reLaunch({ url: '/pages/launch/index' })
  }
}

</script>

<template>
  <view class="page">
    <view class="head" :style="{ paddingTop: app.system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <text class="head__title">我的</text>
      </view>
    </view>

    <!-- 身份卡：整行可点，右侧只留一个箭头，编辑与退出都进下层 -->
    <view class="profile" @tap="onProfileTap">
      <view class="profile__avatar-wrap">
        <image
          v-if="userStore.me?.avatar"
          class="profile__avatar"
          :src="userStore.me.avatar"
          mode="aspectFill"
        />
        <SAvatar
          v-else
          :char="userStore.isGuest ? '香' : avatarChar"
          :tone="app.profile.sealTone"
          :size="48"
        />
      </view>
      <view class="profile__body">
        <text class="profile__name">{{ userStore.isGuest ? '游客' : (userStore.me?.nickname || '香友') }}</text>
        <text class="profile__sub">
          {{ userStore.isGuest ? '游客模式 · 登录后同步收藏与问答' : '已登录 · 记录会跟随账号' }}
        </text>
        <text v-if="!userStore.isGuest" class="profile__serial">香友编号 {{ userStore.me?.serial ?? '--' }}</text>
      </view>
      <view class="profile__actions">
        <view v-if="userStore.isGuest" class="profile__btn" @tap.stop="toggleAuth">
          <text class="profile__btn-text">登录</text>
        </view>
        <SIcon v-else name="chevron-right" :size="15" />
      </view>
    </view>

    <!-- 我的香牌：保留横幅设计，突出数量与最近绑定 -->
    <view class="case" @tap="go('/pages-sub/plaque/list')">
      <image class="case__art" src="/static/scent/butterfly.jpg" mode="aspectFill" />
      <view class="case__body">
        <text class="case__label">我的香牌</text>
        <view class="case__count">
          <text class="case__num">{{ plaques }}</text>
          <text class="case__unit">枚</text>
        </view>
        <text class="case__meta">{{
          plaques
            ? latestPlaque
              ? `最近绑定 · ${latestPlaque.cityName}《${latestPlaque.name}》`
              : '查看香韵、搭配与养护'
            : '还没有绑定香牌，去绑一枚吧'
        }}</text>
      </view>
      <view class="case__manage">
        <text class="case__manage-text">{{ plaques ? '管理' : '去绑定' }}</text>
        <SIcon name="chevron-right" :size="12" />
      </view>
    </view>

    <!-- 三个数字 -->
    <view class="stats">
      <view class="stat" @tap="go('/pages-sub/user/collections')">
        <text class="stat__num">{{ userStore.collectionCount }}</text>
        <text class="stat__label">收藏</text>
        <view class="stat__sep" />
      </view>
      <view class="stat" @tap="go('/pages-sub/user/history')">
        <text class="stat__num">{{ userStore.historyCount }}</text>
        <text class="stat__label">浏览记录</text>
        <view class="stat__sep" />
      </view>
      <view class="stat" @tap="go('/pages-sub/ai/history')">
        <text class="stat__num">{{ sessions }}</text>
        <text class="stat__label">问答历史</text>
      </view>
    </view>

    <view class="group">
      <text class="group__title">我的城市足迹</text>
      <text class="group__hint">已点亮 {{ litCities.length }} / 18 城</text>
    </view>
    <view class="rows">
      <view
        class="row"
        v-for="(c, i) in litCities"
        :key="c.id"
        @tap="goCity(c.id)"
      >
        <view class="row__seal" :class="'row__seal--' + SEAL_TONES[i % SEAL_TONES.length]">{{
          c.name.slice(0, 1)
        }}</view>
        <text class="row__label">{{ c.name }}</text>
        <text class="row__hint">{{ c.subtitle }}</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
    </view>

    <view class="rows">
      <view class="row" @tap="go('/pages-sub/user/settings')">
        <view class="row__icon"><SIcon name="settings" :size="17" /></view>
        <text class="row__label">设置</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="openAbout">
        <view class="row__icon"><SIcon name="info" :size="17" /></view>
        <text class="row__label">关于一城一味</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
    </view>

    <view class="foot">
      <text class="foot__text">内容仅限河南省 · 资料经人工审核</text>
    </view>

    <STabBar current="user" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(92)} + env(safe-area-inset-bottom));
}

.head__inner {
  padding: r(8) $gap-page r(6);
}

.profile {
  display: flex;
  align-items: center;
  margin: r(18) $gap-page 0;
  padding: r(14);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
  box-shadow: $shadow-card;
}
.profile__avatar-wrap {
  width: r(54);
  height: r(54);
  flex: none;
  border-radius: r(13);
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
}
.profile__avatar {
  width: r(48);
  height: r(48);
  border-radius: r(9);
  display: block;
  background: $paper-3;
}
.profile__body {
  flex: 1;
  min-width: 0;
  margin-left: r(11);
}
.profile__name {
  display: block;
  font-family: $serif;
  font-size: r(19);
  font-weight: 700;
  letter-spacing: r(0.5);
  color: $ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.profile__sub {
  display: block;
  margin-top: r(3);
  font-size: $fs-caption;
  color: $ink-2;
}
.profile__serial {
  display: block;
  margin-top: r(5);
  font-size: r(9.5);
  letter-spacing: r(0.3);
  color: $ink-3;
}
.profile__actions {
  flex: none;
  display: flex;
  align-items: center;
}
.profile__btn {
  flex: none;
  padding: r(6) r(13);
  border-radius: $radius-pill;
  background: transparent;
  border: 1px solid $line;
}
.profile__btn-text {
  font-size: r(11.5);
  color: $ink-2;
  font-weight: 600;
}

.case {
  position: relative;
  display: flex;
  align-items: center;
  margin: r(14) $gap-page 0;
  padding: r(15) r(14);
  border-radius: $radius-card;
  border: 1px solid $clay;
  background: $clay;
  box-shadow: 0 r(3) 0 rgba(141, 42, 34, 0.45);
  overflow: hidden;
}
.case__art {
  position: absolute;
  right: r(-6);
  top: r(-20);
  width: r(126);
  height: r(126);
  opacity: 0.22;
}
.case__body {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  padding-right: r(46);
}
.case__label {
  display: block;
  font-size: $fs-caption;
  letter-spacing: r(0.8);
  color: rgba($paper, 0.85);
}
.case__count {
  display: flex;
  align-items: baseline;
  margin-top: r(2);
}
.case__num {
  font-family: $serif;
  font-size: r(28);
  font-weight: 700;
  line-height: 1.15;
  color: $paper-2;
}
.case__unit {
  margin-left: r(3);
  font-family: $serif;
  font-size: r(13);
  color: rgba($paper, 0.85);
}
.case__meta {
  display: block;
  margin-top: r(4);
  font-size: r(10.5);
  line-height: 1.45;
  color: rgba($paper, 0.85);
}
.case__manage {
  position: relative;
  z-index: 1;
  flex: none;
  display: flex;
  align-items: center;
  padding: r(6) r(10);
  border-radius: $radius-pill;
  background: rgba($paper, 0.92);
  border: 1px solid rgba($paper, 0.92);
}
.case__manage-text {
  margin-right: r(2);
  font-size: r(10.5);
  font-weight: 600;
  color: $clay;
}
.stats {
  display: flex;
  align-items: flex-start;
  margin: r(12) $gap-page 0;
  padding: r(14) 0;
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
  box-shadow: $shadow-card;
}
.stat {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.stat__num {
  font-family: $serif;
  font-size: r(21);
  font-weight: 700;
  line-height: 1.2;
  color: $ink;
}
.stat__label {
  margin-top: r(2);
  font-size: r(10.5);
  color: $ink-2;
}
.stat__sep {
  position: absolute;
  right: 0;
  top: r(4);
  width: 1px;
  height: r(38);
  background: $line;
}

.group {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: r(16) $gap-page r(7);
}
.group__title {
  font-family: $serif;
  font-size: r(14);
  font-weight: 700;
  letter-spacing: r(1);
  color: $ink;
}
.group__hint {
  font-size: r(11);
  font-family: $serif;
  color: $ink-3;
}
.rows {
  margin: r(12) $gap-page 0;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
  box-shadow: $shadow-card;
}
.group + .rows {
  margin-top: 0;
}
.row {
  display: flex;
  align-items: center;
  padding: r(13) r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.row__icon {
  width: r(26);
  height: r(26);
  border-radius: r(8);
  background: $celadon-soft;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.row__seal {
  width: r(30);
  height: r(30);
  border-radius: r(6);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  font-family: $serif;
  font-size: r(14);
  font-weight: 700;
  color: $paper-2;
  transform: rotate(-3deg);
}
.row__seal--clay {
  background: $clay;
}
.row__seal--ochre {
  background: $ochre;
}
.row__seal--celadon {
  background: $celadon;
}
.row__label {
  flex: 1;
  margin-left: r(10);
  font-size: r(13);
  color: $ink;
}
.row__hint {
  margin-right: r(4);
  font-size: r(11);
  color: $ink-3;
}

.foot {
  margin-top: r(20);
  display: flex;
  flex-direction: column;
  align-items: center;
}
.foot__text {
  font-size: r(9.5);
  color: $ink-3;
  opacity: 0.85;
  line-height: 1.9;
}
</style>
