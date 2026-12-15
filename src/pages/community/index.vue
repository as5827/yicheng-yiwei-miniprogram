<script setup lang="ts">
/**
 * 社群（消息列表）。
 *
 * 只承载好友与群聊：上面是「问牌牌」入口与「香友」管理入口，
 * 下面是会话列表——牌牌团队是固定第一条，其余来自 chat.listRooms。
 * 问答记录不在这里，统一走问牌牌里的历史页。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/common/s-icon.vue'
import STabBar from '../../components/common/s-tabbar.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import { listRooms, markRead } from '../../services/chat'
import { listRequests } from '../../services/friend'
import type { Room } from '../../services/types'
import { useAppStore } from '../../stores/app'
import { errorText } from '../../utils/error'
import { chatListTime } from '../../utils/time'
import { toast } from '../../utils/toast'

const app = useAppStore()

const rooms = ref<Room[]>([])
const pending = ref(0)
const loading = ref(true)

/** 未读数现算，不存累加计数 */
const unread = (room: Room) => Math.max(0, room.lastSeq - room.lastReadSeq)

const preview = (room: Room) => room.lastMessage || '还没有消息'

/** 刚点开的会话 id，返回列表时用来补已读 */
let visitedRoomId = ''

async function load() {
  loading.value = true
  try {
    const [list, requests] = await Promise.all([listRooms(), listRequests()])
    rooms.value = list
    pending.value = requests.incoming.filter((r) => r.status === 'pending').length
  } catch (e) {
    console.warn('[community] 会话列表拉取失败', errorText(e))
  } finally {
    loading.value = false
  }
}

onShow(async () => {
  await load()
  // 从会话页回来时补一次已读：已读本该由会话页写，
  // 但小程序里首次 onShow 可能早于会话页 onLoad，漏掉那次写入角标就会一直挂着
  const id = visitedRoomId
  visitedRoomId = ''
  if (!id) return
  const row = rooms.value.find((r) => r.id === id)
  if (!row || unread(row) === 0) return
  try {
    await markRead(id, row.lastSeq)
    // 只改本条，避免整页再拉一次造成列表闪一下
    row.lastReadSeq = row.lastSeq
  } catch (e) {
    console.warn('[community] 补标已读失败', e)
  }
})

function openRoom(room: Room) {
  visitedRoomId = room.id
  uni.navigateTo({ url: `/pages-sub/chat/room?id=${room.id}` })
}

function goAsk() {
  uni.navigateTo({ url: '/pages/ai/index' })
}

function goTeam() {
  uni.navigateTo({ url: '/pages-sub/ai/team' })
}

function goFriends() {
  uni.navigateTo({ url: '/pages-sub/friend/requests' })
}

function goSearch() {
  uni.navigateTo({ url: '/pages-sub/friend/search' })
}

function goGroupCreate() {
  uni.navigateTo({ url: '/pages-sub/chat/group-create' })
}

function more() {
  uni.showActionSheet({
    itemList: ['发起群聊', '加香友'],
    success: (res) => {
      if (res.tapIndex === 0) goGroupCreate()
      else goSearch()
    }
  })
}

function markRoomRead(room: Room) {
  uni.showActionSheet({
    itemList: ['标为已读'],
    success: async () => {
      try {
        await markRead(room.id, room.lastSeq)
        toast('已标为已读')
        await load()
      } catch (e) {
        toast(errorText(e, '操作失败'))
      }
    }
  })
}
</script>

