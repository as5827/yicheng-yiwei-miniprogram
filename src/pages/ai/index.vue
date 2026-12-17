<script setup lang="ts">
/**
 * 问牌牌（问答页）。
 *
 * 三种回答状态分开渲染（组件里处理）：正常作答 / 资料不足 / 超出河南范围。
 * 后两种是产品设计的一部分，不是错误，所以状态不当异常处理。
 *
 * 会话状态放在页面里，不进 store：
 * 这一版只有这一个页面用得到，等出现第二个消费者再抽 store 才划算。
 * 历史会话通过 storage 里的一次性键 `ai:active-session` 传递：
 * 历史页写入 id 后返回，本页 onShow 读一次并删除，避免重复加载。
 */
import { computed, nextTick, ref, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import SIcon from '../../components/common/s-icon.vue'
import ChatBubble from '../../components/ai/chat-bubble.vue'
import { chat, getConversation, saveConversation, submitFeedback } from '../../services/ai'
import type { ChatMessageRecord, FeedbackRating } from '../../services/types'
import { atlas } from '../../services/atlas'
import { storage } from '../../platform/storage'
import { useAppStore } from '../../stores/app'
import { useCityStore } from '../../stores/city'
import { handleError } from '../../utils/error'
import { toast } from '../../utils/toast'

const WELCOME =
  '我是牌牌。想知道梁祝香牌上为什么有一对蝶翼，还是想听听河南的戏？我会从现有资料里找答案，并附上出处。'

const SESSION_KEY = 'ai:active-session'

const app = useAppStore()
const cityStore = useCityStore()

const messages = ref<ChatMessageRecord[]>([
  { key: 'welcome', role: 'ai', text: WELCOME, welcome: true }
])
const conversationId = ref<string | undefined>(undefined)
const draft = ref('')
const sending = ref(false)
const scrollTop = ref(0)

let seq = 0
const nextKey = () => `m_${Date.now()}_${++seq}`

const canSend = computed(() => draft.value.trim().length > 0)

const capabilities = ['香牌寓意', '城市典故', '香材知识', '香牌养护']

/** 欢迎页不展示这条占位气泡文案，改用独立欢迎区渲染 */
const visibleMessages = computed(() => messages.value.filter((m) => !m.welcome))

/** 推荐问题跟着当前城市走：两条城市相关，两条通用手艺与养护 */
const suggestions = computed(() => {
  const city = cityStore.current.name
  const folio = atlas.find((a) => a.name === city)
  const symbol = folio?.symbol ?? '香牌纹样'
  const formula = folio?.formula
  return [
    `${city}的${symbol}有什么故事？`,
    formula?.material ? `${city}香牌为什么用${formula.material}？` : `${city}香牌是什么香？`,
    '香牌怎么养护？',
    '耿氏制香是怎么做的？'
  ]
})

/** 香牌详情页带 cityId 进来，把检索范围切到那块牌对应的城市 */
let pendingCityId: number | null = null

onLoad((query) => {
  const cid = Number(query?.cityId)
  if (cid) pendingCityId = cid
})

onShow(async () => {
  await cityStore.init()
  if (pendingCityId !== null) {
    if (cityStore.list.some((c) => c.id === pendingCityId)) cityStore.selectManually(pendingCityId)
    pendingCityId = null
  }
  await loadActiveSession()
})

/** 历史页点开一条会话后跳回这里，读一次就清掉 */
async function loadActiveSession() {
  const id = storage.get<string | null>(SESSION_KEY, null)
  if (!id) return
  storage.remove(SESSION_KEY)
  try {
    const session = await getConversation(id)
    if (!session) return
    conversationId.value = session.id
    messages.value = session.messages
    await scrollToBottom()
  } catch (e) {
    handleError(e, '这条会话打不开了')
  }
}

/** 小程序的事件对象带 detail.value，H5 的 DOM 事件类型里没有这个字段，所以这里做一次窄化 */
function onInput(e: Event) {
  draft.value = (e as unknown as { detail: { value: string } }).detail.value
}

async function send(text?: string) {
  const question = (text ?? draft.value).trim()
  if (!question || sending.value) return

  draft.value = ''
  messages.value.push({ key: nextKey(), role: 'user', text: question })
  sending.value = true
  await scrollToBottom()

  try {
    const res = await chat({
      conversationId: conversationId.value,
      question,
      cityId: cityStore.current.id
    })
    conversationId.value = res.conversationId
    messages.value.push({
      key: nextKey(),
      role: 'ai',
      text: res.answer,
      sources: res.sources,
      state: res.state
    })
    await persist()
  } catch (e) {
    handleError(e, '发送失败，稍后再试')
  } finally {
    sending.value = false
    await scrollToBottom()
  }
}

/** 落一份会话，失败只打日志：存不下来不该影响这轮问答 */
async function persist() {
  if (!conversationId.value) return
  const firstUser = messages.value.find((m) => m.role === 'user')
  try {
    await saveConversation({
      id: conversationId.value,
      title: (firstUser?.text ?? '新的问答').slice(0, 20),
      cityId: cityStore.current.id,
      cityName: cityStore.current.name,
      updatedAt: new Date().toISOString(),
      messages: messages.value
    })
  } catch (e) {
    console.warn('[ai] 会话保存失败', e)
  }
}

async function rate(rating: FeedbackRating, key: string) {
  const msg = messages.value.find((m) => m.key === key)
  if (!msg) return
  msg.feedback = rating
  try {
    await submitFeedback(key, rating)
    toast('谢谢反馈')
  } catch (e) {
    msg.feedback = undefined
    handleError(e)
  }
}

async function scrollToBottom() {
  await nextTick()
  scrollTop.value = 99999 + Math.random()
}

function sendSuggestion(text: string) {
  send(text)
}

function resetChat() {
  conversationId.value = undefined
  messages.value = [
    { key: nextKey(), role: 'ai', text: '新会话开始。检索范围会跟随你当前浏览的城市。' }
  ]
}

function goHistory() {
  uni.navigateTo({ url: '/pages-sub/ai/history' })
}

function goExplore(kind: 'city' | 'plaque') {
  if (kind === 'plaque') {
    uni.navigateTo({ url: '/pages-sub/plaque/list' })
    return
  }
  const idx = atlas.findIndex((a) => a.name === cityStore.current.name)
  uni.navigateTo({ url: `/pages-sub/city/atlas?index=${idx >= 0 ? idx : 0}` })
}

function goSelect() {
  uni.navigateTo({ url: '/pages/city/select' })
}

/** 从香友页或香牌详情进来是二级页，自己画一个返回键 */
function goBack() {
  const pages = getCurrentPages()
  if (pages.length > 1) uni.navigateBack()
  else uni.reLaunch({ url: '/pages/culture/index' })
}

watch(
  () => messages.value.length,
  () => scrollToBottom()
)
</script>

<template>
  <view class="page">
    <view class="head" :style="{ paddingTop: app.system.statusBarHeight + 'px' }">
      <view class="head__inner">
        <view class="head__btn head__btn--back" @tap="goBack">
          <SIcon name="back" :size="17" />
        </view>
        <view class="head__left">
          <text class="head__title">问牌牌</text>
          <text class="head__sub">只答河南的事 · 有出处</text>
        </view>
        <view class="head__btn" @tap="goHistory">
          <SIcon name="history" :size="17" />
        </view>
        <view class="head__btn" @tap="resetChat">
          <SIcon name="plus" :size="17" />
        </view>
      </view>
    </view>

    <!-- 检索范围：点进去换城市，范围跟着变 -->
    <view class="scope" @tap="goSelect">
      <SIcon name="pin" :size="13" />
      <text class="scope__text">检索范围：河南省级 + {{ cityStore.current.name }}</text>
      <text class="scope__switch">切换</text>
    </view>

    <scroll-view class="thread" scroll-y :scroll-top="scrollTop" :scroll-with-animation="true">
      <view class="thread__inner">
        <view v-if="messages.length === 1" class="welcome">
          <view class="welcome__brand">
            <image class="wing" src="/static/scent/butterfly.jpg" mode="aspectFill" />
            <view class="welcome__intro">
              <text class="welcome__eyebrow">牌牌 · 河南文化 AI 助手</text>
              <text class="ask-title">一牌一故事</text>
            </view>
          </view>
          <text class="welcome__desc">{{ WELCOME }}</text>
          <text class="welcome__caps">{{ capabilities.join(' · ') }}</text>
        </view>

        <view v-if="messages.length === 1" class="guide">
          <view class="guide__head">
            <text class="guide__title">猜你想问</text>
            <text class="guide__city">{{ cityStore.current.name }}</text>
          </view>
          <view class="guide__list">
            <view v-for="(s, idx) in suggestions" :key="s" class="guide__item" @tap="sendSuggestion(s)">
              <text class="guide__idx">0{{ idx + 1 }}</text>
              <text class="guide__text">{{ s }}</text>
              <SIcon name="chevron-right" :size="12" />
            </view>
          </view>
        </view>

        <ChatBubble
          v-for="(m, idx) in visibleMessages"
          :key="m.key"
          :message="m"
          :last="idx === visibleMessages.length - 1 && !sending"
          @feedback="rate"
          @explore="goExplore"
        />

        <view v-if="sending" class="msg ai">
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

    <scroll-view v-if="messages.length > 1" class="sugs" scroll-x :show-scrollbar="false">
      <view class="sugs__row">
        <text class="sugs__label">试试这样问</text>
        <view v-for="s in suggestions" :key="s" class="sug" @tap="sendSuggestion(s)">
          <text class="sug__text">{{ s }}</text>
        </view>
      </view>
    </scroll-view>

    <view class="composer">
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
  </view>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding-bottom: env(safe-area-inset-bottom);
  background: $paper;
}

