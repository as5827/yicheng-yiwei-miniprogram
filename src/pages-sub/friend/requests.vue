<script setup lang="ts">
/**
 * 香友。
 *
 * 三个 tab：香友（已通过的好友，点开就是单聊）、收到的、我发出的。
 * 好友列表不单独开页，和申请放在一起，社群页的「香友」入口点进来就是这里。
 */
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SEmpty from '../../components/common/s-empty.vue'
import { handleRequest, listFriends, listRequests, removeFriend } from '../../services/friend'
import { openSingleRoom } from '../../services/chat'
import type { Friend, FriendRequest, FriendRequestStatus } from '../../services/types'
import { errorText } from '../../utils/error'
import { chatListTime } from '../../utils/time'
import { toast } from '../../utils/toast'

type Tab = 'friends' | 'incoming' | 'outgoing'

const tab = ref<Tab>('incoming')
const friends = ref<Friend[]>([])
const incoming = ref<FriendRequest[]>([])
const outgoing = ref<FriendRequest[]>([])
const loading = ref(true)
const acting = ref('')
const opening = ref('')
const inited = ref(false)

const pendingCount = computed(() => incoming.value.filter((r) => r.status === 'pending').length)

const tabs = computed(() => [
  { key: 'friends' as Tab, label: '香友', badge: friends.value.length },
  { key: 'incoming' as Tab, label: '收到的', badge: pendingCount.value },
  { key: 'outgoing' as Tab, label: '我发出的', badge: 0 }
])

async function load() {
  loading.value = true
  try {
    const [list, requests] = await Promise.all([listFriends(), listRequests()])
    friends.value = list
    incoming.value = requests.incoming
    outgoing.value = requests.outgoing
  } catch (e) {
    toast(errorText(e, '香友列表拉取失败'))
  } finally {
    loading.value = false
  }
}

onShow(async () => {
  await load()
  // 首次进来落在有事的那个 tab：有申请看申请，没有就看好友；之后不再抢用户的切换
  if (!inited.value) {
    inited.value = true
    if (!pendingCount.value && !incoming.value.length) tab.value = friends.value.length ? 'friends' : 'incoming'
  }
})

function statusText(status: FriendRequestStatus) {
  if (status === 'pending') return '等待中'
  return status === 'accepted' ? '已通过' : '被拒绝'
}

async function act(item: FriendRequest, accept: boolean) {
  if (acting.value) return
  acting.value = item.id
  try {
    await handleRequest(item.id, accept)
    toast(accept ? '已通过，可以开始聊天了' : '已拒绝')
    await load()
  } catch (e) {
    toast(errorText(e, '处理失败'))
  } finally {
    acting.value = ''
  }
}

async function openChat(friend: Friend) {
  if (opening.value) return
  opening.value = friend.id
  try {
    const room = await openSingleRoom(friend.id)
    uni.navigateTo({ url: `/pages-sub/chat/room?id=${room.id}` })
  } catch (e) {
    toast(errorText(e, '打开会话失败'))
  } finally {
    opening.value = ''
  }
}

function confirmRemove(friend: Friend) {
  uni.showModal({
    title: '删除香友？',
    content: `删除后你和${friend.name}不再是香友，聊天记录会保留。`,
    confirmText: '删除',
    confirmColor: '#a8402e',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await removeFriend(friend.id)
        toast('已删除')
        await load()
      } catch (e) {
        toast(errorText(e, '删除失败'))
      }
    }
  })
}

function goSearch() {
  uni.navigateTo({ url: '/pages-sub/friend/search' })
}
</script>

