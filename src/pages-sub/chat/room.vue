<script setup lang="ts">
/**
 * 会话页：单聊与群聊共用。
 *
 * 只做文字消息。排序与分页只认 seq，不看时间戳；
 * 上滑到顶按 beforeSeq 取更早 30 条，发送失败的消息长按重发。
 */
import { computed, nextTick, ref } from 'vue'
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import { getRoom, listMembers, listMessages, markRead, sendMessage } from '../../services/chat'
import type { Friend, Message, Room } from '../../services/types'
import { useUserStore } from '../../stores/user'
import { errorText } from '../../utils/error'
import { clockTime } from '../../utils/time'
import { toast } from '../../utils/toast'

const PAGE_SIZE = 30

const userStore = useUserStore()

const roomId = ref('')
const room = ref<Room | null>(null)
const members = ref<Friend[]>([])
const messages = ref<Message[]>([])
const draft = ref('')
const anchor = ref('')
const hasMore = ref(true)
const loadingEarlier = ref(false)
const sending = ref(false)
const profileOpen = ref(false)

const isGroup = computed(() => room.value?.type === 'group')
const other = computed(() => members.value.find((m) => m.id !== userStore.me?.id) ?? null)
const title = computed(() => {
  if (!room.value) return '会话'
  return isGroup.value ? room.value.name : other.value?.name ?? room.value.name
})
const subTitle = computed(() => {
  if (!room.value) return ''
  if (isGroup.value) return `${members.value.length} 位成员`
  return other.value?.serial ? `香友 ${other.value.serial}` : ''
})

const isMine = (m: Message) => m.senderId === userStore.me?.id

async function loadRoom() {
  room.value = await getRoom(roomId.value)
  if (!room.value) toast('会话不存在或已退出')
}

async function loadMembers() {
  members.value = await listMembers(roomId.value)
}

async function scrollBottom() {
  await nextTick()
  const last = messages.value[messages.value.length - 1]
  if (last) anchor.value = `m-${last.id}`
}

async function loadLatest() {
  const rows = await listMessages(roomId.value)
  messages.value = rows
  hasMore.value = rows.length >= PAGE_SIZE
  await scrollBottom()
}

/** 已读位置只往前推，进入页面、回到页面、离开页面各刷一次 */
async function markLatest() {
  const latest = await getRoom(roomId.value)
  if (!latest) return
  room.value = latest
  await markRead(latest.id, latest.lastSeq)
}

async function loadEarlier() {
  if (loadingEarlier.value || !hasMore.value || !messages.value.length) return
  loadingEarlier.value = true
  const first = messages.value[0]
  try {
    const rows = await listMessages(roomId.value, first.seq, PAGE_SIZE)
    hasMore.value = rows.length >= PAGE_SIZE
    if (!rows.length) return
    messages.value = [...rows, ...messages.value]
    // 把原来第一条钉在视口顶部，翻页时视线不跳
    await nextTick()
    anchor.value = `m-${first.id}`
  } catch (e) {
    toast(errorText(e, '更早的消息没加载出来'))
  } finally {
    loadingEarlier.value = false
  }
}

function onInput(e: Event) {
  draft.value = (e as unknown as { detail: { value: string } }).detail.value
}

async function send() {
  const text = draft.value.trim()
  if (!text || sending.value) return
  if (text.length > 500) {
    toast('一条消息最多 500 字')
    return
  }

  const mine = userStore.me
  draft.value = ''
  sending.value = true

  // 先摸一条 sending 进列表，成功再换成服务端返回的那条
  const temp: Message = {
    id: `tmp_${Date.now()}`,
    roomId: roomId.value,
    seq: (messages.value[messages.value.length - 1]?.seq ?? 0) + 0.5,
    senderId: mine?.id ?? '',
    senderName: mine?.nickname ?? '我',
    text,
    createdAt: new Date().toISOString(),
    state: 'sending'
  }
  messages.value = [...messages.value, temp]
  await scrollBottom()

  try {
    const saved = await sendMessage(roomId.value, text)
    const index = messages.value.findIndex((m) => m.id === temp.id)
    if (index >= 0) messages.value.splice(index, 1, saved)
  } catch (e) {
    const index = messages.value.findIndex((m) => m.id === temp.id)
    if (index >= 0) messages.value[index].state = 'failed'
    toast(errorText(e, '发送失败，长按可以重发'))
  } finally {
    sending.value = false
  }
  await scrollBottom()
}