<template>
  <view class="page">
    <view class="head" :style="{ paddingTop: app.system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <text class="head__title">社群</text>
        <text class="head__sub">香友与答疑</text>
      </view>
    </view>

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

    <!-- 香友管理入口：好友与申请都在这一页 -->
    <view class="ask ask--plain" @tap="goFriends">
      <view class="ask__mark ask__mark--soft">
        <SIcon name="community" :size="17" />
      </view>
      <view class="ask__body">
        <text class="ask__title">香友</text>
        <text class="ask__sub">好友列表 · 收到的申请 · 我发出的</text>
      </view>
      <view v-if="pending" class="badge">
        <text class="badge__text">{{ pending > 99 ? '99+' : pending }}</text>
      </view>
      <SIcon name="chevron-right" :size="14" />
    </view>

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <block v-else>
      <view class="list">
        <!-- 官方账号固定第一条，形态对齐微信里的「微信团队」 -->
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

        <!-- 好友与群聊会话 -->
        <view
          v-for="r in rooms"
          :key="r.id"
          class="row"
          @tap="openRoom(r)"
          @longpress="markRoomRead(r)"
        >
          <view class="avatar" :class="{ 'avatar--group': r.type === 'group' }">
            <text class="avatar__text">{{ r.type === 'group' ? '群' : r.name.slice(0, 1) }}</text>
          </view>
          <view class="row__body">
            <view class="row__top">
              <text class="row__title">{{ r.name }}</text>
              <text class="row__time">{{ chatListTime(r.updatedAt) }}</text>
            </view>
            <view class="row__bottom">
              <text class="row__preview">{{ preview(r) }}</text>
              <view v-if="unread(r)" class="badge badge--inline">
                <text class="badge__text">{{ unread(r) > 99 ? '99+' : unread(r) }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <SEmpty
        v-if="!rooms.length"
        text="还没有和香友聊天"
        hint="先按香友编号加好友，对方通过后就能在这里聊"
        action="加香友"
        @action="goSearch"
      />
    </block>

    <view class="more">
      <text class="more__text">长按会话可以标为已读</text>
    </view>

    <!-- 右下角新建：加香友 / 发起群聊 -->
    <view class="fab" @tap="more">
      <SIcon name="plus" :size="20" />
    </view>

    <STabBar current="community" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(80);
}

.head__inner {
  padding: r(8) $gap-page r(6);
  display: flex;
  flex-direction: column;
}

/* 问牌牌与香友入口 */
.ask {
  display: flex;
  align-items: center;
  margin: r(4) $gap-page 0;
  padding: r(12) r(13);
  border-radius: $radius-card;
  background: linear-gradient(120deg, #8b2921, #c44b2c 70%, #d78943);
  border: 1px solid rgba(255, 218, 161, .6);
  box-shadow: $shadow-card;
  color: #fff4df;
}
.ask--plain {
  margin-top: r(10);
  box-shadow: none;
}
.ask__mark {
  width: r(34);
  height: r(34);
  border-radius: r(10);
  background: rgba(255, 232, 192, .2);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.ask__mark--soft {
  background: $paper-3;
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
  color: rgba(255, 242, 218, .8);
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
  background: $clay-soft;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.avatar__text {
  font-family: $serif;
  font-size: r(17);
  font-weight: 700;
  color: $clay;
}
.avatar--team {
  background: $clay;
}
.avatar--team .avatar__text {
  color: $ink-inverse;
}
.avatar--group {
  background: $paper-3;
}
.avatar--group .avatar__text {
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

.badge {
  flex: none;
  min-width: r(17);
  height: r(17);
  margin-left: r(8);
  padding: 0 r(5);
  border-radius: $radius-pill;
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
}
.badge--inline {
  margin-left: r(6);
}
.badge__text {
  font-size: r(9);
  font-weight: 600;
  color: $ink-inverse;
}

.more {
  margin-top: r(12);
  display: flex;
  justify-content: center;
}
.more__text {
  font-size: r(10);
  color: $ink-3;
}

.fab {
  position: fixed;
  right: r(18);
  bottom: calc(#{r(84)} + env(safe-area-inset-bottom));
  z-index: 20;
  width: r(48);
  height: r(48);
  border-radius: 50%;
  background: $clay;
  box-shadow: $shadow-card;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
