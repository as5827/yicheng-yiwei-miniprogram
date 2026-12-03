<script setup lang="ts">
/**
 * 我的。
 *
 * Demo 里是游客态：收藏和浏览记录都来自本地存储（services/mock.ts 里写的）。
 * 三个数字（收藏/浏览/问答）分别来自 user store 和 ask store，不要重复计算。
 *
 * 收藏和浏览记录点开是底部弹层，内容由列表接口返回，不是把 store 里的 id 拿来渲染。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/s-icon.vue'
import STabBar from '../../components/s-tabbar.vue'
import SSheet from '../../components/s-sheet.vue'
import SEmpty from '../../components/s-empty.vue'
import { listCollections, listHistory } from '../../services/api'
import type { ArticleListItem, HistoryItem } from '../../services/types'
import { useAskStore } from '../../stores/ask'
import { useUserStore } from '../../stores/user'
import { system } from '../../utils/system'
import { toast } from '../../utils/toast'

const userStore = useUserStore()
const askStore = useAskStore()

const sheet = ref<'collections' | 'history' | ''>('')
const collections = ref<ArticleListItem[]>([])
const history = ref<HistoryItem[]>([])

const stats = [
  { key: 'collections', label: '收藏' },
  { key: 'history', label: '浏览' },
  { key: 'asked', label: '问答' }
]

function statValue(key: string) {
  if (key === 'collections') return userStore.collectionCount
  if (key === 'history') return userStore.historyCount
  return askStore.asked
}

onShow(async () => {
  await userStore.init()
})

async function openSheet(which: 'collections' | 'history') {
  sheet.value = which
  try {
    if (which === 'collections') collections.value = await listCollections()
    else history.value = await listHistory()
  } catch (e) {
    toast(e instanceof Error ? e.message : '加载失败')
  }
}

function closeSheet() {
  sheet.value = ''
}

function openArticle(id: string) {
  sheet.value = ''
  uni.navigateTo({ url: `/pages/article/index?id=${id}` })
}

function login() {
  toast('Demo 未接微信登录，正式版走 wx.login + 后端换取会话')
}

function about() {
  uni.showModal({
    title: '关于一城一味',
    content: '河南地域文化导览 Demo v0.2.0\n内容仅限河南省，资料经人工审核。',
    showCancel: false,
    confirmText: '知道了'
  })
}

function settings() {
  toast('设置页还没做，先放着')
}
</script>

<template>
  <view class="page">
    <view class="head" :style="{ paddingTop: system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <text class="head__title">我的</text>
      </view>
    </view>

    <!-- 身份卡 -->
    <view class="profile">
      <view class="seal">
        <text class="seal__text">味</text>
      </view>
      <view class="profile__body">
        <text class="profile__name">{{ userStore.me?.nickname ?? '游客' }}</text>
        <text class="profile__sub">登录后同步收藏与问答</text>
      </view>
      <view class="profile__btn" @tap="login">
        <text class="profile__btn-text">微信登录</text>
      </view>
    </view>

    <!-- 三个数字 -->
    <view class="stats">
      <view v-for="(s, i) in stats" :key="s.key" class="stat" @tap="s.key === 'asked' ? null : openSheet(s.key as 'collections' | 'history')">
        <text class="stat__num">{{ statValue(s.key) }}</text>
        <text class="stat__label">{{ s.label }}</text>
        <view v-if="i < stats.length - 1" class="stat__sep" />
      </view>
    </view>

    <!-- 列表入口 -->
    <view class="rows">
      <view class="row" @tap="openSheet('collections')">
        <view class="row__icon"><SIcon name="bookmark" :size="17" /></view>
        <text class="row__label">我的收藏</text>
        <text class="row__hint">{{ userStore.collectionCount }} 条</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="openSheet('history')">
        <view class="row__icon"><SIcon name="history" :size="17" /></view>
        <text class="row__label">浏览记录</text>
        <text class="row__hint">{{ userStore.historyCount }} 条</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="toast('问答历史还在做，先看问牌牌页里的会话')">
        <view class="row__icon"><SIcon name="ask" :size="17" /></view>
        <text class="row__label">问答历史</text>
        <text class="row__hint">{{ askStore.asked }} 次</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
    </view>

    <view class="rows">
      <view class="row" @tap="settings">
        <view class="row__icon"><SIcon name="settings" :size="17" /></view>
        <text class="row__label">设置</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
      <view class="row" @tap="about">
        <view class="row__icon"><SIcon name="info" :size="17" /></view>
        <text class="row__label">关于一城一味</text>
        <text class="row__hint">v0.2.0</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
    </view>

    <view class="foot">
      <text class="foot__text">一城一味 v0.2.0 · 演示版</text>
      <text class="foot__text">内容仅限河南省 · 资料经人工审核</text>
    </view>

    <!-- 收藏 -->
    <SSheet :show="sheet === 'collections'" title="我的收藏" :sub="`${collections.length} 条`" @update:show="closeSheet">
      <SEmpty v-if="!collections.length" text="还没收藏过内容" hint="在文章详情页点右下角的收藏" />
      <view v-for="a in collections" :key="a.id" class="sheetrow" @tap="openArticle(a.id)">
        <text class="sheetrow__title">{{ a.title }}</text>
        <text class="sheetrow__sub">{{ a.tag }} · {{ a.minutes }} 分钟</text>
      </view>
    </SSheet>

    <!-- 浏览记录 -->
    <SSheet :show="sheet === 'history'" title="浏览记录" :sub="`${history.length} 条`" @update:show="closeSheet">
      <SEmpty v-if="!history.length" text="还没有浏览记录" hint="看过的内容会自动记在这里" />
      <view v-for="h in history" :key="h.id" class="sheetrow" @tap="openArticle(h.id)">
        <text class="sheetrow__title">{{ h.title }}</text>
        <text class="sheetrow__sub">{{ h.tag }}</text>
      </view>
    </SSheet>

    <STabBar current="me" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(70);
}

.head {
  background: $paper;
}
.head__inner {
  padding: r(8) r(18) r(6);
}
.head__title {
  font-family: $serif;
  font-size: r(22);
  font-weight: 700;
  letter-spacing: r(1);
  color: $ink;
}

/* 身份卡 */
.profile {
  display: flex;
  align-items: center;
  margin: r(6) r(18) 0;
  padding: r(14);
  border-radius: r(16);
  background: $paper-2;
  border: 1px solid $line;
}
.seal {
  width: r(44);
  height: r(44);
  border-radius: r(10);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.seal__text {
  font-family: $serif;
  font-size: r(24);
  font-weight: 700;
  color: #fff;
}
.profile__body {
  flex: 1;
  margin-left: r(11);
}
.profile__name {
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  color: $ink;
}
.profile__sub {
  display: block;
  margin-top: r(2);
  font-size: r(10.5);
  color: $ink-3;
}
.profile__btn {
  padding: r(6) r(13);
  border-radius: r(999);
  border: 1px solid $clay;
  flex: none;
}
.profile__btn-text {
  font-size: r(11.5);
  color: $clay;
  font-weight: 600;
}

/* 数字 */
.stats {
  display: flex;
  margin: r(12) r(18) 0;
  padding: r(13) 0;
  border-radius: r(14);
  background: $paper-2;
  border: 1px solid $line;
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
  font-size: r(19);
  font-weight: 700;
  color: $ink;
}
.stat__label {
  margin-top: r(2);
  font-size: r(10.5);
  color: $ink-3;
}
.stat__sep {
  position: absolute;
  right: 0;
  top: r(4);
  width: 1px;
  height: r(24);
  background: $line;
}

/* 列表 */
.rows {
  margin: r(12) r(18) 0;
  border-radius: r(14);
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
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
  background: $paper-3;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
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
  margin-top: r(24);
  display: flex;
  flex-direction: column;
  align-items: center;
}
.foot__text {
  font-size: r(10.5);
  color: $ink-3;
  line-height: 1.9;
}

/* 弹层里的行 */
.sheetrow {
  padding: r(12) 0;
  border-bottom: 1px solid $line-2;
}
.sheetrow:last-child {
  border-bottom: none;
}
.sheetrow__title {
  font-size: r(13);
  color: $ink;
  @include clamp(1);
}
.sheetrow__sub {
  display: block;
  margin-top: r(2);
  font-size: r(10.5);
  color: $ink-3;
}
</style>
