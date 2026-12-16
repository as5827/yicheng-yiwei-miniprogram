<script setup lang="ts">
/**
 * 牌牌团队（官方账号）。
 *
 * 形态对齐微信里的「微信团队」：能发消息，但只做自动回执，不参与真实对话。
 * 发出去的消息和团队回执都留在本页内存里，退出再进恢复成通知列表，
 * 这类通知会话不值得落库，也就没有清理入口。
 *
 * 真要提问走「问牌牌」，底部回执里也把这句话带上了。
 */
import { nextTick, ref } from 'vue'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'

type Role = 'team' | 'user'

interface TeamMessage {
  key: string
  role: Role
  time: string
  text: string
}

const NOTICES: TeamMessage[] = [
  {
    key: 't1',
    role: 'team',
    time: '09:00',
    text: '欢迎来到一城一味。这里是牌牌团队，负责内容审核、香牌售后和问题反馈，通知会发在这个会话里。'
  },
  {
    key: 't2',
    role: 'team',
    time: '09:01',
    text: '香牌绑定：牌背下方刻着 UID，包装盒侧面也印了一串，两处一样。打开「我的 - 我的香牌 - 绑定新香牌」，扫码或手输都可以，一个账号能绑多枚。'
  },
  {
    key: 't3',
    role: 'team',
    time: '09:02',
    text: '内容规则：群聊与好友申请只对群成员和好友可见，请勿发布手机号、微信号、广告和未经核实的消息。违规内容会被删除。'
  },
  {
    key: 't4',
    role: 'team',
    time: '09:03',
    text: '答案纠错：问牌牌答得不对，点答案下方的「没用」，我们会按反馈回查知识库，改完会在下个版本生效。'
  },
  {
    key: 't5',
    role: 'team',
    time: '09:04',
    text: '人工时间：每天 9:00-18:00 处理消息，其余时间的反馈顺延到第二天。'
  }
]

/** 自动回执：只确认收到，不假装有人在线 */
const RECEIPT = '已收到，人工会在 9:00-18:00 处理。着急的话可以直接去问牌牌，它全天都在。'

const messages = ref<TeamMessage[]>(NOTICES)
const draft = ref('')
const sending = ref(false)

let seq = 0
const nextKey = () => `tm_${Date.now()}_${++seq}`

function now() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 小程序的事件对象带 detail.value，H5 的 DOM 事件里没有这个字段 */
function onInput(e: Event) {
  draft.value = (e as unknown as { detail: { value: string } }).detail.value
}

async function scrollBottom() {
  await nextTick()
  uni.pageScrollTo({ scrollTop: 99999, duration: 200 })
}

async function send() {
  const text = draft.value.trim()
  if (!text || sending.value) return

  draft.value = ''
  messages.value.push({ key: nextKey(), role: 'user', text, time: now() })
  sending.value = true
  await scrollBottom()

  // 回执慢一点出现，读起来像「有人在看」，也避免一闪而过
  await new Promise((resolve) => setTimeout(resolve, 700))
  messages.value.push({ key: nextKey(), role: 'team', text: RECEIPT, time: now() })
  sending.value = false
  await scrollBottom()
}

function goAsk() {
  uni.navigateTo({ url: '/pages/ai/index' })
}

function goPlaques() {
  uni.navigateTo({ url: '/pages-sub/plaque/list' })
}
</script>

