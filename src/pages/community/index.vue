<script setup lang="ts">
/**
 * 社群（消息列表）。
 *
 * 参考微信的消息页：上面一个「问牌牌」功能入口，下面是会话列表。
 * 现在列表里有两类会话：
 *   牌牌团队 —— 官方账号，只发通知与使用说明，固定在第一条；
 *   问答会话 —— 问牌牌每次提问都会存一条，点开接着聊。
 *
 * 会话的渲染只有问答页一套实现，这里点开只写一个 id 过去，
 * 不在本页展开，避免两处各写一份聊天界面。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/common/s-icon.vue'
import STabBar from '../../components/common/s-tabbar.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import { listConversations } from '../../services/ai'
import type { ChatSession } from '../../services/types'
import { storage } from '../../platform/storage'
import { useAppStore } from '../../stores/app'

const SESSION_KEY = 'ai:active-session'

const app = useAppStore()

const sessions = ref<ChatSession[]>([])
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    sessions.value = await listConversations()
  } catch (e) {
    console.warn('[community] 会话列表拉取失败', e)
  } finally {
    loading.value = false
  }
}

onShow(load)

/** 微信式时间：今天只看时分，昨天写「昨天」，更早看月日 */
function fmt(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  const now = new Date()
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()

  if (sameDay(d, now)) return `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const yesterday = new Date(now.getTime() - 86400000)
  if (sameDay(d, yesterday)) return '昨天'
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 会话预览取最后一条消息，太长由样式截断 */
function preview(s: ChatSession) {
  const last = s.messages[s.messages.length - 1]
  const text = last?.text?.replace(/\s+/g, ' ').trim()
  return text || '继续这轮问答'
}

function forum() {
  uni.navigateTo({ url: '/pages/community/forum' })
}
function goAsk() {
  uni.navigateTo({ url: '/pages/ai/index' })
}

function goTeam() {
  uni.navigateTo({ url: '/pages-sub/ai/team' })
}

function openSession(s: ChatSession) {
  storage.set(SESSION_KEY, s.id)
  uni.navigateTo({ url: '/pages/ai/index' })
}
</script>

<template>
  <view class="page">
    <view class="head" :style="{ paddingTop: app.system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <text class="head__title">香友会</text>
        <text class="head__sub">分享香牌搭配，聊聊家乡的味道</text>
      </view>
    </view>

    <view class="invite" @tap="forum">
      <image class="print" src="/static/scent/peony.jpg" mode="aspectFill" />
      <view class="invite-copy"
        ><text class="invite-title">你的家乡是什么味？</text>
        <text>看香友动态，发帖聊一聊　→</text></view
      >
    </view>
    <view class="sec"><text class="sec__title">消息与问答</text></view>
    <!-- 问牌牌：功能入口放在列表上面，不占会话位 -->
    <view class="ask" @tap="goAsk">
      <view class="ask__mark">
        <SIcon name="spark" :size="17" />
      </view>
      <view class="ask__body">
        <text class="ask__title">问牌牌</text>
        <text class="ask__sub">河南文化导览助手 · 只答河南的事，有出处</text>
      </view>
      <SIcon name="chevron-right" :size="14" />
    </view>

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <block v-else>
      <view class="list">
        <!-- 官方账号固定第一条，形态对齐微信里的「微信团队」：一行会话，预览是最近一条通知 -->
        <view class="row" @tap="goTeam">
          <view class="avatar avatar--team">
            <text class="avatar__text">牌</text>
          </view>
          <view class="row__body">
            <view class="row__top">
              <text class="row__title">牌牌团队</text>
              <text class="row__time">今天</text>
            </view>
            <view class="row__bottom">
              <text class="row__preview">香牌绑定与内容规则说明</text>
            </view>
          </view>
        </view>

        <!-- 问答会话 -->
        <view v-for="s in sessions" :key="s.id" class="row" @tap="openSession(s)">
          <view class="avatar">
            <text class="avatar__text">{{ s.cityName.slice(0, 1) }}</text>
          </view>
          <view class="row__body">
            <view class="row__top">
              <text class="row__title">{{ s.title }}</text>
              <text class="row__time">{{ fmt(s.updatedAt) }}</text>
            </view>
            <view class="row__bottom">
              <text class="row__preview">{{ preview(s) }}</text>
            </view>
          </view>
        </view>
      </view>

      <view v-if="!sessions.length" class="empty">
        <text class="empty__text">还没有问答会话，问牌牌会自动存在这里</text>
      </view>

      <view class="foot">
        <text class="foot__text">问答只保存在本机当前身份下，换账号看不到</text>
      </view>
    </block>

    <STabBar current="community" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(92)} + env(safe-area-inset-bottom));
}

.head__inner {
  padding: r(8) $gap-page r(6);
  display: flex;
  flex-direction: column;
}

.invite {
  position: relative;
  overflow: hidden;
  margin: r(10) $gap-page 0;
  background: #f8c4bc;
  border-radius: r(10);
}
.print {
  position: absolute;
  right: r(-28);
  width: r(167);
  height: r(167);
  top: r(-18);
  mix-blend-mode: multiply;
}
.invite-copy {
  position: relative;
  color: #741c2a;
  padding: r(29) r(14);
  font-size: r(12);
}
.invite-title {
  font-size: r(21);
  font-weight: bold;
  font-family: $brush;
  display: block;
  margin-bottom: r(10);
}
/* 问牌牌入口 */
.ask {
  display: flex;
  align-items: center;
  margin: r(4) $gap-page 0;
  padding: r(12) r(13);
  border-radius: $radius-card;
  background: #7e2430;
  border: 1px solid rgba(255, 218, 161, 0.6);
  box-shadow: $shadow-card;
  color: #fff4df;
}
.ask__mark {
  width: r(34);
  height: r(34);
  border-radius: r(10);
  background: #ffe5bf;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.ask__body {
  flex: 1;
  min-width: 0;
  margin-left: r(10);
}
.ask__title {
  font-family: $serif;
  font-size: r(14.5);
  font-weight: 700;
  color: #fff2d9;
}
.ask__sub {
  display: block;
  margin-top: r(2);
  font-size: r(10.5);
  color: rgba(255, 242, 218, 0.8);
  @include clamp(1);
}

.pad {
  padding: r(12) $gap-page 0;
}

/* 会话列表 */
.list {
  margin: r(12) $gap-page 0;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}
.row {
  display: flex;
  align-items: center;
  padding: r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.avatar {
  width: r(40);
  height: r(40);
  border-radius: r(10);
  background: $paper-3;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.avatar--team {
  background: $clay;
}
.avatar--team .avatar__text {
  color: $ink-inverse;
}
.avatar__text {
  font-family: $serif;
  font-size: r(18);
  font-weight: 700;
  color: $ink-2;
}
.row__body {
  flex: 1;
  min-width: 0;
  margin-left: r(10);
}
.row__top {
  display: flex;
  align-items: baseline;
}
.row__title {
  flex: 1;
  min-width: 0;
  font-size: r(13);
  font-weight: 600;
  color: $ink;
  @include clamp(1);
}
.row__time {
  flex: none;
  margin-left: r(8);
  font-size: r(9.5);
  color: $ink-3;
}
.row__bottom {
  display: flex;
  align-items: center;
  margin-top: r(3);
}
.row__preview {
  flex: 1;
  min-width: 0;
  font-size: r(10.5);
  color: $ink-3;
  @include clamp(1);
}

.empty {
  padding: r(14) $gap-page 0;
}
.empty__text {
  font-size: r(10.5);
  color: $ink-3;
}

.foot {
  margin-top: r(14);
  display: flex;
  justify-content: center;
}
.foot__text {
  font-size: r(10);
  color: $ink-3;
}
</style>
