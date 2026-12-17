<script setup lang="ts">
/**
 * 一条问答气泡。
 *
 * 拒答（low / offscope）换一种安静底色，别做得像报错——
 * 这是产品设计的一部分，不是异常。
 */
import { computed } from 'vue'
import type { ChatMessageRecord, FeedbackRating } from '../../services/types'
import SourceReference from './source-reference.vue'

const props = defineProps<{ message: ChatMessageRecord; last?: boolean }>()

const emit = defineEmits<{
  (e: 'feedback', rating: FeedbackRating, key: string): void
  (e: 'explore', kind: 'city' | 'plaque'): void
}>()

/** 把回答拆成段落，并把「按现有资料，」「再补一点：」这类引导语单独提出来做层次 */
const paragraphs = computed(() =>
  props.message.text
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((text) => {
      const m = text.match(/^(按现有资料，|再补一点：)([\s\S]*)$/)
      return m ? { lead: m[1], body: m[2] } : { lead: '', body: text }
    })
)

const showExplore = computed(
  () => props.message.role === 'ai' && !props.message.welcome && props.last && props.message.state === 'ok'
)

function copy() {
  uni.setClipboardData({
    data: props.message.text,
    success: () => uni.showToast({ title: '已复制', icon: 'none' })
  })
}

function rate(rating: FeedbackRating) {
  if (props.message.feedback) return
  emit('feedback', rating, props.message.key)
}
</script>

<template>
  <view class="msg" :class="message.role">
    <view v-if="message.role === 'ai'" class="avatar">
      <text class="avatar__text">牌</text>
    </view>

    <view class="wrap">
      <view class="bubble" :class="[message.role, message.state ? 'state-' + message.state : '']">
        <view v-if="message.role === 'ai'" class="bubble__paras">
          <text v-for="(p, idx) in paragraphs" :key="idx" class="bubble__para"
            ><text v-if="p.lead" class="bubble__lead">{{ p.lead }}</text
            >{{ p.body }}</text
          >
        </view>
        <text v-else class="bubble__text">{{ message.text }}</text>
      </view>

      <SourceReference v-if="message.sources && message.sources.length" :sources="message.sources" />

      <view v-if="showExplore" class="next">
        <text class="next__label">接着看</text>
        <view class="next__links">
          <text class="next__link" @tap="emit('explore', 'city')">继续了解这座城</text>
          <text class="next__link" @tap="emit('explore', 'plaque')">我的香牌</text>
        </view>
      </view>

      <view v-if="message.role === 'ai' && !message.welcome" class="ops">
        <text class="op" @tap="copy">复制</text>
        <text class="op" :class="{ on: message.feedback === 'up' }" @tap="rate('up')">
          {{ message.feedback === 'up' ? '已记有用' : '有用' }}
        </text>
        <text class="op" :class="{ on: message.feedback === 'down' }" @tap="rate('down')">
          {{ message.feedback === 'down' ? '已记没用' : '没用' }}
        </text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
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
  color: $ink-inverse;
  font-weight: 700;
}
.wrap {
  max-width: 84%;
}
.bubble {
  padding: r(11) r(13);
  border-radius: r(13);
  background: $paper-2;
  border: 1px solid $line;
}
.bubble.ai {
  border-top-left-radius: r(4);
}
.bubble.user {
  background: $clay-soft;
  border-color: rgba(173, 35, 53, 0.18);
  border-top-right-radius: r(4);
}
.bubble__text {
  font-size: r(13);
  line-height: 1.8;
  color: $ink;
  white-space: pre-wrap;
  word-break: break-word;
}
.bubble.user .bubble__text {
  color: $ink;
}
.bubble__paras {
  display: flex;
  flex-direction: column;
}
.bubble__para {
  font-size: r(13);
  line-height: 1.8;
  color: $ink;
  word-break: break-word;
}
.bubble__para + .bubble__para {
  margin-top: r(7);
  padding-top: r(7);
  border-top: 1px solid $line-2;
}
.bubble__lead {
  color: $clay;
  font-weight: 600;
}
.bubble.state-offscope,
.bubble.state-low {
  background: $paper-4;
  border-color: $line;
}
.next {
  margin-top: r(8);
  padding-top: r(8);
  border-top: 1px solid $line-2;
}
.next__label {
  display: block;
  font-size: $fs-caption;
  color: $ink-3;
  letter-spacing: r(0.5);
}
.next__links {
  display: flex;
  flex-wrap: wrap;
  margin-top: r(4);
}
.next__link {
  margin-right: r(14);
  font-size: $fs-note;
  color: $clay;
  border-bottom: 1px solid rgba(173, 35, 53, 0.35);
}
.ops {
  display: flex;
  align-items: center;
  margin-top: r(7);
}
.op {
  margin-right: r(8);
  padding: r(3) r(10);
  border-radius: $radius-pill;
  border: 1px solid $line;
  font-size: r(10);
  color: $ink-2;
  background: $paper-2;
}
.op.on {
  border-color: $clay;
  color: $clay;
}
</style>