<template>
  <view class="page">
    <PageHeader title="牌牌团队" sub="官方账号" />

    <view class="date">
      <text class="date__text">今天</text>
    </view>

    <!-- 快捷入口固定在通知上面，不随新消息往下跑 -->
    <view class="card">
      <view class="card__row" @tap="goPlaques">
        <SIcon name="spark" :size="15" />
        <text class="card__label">我的香牌</text>
        <text class="card__hint">绑定 / 解绑 / 查权益</text>
        <SIcon name="chevron-right" :size="12" />
      </view>
      <view class="card__row" @tap="goAsk">
        <SIcon name="ask" :size="15" />
        <text class="card__label">去问牌牌</text>
        <text class="card__hint">全天在线，只答河南的事</text>
        <SIcon name="chevron-right" :size="12" />
      </view>
    </view>

    <view class="thread">
      <view v-for="m in messages" :key="m.key" class="msg" :class="`msg--${m.role}`">
        <view v-if="m.role === 'team'" class="avatar">
          <text class="avatar__text">牌</text>
        </view>
        <view class="bubble" :class="`bubble--${m.role}`">
          <text class="bubble__text">{{ m.text }}</text>
          <text class="bubble__time">{{ m.time }}</text>
        </view>
      </view>

      <view v-if="sending" class="msg msg--team">
        <view class="avatar">
          <text class="avatar__text">牌</text>
        </view>
        <view class="typing">
          <view class="typing__dot" />
          <view class="typing__dot" />
          <view class="typing__dot" />
        </view>
      </view>
    </view>

    <view class="composer-pad" />

    <view class="composer">
      <view class="composer__field">
        <input
          class="composer__input"
          :value="draft"
          placeholder="给牌牌团队留言"
          placeholder-class="ph"
          confirm-type="send"
          :maxlength="200"
          @input="onInput"
          @confirm="send"
        />
      </view>
      <view class="composer__send" :class="{ off: !draft.trim() || sending }" @tap="send">
        <image class="composer__send-icon" src="/static/icons/send--white.png" mode="aspectFit" />
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(64)} + env(safe-area-inset-bottom));
}

.date {
  display: flex;
  justify-content: center;
  margin: r(10) 0 r(4);
}
.date__text {
  padding: r(2) r(8);
  border-radius: r(5);
  background: $paper-3;
  font-size: r(9.5);
  color: $ink-3;
}

.card {
  margin: r(4) $gap-page r(10);
  border-radius: r(12);
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}
.card__row {
  display: flex;
  align-items: center;
  padding: r(10) r(11);
  border-bottom: 1px solid $line-2;
}
.card__row:last-child {
  border-bottom: none;
}
.card__label {
  flex: none;
  margin-left: r(7);
  font-size: r(11.5);
  color: $ink;
}
.card__hint {
  flex: 1;
  min-width: 0;
  margin: 0 r(6);
  text-align: right;
  font-size: r(9.5);
  color: $ink-3;
  @include clamp(1);
}

.thread {
  padding: r(6) $gap-page 0;
}
.msg {
  display: flex;
  margin-bottom: r(14);
}
.msg--user {
  justify-content: flex-end;
}
.avatar {
  width: r(30);
  height: r(30);
  border-radius: r(9);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.avatar__text {
  font-family: $serif;
  font-size: r(15);
  font-weight: 700;
  color: $ink-inverse;
}
.bubble {
  max-width: 78%;
  padding: r(10) r(12);
}
.bubble--team {
  margin-left: r(9);
  border-radius: 0 r(12) r(12) r(12);
  background: $paper-2;
  border: 1px solid $line;
}
.bubble--user {
  border-radius: r(12) 0 r(12) r(12);
  background: $clay-soft;
  border: 1px solid rgba(173, 35, 53, 0.18);
}
.bubble__text {
  display: block;
  font-size: r(12);
  line-height: 1.8;
  color: $ink;
}
.bubble--user .bubble__text {
  color: $ink;
}
.bubble__time {
  display: block;
  margin-top: r(5);
  font-size: r(9);
  color: $ink-3;
}
.bubble--user .bubble__time {
  color: $ink-3;
  text-align: right;
}

/* 正在输入 */
.typing {
  display: flex;
  align-items: center;
  height: r(30);
  margin-left: r(9);
  padding: 0 r(12);
  border-radius: 0 r(12) r(12) r(12);
  background: $paper-2;
  border: 1px solid $line;
}
.typing__dot {
  width: r(4);
  height: r(4);
  border-radius: 50%;
  background: $ink-3;
  margin-right: r(4);
  animation: blink 1.2s infinite ease-in-out;
}
.typing__dot:nth-child(2) {
  animation-delay: 0.2s;
}
.typing__dot:nth-child(3) {
  animation-delay: 0.4s;
  margin-right: 0;
}
@keyframes blink {
  0%,
  100% {
    opacity: 0.25;
  }
  50% {
    opacity: 1;
  }
}

.composer-pad {
  height: r(10);
}

.composer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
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
  height: r(34);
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
  width: r(34);
  height: r(34);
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
</style>