<template>
  <view class="page">
    <PageHeader title="香友" sub="好友与申请">
      <template #right>
        <view class="add" @tap="goSearch">
          <SIcon name="plus" :size="13" />
          <text class="add__text">加香友</text>
        </view>
      </template>
    </PageHeader>

    <view class="tabs">
      <view
        v-for="t in tabs"
        :key="t.key"
        class="tab"
        :class="{ 'tab--on': tab === t.key }"
        @tap="tab = t.key"
      >
        <text class="tab__text">{{ t.label }}</text>
        <text v-if="t.badge" class="tab__badge">{{ t.badge > 99 ? '99+' : t.badge }}</text>
      </view>
    </view>

    <view v-if="loading" class="pad">
      <text class="pad__text">正在加载…</text>
    </view>

    <block v-else>
      <!-- 香友 -->
      <block v-if="tab === 'friends'">
        <SEmpty
          v-if="!friends.length"
          text="还没有香友"
          hint="好友只能按编号精确查找，问一下对方的 6 位编号"
          action="加香友"
          @action="goSearch"
        />
        <view v-else class="list">
          <view
            v-for="f in friends"
            :key="f.id"
            class="row"
            @tap="openChat(f)"
            @longpress="confirmRemove(f)"
          >
            <view class="seal">
              <text class="seal__text">{{ f.seal }}</text>
            </view>
            <view class="row__body">
              <text class="row__title">{{ f.name }}</text>
              <text class="row__sub">{{ f.serial }} · {{ f.cityName }}</text>
            </view>
            <SIcon name="chevron-right" :size="13" />
          </view>
        </view>
      </block>

      <!-- 收到的 -->
      <block v-else-if="tab === 'incoming'">
        <SEmpty v-if="!incoming.length" text="没有收到申请" hint="对方按你的编号发起申请后会出现在这里" />
        <view v-else class="list">
          <view v-for="r in incoming" :key="r.id" class="req">
            <view class="req__top">
              <view class="seal seal--sm">
                <text class="seal__text">{{ r.fromName.slice(0, 1) }}</text>
              </view>
              <view class="row__body">
                <text class="row__title">{{ r.fromName }}</text>
                <text class="row__sub">{{ r.fromSerial }} · {{ chatListTime(r.createdAt) }}</text>
              </view>
              <text v-if="r.status !== 'pending'" class="req__state">{{ statusText(r.status) }}</text>
            </view>
            <text v-if="r.note" class="req__note">{{ r.note }}</text>
            <view v-if="r.status === 'pending'" class="req__actions">
              <view class="req__btn" @tap="act(r, false)">
                <text class="req__btn-text">拒绝</text>
              </view>
              <view class="req__btn req__btn--primary" :class="{ off: acting === r.id }" @tap="act(r, true)">
                <text class="req__btn-text req__btn-text--inverse">
                  {{ acting === r.id ? '处理中…' : '通过' }}
                </text>
              </view>
            </view>
          </view>
        </view>
      </block>

      <!-- 我发出的 -->
      <block v-else>
        <SEmpty v-if="!outgoing.length" text="还没发过申请" hint="加香友时填一句验证消息，对方更好认人" />
        <view v-else class="list">
          <view v-for="r in outgoing" :key="r.id" class="req">
            <view class="req__top">
              <view class="seal seal--sm">
                <text class="seal__text">{{ r.toName.slice(0, 1) }}</text>
              </view>
              <view class="row__body">
                <text class="row__title">{{ r.toName }}</text>
                <text class="row__sub">{{ r.toSerial }} · {{ chatListTime(r.createdAt) }}</text>
              </view>
              <text class="req__state">{{ statusText(r.status) }}</text>
            </view>
            <text v-if="r.note" class="req__note">{{ r.note }}</text>
          </view>
        </view>
      </block>
    </block>

    <view class="foot">
      <text class="foot__text">香友之间只有好友与群聊，没有公开广场</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(30);
}

.add {
  display: flex;
  align-items: center;
  padding: r(6) r(11);
  border-radius: $radius-pill;
  background: $paper-2;
  border: 1px solid $line;
}
.add__text {
  margin-left: r(3);
  font-size: r(11);
  color: $ink-2;
}

.tabs {
  display: flex;
  margin: r(6) $gap-page 0;
  padding: r(3);
  border-radius: $radius-pill;
  background: $paper-3;
}
.tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: r(7) 0;
  border-radius: $radius-pill;
}
.tab--on {
  background: $paper-2;
  border: 1px solid $line;
}
.tab__text {
  font-size: r(11.5);
  color: $ink-3;
}
.tab--on .tab__text {
  font-weight: 600;
  color: $ink;
}
.tab__badge {
  margin-left: r(4);
  font-size: r(9);
  color: $clay;
}

.pad {
  padding: r(30) $gap-page;
  display: flex;
  justify-content: center;
}
.pad__text {
  font-size: r(11);
  color: $ink-3;
}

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
  padding: r(11) r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.seal {
  width: r(38);
  height: r(38);
  border-radius: r(10);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.seal--sm {
  width: r(32);
  height: r(32);
  border-radius: r(9);
}
.seal__text {
  font-family: $serif;
  font-size: r(17);
  font-weight: 700;
  color: $ink-inverse;
}
.seal--sm .seal__text {
  font-size: r(14);
}
.row__body {
  flex: 1;
  min-width: 0;
  margin: 0 r(9);
}
.row__title {
  font-size: r(13);
  font-weight: 600;
  color: $ink;
}
.row__sub {
  display: block;
  margin-top: r(2);
  font-size: r(10);
  color: $ink-3;
}

.req {
  padding: r(11) r(12);
  border-bottom: 1px solid $line-2;
}
.req:last-child {
  border-bottom: none;
}
.req__top {
  display: flex;
  align-items: center;
}
.req__state {
  flex: none;
  font-size: r(10.5);
  color: $ink-3;
}
.req__note {
  display: block;
  margin: r(8) 0 0 r(41);
  padding: r(8) r(10);
  border-radius: r(9);
  background: $paper-3;
  font-size: r(11);
  line-height: 1.65;
  color: $ink-2;
}
.req__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: r(10);
}
.req__btn {
  margin-left: r(8);
  padding: r(6) r(14);
  border-radius: $radius-pill;
  border: 1px solid $line;
}
.req__btn--primary {
  border-color: $clay;
  background: $clay;
}
.req__btn.off {
  opacity: 0.5;
}
.req__btn-text {
  font-size: r(11.5);
  color: $ink-2;
}
.req__btn-text--inverse {
  color: $ink-inverse;
  font-weight: 600;
}

.foot {
  margin-top: r(18);
  display: flex;
  justify-content: center;
}
.foot__text {
  font-size: r(10);
  color: $ink-3;
}
</style>
