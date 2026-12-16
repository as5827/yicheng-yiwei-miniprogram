<script setup lang="ts">
/**
 * 一条问答气泡。
 *
 * 拒答（low / offscope）换一种安静底色，别做得像报错——
 * 这是产品设计的一部分，不是异常。
 */
import type { ChatMessageRecord, FeedbackRating } from '../../services/types'
import SourceReference from './source-reference.vue'

const props = defineProps<{ message: ChatMessageRecord }>()

const emit = defineEmits<{ (e: 'feedback', rating: FeedbackRating, key: string): void }>()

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
        <text class="bubble__text">{{ message.text }}</text>
      </view>

      <SourceReference v-if="message.sources && message.sources.length" :sources="message.sources" />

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
.bubble.user {
  background: $clay-soft;
  border-color: rgba(173, 35, 53, 0.18);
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
  color: $ink;
}
.bubble.state-offscope,
.bubble.state-low {
  background: $paper-4;
  border-color: $line;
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