/** 失败的消息长按重发，文字还在气泡里，不用重打 */
async function resend(message: Message) {
  if (message.state !== 'failed') return
  messages.value = messages.value.filter((m) => m.id !== message.id)
  draft.value = message.text
  await send()
}

function onHeaderRight() {
  if (!room.value) return
  if (isGroup.value) {
    uni.navigateTo({ url: `/pages-sub/chat/members?id=${room.value.id}` })
    return
  }
  profileOpen.value = true
}

onLoad(async (query) => {
  roomId.value = (query?.id as string) ?? ''
  if (!roomId.value) {
    toast('会话不存在')
    return
  }
  await userStore.init()
  try {
    await Promise.all([loadRoom(), loadMembers(), loadLatest()])
    await markLatest()
  } catch (e) {
    toast(errorText(e, '会话加载失败'))
  }
})

onShow(async () => {
  // 不依赖 room 是否已加载：首次 onShow 可能早于 onLoad 完成，早退会把这一次已读写入丢掉
  if (!roomId.value) return
  try {
    await markLatest()
  } catch (e) {
    console.warn('[chat] 刷新已读失败', e)
  }
})

onUnload(() => {
  // 离开前再推一次：进入时那次若因页面时序没写成，返回列表的角标也不会一直挂着
  if (!roomId.value) return
  void markLatest().catch((e) => console.warn('[chat] 离开前标记已读失败', e))
})
</script>

<template>
  <view class="page">
    <PageHeader :title="title" :sub="subTitle">
      <template #right>
        <view class="hdr-btn" @tap="onHeaderRight">
          <text class="hdr-btn__text">{{ isGroup ? '成员' : '资料' }}</text>
        </view>
      </template>
    </PageHeader>

    <scroll-view
      class="thread"
      scroll-y
      :scroll-into-view="anchor"
      :scroll-with-animation="true"
      upper-threshold="30"
      @scrolltoupper="loadEarlier"
    >
      <view class="thread__inner">
        <view class="top">
          <text class="top__text">
            {{ loadingEarlier ? '正在加载…' : hasMore ? '上滑加载更早的消息' : '没有更早的消息' }}
          </text>
        </view>

        <view
          v-for="m in messages"
          :key="m.id"
          :id="`m-${m.id}`"
          class="msg"
          :class="{ 'msg--mine': isMine(m) }"
          @longpress="resend(m)"
        >
          <text v-if="isGroup && !isMine(m)" class="msg__sender">{{ m.senderName }}</text>
          <view class="bubble" :class="isMine(m) ? 'bubble--mine' : 'bubble--peer'">
            <text class="bubble__text">{{ m.text }}</text>
          </view>
          <text v-if="m.state === 'sending'" class="msg__state">发送中…</text>
          <text v-else-if="m.state === 'failed'" class="msg__state msg__state--failed">
            发送失败，长按重发
          </text>
          <text v-else class="msg__time">{{ clockTime(m.createdAt) }}</text>
        </view>

        <view class="thread__pad" />
      </view>
    </scroll-view>

    <view class="composer">
      <view class="composer__field">
        <input
          class="composer__input"
          :value="draft"
          :maxlength="500"
          placeholder="说点什么"
          placeholder-class="ph"
          confirm-type="send"
          :adjust-position="true"
          @input="onInput"
          @confirm="send"
        />
      </view>
      <view class="composer__send" :class="{ off: !draft.trim() || sending }" @tap="send">
        <image class="composer__send-icon" src="/static/icons/send--white.png" mode="aspectFit" />
      </view>
    </view>

    <!-- 单聊的另一方资料 -->
    <view v-if="profileOpen" class="mask" @tap="profileOpen = false">
      <view class="sheet" @tap.stop>
        <view class="sheet__head">
          <view class="seal">
            <text class="seal__text">{{ other?.seal ?? '香' }}</text>
          </view>
          <view class="sheet__body">
            <text class="sheet__name">{{ other?.name ?? title }}</text>
            <text class="sheet__meta">{{ other?.serial ?? '' }} · {{ other?.cityName ?? '河南' }}</text>
          </view>
          <SIcon name="chevron-down" :size="14" />
        </view>
        <view class="sheet__btn" @tap="profileOpen = false">
          <text class="sheet__btn-text">关闭</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: $paper;
}