.head__inner {
  display: flex;
  align-items: center;
}
.head__left {
  flex: 1;
}
.head__btn {
  width: r(34);
  height: r(34);
  border-radius: 50%;
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-left: r(8);
}
.head__btn--back {
  margin-left: 0;
  margin-right: r(8);
}

.welcome {
  margin: r(10) 0 r(18);
  padding: r(16) r(15) r(14);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.welcome__brand {
  display: flex;
  align-items: center;
}
.wing {
  width: r(58);
  height: r(58);
  border-radius: 50%;
  flex: none;
  mix-blend-mode: multiply;
}
.welcome__intro {
  flex: 1;
  min-width: 0;
  margin-left: r(12);
}
.welcome__eyebrow {
  display: block;
  font-size: $fs-caption;
  letter-spacing: r(0.6);
  color: $ink-3;
}
.ask-title {
  display: block;
  margin-top: r(2);
  font-family: $serif;
  font-weight: bold;
  font-size: r(21);
  color: $clay;
  letter-spacing: r(1);
}
.welcome__desc {
  display: block;
  margin-top: r(11);
  font-size: $fs-body;
  line-height: 1.8;
  color: $ink-2;
}
.welcome__caps {
  display: block;
  margin-top: r(10);
  padding-top: r(9);
  border-top: 1px solid $line-2;
  font-size: $fs-caption;
  letter-spacing: r(0.4);
  color: $ink-3;
}

.guide {
  margin-bottom: r(6);
}
.guide__head {
  display: flex;
  align-items: center;
  margin-bottom: r(8);
}
.guide__title {
  font-family: $serif;
  font-size: r(14);
  color: $ink;
  letter-spacing: r(1);
}
.guide__city {
  margin-left: r(8);
  padding-left: r(8);
  border-left: 1px solid $line;
  font-size: $fs-meta;
  color: $ink-3;
}
.guide__list {
  border-top: 1px solid $line-2;
}
.guide__item {
  display: flex;
  align-items: center;
  padding: r(12) 0;
  border-bottom: 1px solid $line-2;
}
.guide__idx {
  width: r(24);
  flex: none;
  font-family: $serif;
  font-size: r(11);
  color: $clay;
}
.guide__text {
  flex: 1;
  min-width: 0;
  font-size: $fs-body;
  line-height: 1.5;
  color: $ink;
}
.scope {
  flex: none;
  display: flex;
  align-items: center;
  margin: r(12) $gap-page r(8);
  padding: r(7) r(10);
  border-radius: r(9);
  background: $paper-4;
  border: 1px solid $line;
}
.scope__text {
  flex: 1;
  margin-left: r(5);
  font-size: r(10.5);
  color: $ink-2;
}
.scope__switch {
  font-size: r(10.5);
  color: $ink-2;
  text-decoration: underline;
}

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

/* 正在输入 */
.msg {
  display: flex;
  margin-bottom: r(16);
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
  color: $ink-inverse;
  font-weight: 700;
}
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
  border-radius: $radius-pill;
  border: 1px solid $line;
  background: $paper-2;
}
.sug__text {
  white-space: nowrap;
  font-size: r(11);
  color: $ink-2;
}

.composer {
  flex: none;
  display: flex;
  align-items: center;
  padding: r(8) r(16) r(10);
  background: $paper-2;
  border-top: 1px solid $line-2;
}
.composer__field {
  flex: 1;
  margin-right: r(8);
  padding: 0 r(12);
  height: r(36);
  border-radius: $radius-pill;
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
}
.composer__input {
  flex: 1;
  height: r(36);
  font-size: r(12.5);
  color: $ink;
}
.composer__send {
  width: r(36);
  height: r(36);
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
