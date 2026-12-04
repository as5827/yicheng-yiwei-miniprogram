<script setup lang="ts">
/**
 * 问答历史。
 *
 * 点开一条会话不在本页展开，而是把会话 id 写进 storage 再返回问答页：
 * 会话的渲染、继续提问、反馈都只有一套实现，放在问答页里。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SError from '../../components/common/s-error.vue'
import { deleteConversation, listConversations } from '../../services/ai'
import type { ChatSession } from '../../services/types'
import { storage } from '../../platform/storage'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const SESSION_KEY = 'ai:active-session'

const sessions = ref<ChatSession[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    sessions.value = await listConversations()
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onShow(load)

/** 只保留到分钟，历史列表不需要秒和时区 */
function fmt(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function open(s: ChatSession) {
  storage.set(SESSION_KEY, s.id)
  const pages = getCurrentPages()
  if (pages.length > 1) uni.navigateBack()
  else uni.reLaunch({ url: '/pages/ai/index' })
}

function remove(s: ChatSession) {
  uni.showModal({
    title: '删除这条会话？',
    content: '删除后无法恢复',
    confirmText: '删除',
    confirmColor: '#a8402e',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await deleteConversation(s.id)
        toast('已删除')
        await load()
      } catch (e) {
        toast(errorText(e, '删除失败'))
      }
    }
  })
}
</script>

<template>
  <view class="page">
    <PageHeader title="问答历史" :sub="`${sessions.length} 条会话`" />

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else>
      <SEmpty
        v-if="!sessions.length"
        text="还没有问答记录"
        hint="去问牌牌问一个关于河南的问题"
      />
      <view v-else class="list">
        <view v-for="s in sessions" :key="s.id" class="row" @tap="open(s)">
          <view class="row__body">
            <text class="row__title">{{ s.title }}</text>
            <view class="row__meta">
              <text class="row__city">{{ s.cityName }}</text>
              <text class="row__dot">·</text>
              <text class="row__time">{{ fmt(s.updatedAt) }}</text>
              <text class="row__dot">·</text>
              <text class="row__time">{{ s.messages.length }} 条消息</text>
            </view>
          </view>
          <view class="row__del" @tap.stop="remove(s)">
            <text class="row__del-text">删除</text>
          </view>
          <SIcon name="chevron-right" :size="14" />
        </view>
      </view>
    </block>
  </view>
</template>

<style lang="scss" scoped>
.pad {
  padding: r(10) $gap-page;
}

.list {
  margin: r(6) $gap-page 0;
  border-radius: $radius-card;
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
.row__body {
  flex: 1;
  min-width: 0;
}
.row__title {
  font-size: r(13);
  color: $ink;
  @include clamp(1);
}
.row__meta {
  display: flex;
  align-items: center;
  margin-top: r(3);
}
.row__city {
  font-size: r(10);
  color: $clay;
}
.row__dot {
  margin: 0 r(4);
  font-size: r(10);
  color: $ink-3;
}
.row__time {
  font-size: r(10);
  color: $ink-3;
}
.row__del {
  flex: none;
  margin-right: r(8);
  padding: r(3) r(9);
  border-radius: $radius-pill;
  border: 1px solid $line;
}
.row__del-text {
  font-size: r(10);
  color: $ink-3;
}
</style>