.hdr-btn {
  padding: r(6) r(11);
  border-radius: $radius-pill;
  background: $paper-2;
  border: 1px solid $line;
}
.hdr-btn__text {
  font-size: r(11);
  color: $ink-2;
}

.thread {
  flex: 1;
  min-height: 0;
}
.thread__inner {
  padding: 0 $gap-page;
}
.thread__pad {
  height: r(12);
}

.top {
  display: flex;
  justify-content: center;
  padding: r(10) 0 r(6);
}
.top__text {
  padding: r(2) r(8);
  border-radius: r(5);
  background: $paper-3;
  font-size: r(9.5);
  color: $ink-3;
}

.msg {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-bottom: r(14);
}
.msg--mine {
  align-items: flex-end;
}
.msg__sender {
  margin: 0 0 r(3) r(2);
  font-size: r(9.5);
  color: $ink-3;
}
.bubble {
  max-width: 78%;
  padding: r(9) r(12);
}
.bubble--peer {
  border-radius: 0 r(12) r(12) r(12);
  background: $paper-2;
  border: 1px solid $line;
}
.bubble--mine {
  border-radius: r(12) 0 r(12) r(12);
  background: $clay;
}
.bubble__text {
  font-size: r(12.5);
  line-height: 1.75;
  color: $ink;
  word-break: break-all;
}
.bubble--mine .bubble__text {
  color: $ink-inverse;
}
.msg__time {
  margin-top: r(4);
  font-size: r(9);
  color: $ink-3;
}
.msg__state {
  margin-top: r(4);
  font-size: r(9);
  color: $ink-3;
}
.msg__state--failed {
  color: $clay;
}

.composer {
  flex: none;
  display: flex;
  align-items: center;
  padding: r(8) r(12);
  padding-bottom: calc(#{r(8)} + env(safe-area-inset-bottom));
  background: $paper-2;
  border-top: 1px solid $line;
}
.composer__field {
  flex: 1;
  padding: 0 r(12);
  height: r(36);
  border-radius: $radius-pill;
  background: $paper-3;
  display: flex;
  align-items: center;
}
.composer__input {
  flex: 1;
  font-size: r(12.5);
  color: $ink;
}
.composer__send {
  width: r(36);
  height: r(36);
  margin-left: r(9);
  border-radius: 50%;
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.composer__send.off {
  opacity: 0.45;
}
.composer__send-icon {
  width: r(15);
  height: r(15);
}

.mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 60;
  background: rgba(36, 31, 26, 0.42);
  display: flex;
  align-items: flex-end;
}
.sheet {
  width: 100%;
  padding: r(18) $gap-page calc(#{r(18)} + env(safe-area-inset-bottom));
  border-radius: $radius-lg $radius-lg 0 0;
  background: $paper;
}
.sheet__head {
  display: flex;
  align-items: center;
}
.seal {
  width: r(44);
  height: r(44);
  border-radius: r(11);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.seal__text {
  font-family: $serif;
  font-size: r(20);
  font-weight: 700;
  color: $ink-inverse;
}
.sheet__body {
  flex: 1;
  min-width: 0;
  margin: 0 r(10);
}
.sheet__name {
  font-size: r(15);
  font-weight: 600;
  color: $ink;
}
.sheet__meta {
  display: block;
  margin-top: r(3);
  font-size: r(10.5);
  color: $ink-3;
}
.sheet__btn {
  margin-top: r(16);
  height: r(42);
  border-radius: $radius-pill;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
}
.sheet__btn-text {
  font-size: r(12.5);
  color: $ink-2;
}
</style>
