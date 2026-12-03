<script setup lang="ts">
/**
 * 问牌牌（问答页）。
 *
 * 三种回答状态要分开渲染，别混成一个：
 *   ok        正常回答 + 依据卡片
 *   low       资料不足，直接说不知道
 *   offscope  超出河南范围，拒绝并说明边界
 * 后两种是产品设计的一部分，不是错误。
 *
 * 发送失败才走 toast（限流 42901 最常见）。
 */
import { nextTick, ref, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/s-icon.vue'
import STabBar from '../../components/s-tabbar.vue'
import { useAskStore } from '../../stores/ask'
import { useCityStore } from '../../stores/city'
import { toastError } from '../../utils/toast'
import { system } from '../../utils/system'

const askStore = useAskStore()
const cityStore = useCityStore()

const draft = ref('')
const scrollTop = ref(0)

/** 输入框没内容时禁用发送 */
const canSend = ref(false)

const suggestions = ['豫剧二八板是什么？', '汝瓷为什么传世少？', '嵩阳山的石头']

// 支持 /pages/ask/index?q=xxx 直接提问，分享链接和调试都方便
onLoad((query) => {
  const q = query?.q as string | undefined
  if (q) {
    setTimeout(() => send(decodeURIComponent(q)), 300)
  }
})

onShow(async () => {
  await cityStore.init()
  askStore.syncCity(cityStore.current.id)
})

function onInput(e: { detail: { value: string } }) {
  draft.value = e.detail.value
  canSend.value = draft.value.trim().length > 0
}

async function send(text?: string) {
  const question = (text ?? draft.value).trim()
  if (!question || askStore.sending) return
  draft.value = ''
  canSend.value = false
  await scrollToBottom()
  try {
    await askStore.ask(question)
  } catch (e) {
    toastError(e, '发送失败，稍后再试')
  }
  await scrollToBottom()
}

/** 等消息渲染完再滚到底，直接 setTimeout 会滚不到位 */
async function scrollToBottom() {
  await nextTick()
  scrollTop.value = 99999 + Math.random()
}

function sendSuggestion(text: string) {
  send(text)
}

function resetChat() {
  askStore.reset()
}

function switchScope() {
  uni.showToast({ title: 'Demo 里检索范围跟随首页城市', icon: 'none' })
}

function copyAnswer(text: string) {
  uni.setClipboardData({
    data: text,
    success: () => uni.showToast({ title: '已复制', icon: 'none' })
  })
}

// 对方回答完就滚到底，省得用户自己滑
watch(
  () => askStore.messages.length,
  () => scrollToBottom()
)
</script>

<template>
  <view class="page">
    <!-- 头部 -->
    <view class="head" :style="{ paddingTop: system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <view class="head__left">
          <text class="head__title">问牌牌</text>
          <text class="head__sub">只答河南的事 · 有出处</text>
        </view>
        <view class="head__new" @tap="resetChat">
          <SIcon name="plus" :size="18" />
        </view>
      </view>
    </view>

    <!-- 检索范围 -->
    <view class="scope">
      <SIcon name="pin" :size="13" />
      <text class="scope__text">检索范围：河南省级 + {{ cityStore.current.name }}</text>
      <text class="scope__switch" @tap="switchScope">切换</text>
    </view>

    <!-- 对话区 -->
    <scroll-view class="thread" scroll-y :scroll-top="scrollTop" :scroll-with-animation="true">
      <view class="thread__inner">
        <view v-for="m in askStore.messages" :key="m.id" class="msg" :class="m.role">
          <!-- 头像 -->
          <view v-if="m.role === 'ai'" class="avatar">
            <text class="avatar__text">牌</text>
          </view>

          <view class="bubble-wrap">
            <view class="bubble" :class="[m.role, m.state ? 'state-' + m.state : '']">
              <text class="bubble__text">{{ m.text }}</text>
            </view>

            <!-- 依据卡片：只有正常作答才有 -->
            <view v-if="m.sources && m.sources.length" class="sources">
              <view class="sources__head">
                <SIcon name="book-open" :size="12" />
                <text class="sources__title">依据 {{ m.sources.length }} 条</text>
              </view>
              <view v-for="s in m.sources" :key="s.id" class="source">
                <text class="source__idx">{{ s.id }}</text>
                <view class="source__body">
                  <text class="source__title">{{ s.title }}</text>
                  <text class="source__from">{{ s.from }}</text>
                </view>
              </view>
            </view>

            <!-- 操作条 -->
            <view v-if="m.role === 'ai' && !m.welcome && m.state !== 'offscope'" class="ops">
              <text class="op" @tap="copyAnswer(m.text)">复制</text>
              <text class="op">有用</text>
              <text class="op op--off">没用</text>
            </view>
          </view>
        </view>

        <!-- 正在输入 -->
        <view v-if="askStore.sending" class="msg ai">
          <view class="avatar">
            <text class="avatar__text">牌</text>
          </view>
          <view class="typing">
            <view class="typing__dot" />
            <view class="typing__dot" />
            <view class="typing__dot" />
          </view>
        </view>

        <view class="thread__pad" />
      </view>
    </scroll-view>

    <!-- 建议问题 -->
    <scroll-view class="sugs" scroll-x :show-scrollbar="false">
      <view class="sugs__row">
        <text class="sugs__label">试试这样问</text>
        <view v-for="s in suggestions" :key="s" class="sug" @tap="sendSuggestion(s)">
          <text class="sug__text">{{ s }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 输入区 -->
    <view class="composer">
      <view class="composer__mic">
        <SIcon name="mic" :size="18" />
      </view>
      <view class="composer__field">
        <input
          class="composer__input"
          :value="draft"
          placeholder="问一个关于河南的问题"
          placeholder-class="ph"
          confirm-type="send"
          :maxlength="200"
          @input="onInput"
          @confirm="send()"
        />
      </view>
      <view class="composer__send" :class="{ off: !canSend }" @tap="send()">
        <image class="composer__send-icon" src="/static/icons/send--white.png" mode="aspectFit" />
      </view>
    </view>

    <STabBar current="ask" />
  </view>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding-bottom: r(56);
  background: $paper;
}

/* 头部 */
.head {
  flex: none;
  background: $paper;
}
.head__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: r(8) r(18) r(10);
}
.head__title {
  font-family: $serif;
  font-size: r(22);
  font-weight: 700;
  letter-spacing: r(1);
  color: $ink;
}
.head__sub {
  display: block;
  margin-top: r(2);
  font-size: r(11);
  color: $ink-3;
  letter-spacing: r(0.3);
}
.head__new {
  width: r(34);
  height: r(34);
  border-radius: 50%;
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 检索范围 */
.scope {
  flex: none;
  display: flex;
  align-items: center;
  margin: 0 r(18) r(8);
  padding: r(7) r(10);
  border-radius: r(9);
  background: $celadon-soft;
}
.scope__text {
  flex: 1;
  margin-left: r(5);
  font-size: r(10.5);
  color: #46625e;
}
.scope__switch {
  font-size: r(10.5);
  color: $celadon;
  text-decoration: underline;
}

/* 对话区 */
.thread {
  flex: 1;
  min-height: 0;
}
.thread__inner {
  padding: r(4) r(16) 0;
}
.thread__pad {
  height: r(12);
}
.msg {
  display: flex;
  margin-bottom: r(16);
}
.msg.user {
  justify-content: flex-end;
}
.avatar {
  width: r(28);
  height: r(28);
  border-radius: r(8);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-right: r(8);
}
.avatar__text {
  font-family: $serif;
  font-size: r(15);
  color: #fff;
  font-weight: 700;
}
.bubble-wrap {
  max-width: 84%;
}
.bubble {
  padding: r(11) r(13);
  border-radius: r(13);
  background: $paper-2;
  border: 1px solid $line;
}
.bubble.user {
  background: $clay;
  border-color: $clay;
  border-top-right-radius: r(4);
}
.bubble__text {
  font-size: r(13);
  line-height: 1.75;
  color: $ink;
  white-space: pre-wrap;
  word-break: break-word;
}
.bubble.user .bubble__text {
  color: #fff;
}
/* 拒答：换一种安静的底色，别做得像报错 */
.bubble.state-offscope,
.bubble.state-low {
  background: #fbf7ee;
  border-color: #e9dfca;
}

/* 依据卡片 */
.sources {
  margin-top: r(8);
  padding: r(10);
  border-radius: r(11);
  background: $paper-3;
}
.sources__head {
  display: flex;
  align-items: center;
  margin-bottom: r(7);
}
.sources__title {
  margin-left: r(4);
  font-size: r(10.5);
  color: $ink-3;
  letter-spacing: r(0.4);
}
.source {
  display: flex;
  align-items: flex-start;
  margin-top: r(7);
}
.source__idx {
  width: r(15);
  height: r(15);
  border-radius: r(4);
  background: $celadon;
  color: #fff;
  font-size: r(9.5);
  text-align: center;
  line-height: r(15);
  flex: none;
  margin-right: r(7);
}
.source__body {
  flex: 1;
}
.source__title {
  font-size: r(11.5);
  color: $ink;
  font-weight: 600;
}
.source__from {
  display: block;
  margin-top: r(1);
  font-size: r(10);
  color: $ink-3;
}

/* 操作条 */
.ops {
  display: flex;
  align-items: center;
  margin-top: r(7);
}
.op {
  margin-right: r(8);
  padding: r(3) r(10);
  border-radius: r(999);
  border: 1px solid $line;
  font-size: r(10);
  color: $ink-2;
  background: $paper-2;
}
.op--off {
  color: $ink-3;
}

/* 正在输入 */
.typing {
  display: flex;
  align-items: center;
  padding: r(13) r(15);
  border-radius: r(13);
  background: $paper-2;
  border: 1px solid $line;
}
.typing__dot {
  width: r(5);
  height: r(5);
  border-radius: 50%;
  background: $ink-3;
  margin-right: r(4);
  opacity: 0.5;
}

/* 建议 */
.sugs {
  flex: none;
  white-space: nowrap;
  padding: r(6) 0 r(2);
}
.sugs__row {
  display: inline-flex;
  align-items: center;
  padding: 0 r(16);
}
.sugs__label {
  flex: none;
  white-space: nowrap;
  margin-right: r(8);
  font-size: r(10);
  color: $ink-3;
}
.sug {
  flex: none;
  white-space: nowrap;
  margin-right: r(6);
  padding: r(5) r(11);
  border-radius: r(999);
  border: 1px solid $line;
  background: $paper-2;
}
.sug__text {
  white-space: nowrap;
  font-size: r(11);
  color: $ink-2;
}

/* 输入区 */
.composer {
  flex: none;
  display: flex;
  align-items: center;
  padding: r(8) r(16) r(10);
  background: $paper;
  border-top: 1px solid $line-2;
}
.composer__mic {
  width: r(34);
  height: r(34);
  border-radius: 50%;
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.composer__field {
  flex: 1;
  margin: 0 r(8);
  padding: 0 r(12);
  height: r(34);
  border-radius: r(999);
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
}
.composer__input {
  flex: 1;
  height: r(34);
  font-size: r(12.5);
  color: $ink;
}
.ph {
  color: #b3aa9c;
}
.composer__send {
  width: r(34);
  height: r(34);
  border-radius: 50%;
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.composer__send-icon {
  width: r(18);
  height: r(18);
}
.composer__send.off {
  background: #cbbfae;
}
</style>
