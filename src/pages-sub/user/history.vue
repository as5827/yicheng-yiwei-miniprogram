<script setup lang="ts">
/**
 * 浏览记录。
 *
 * 只记文章（技术方案里浏览记录的对象是文化内容），景点和路线不进这个列表。
 * 记录按最近一次阅读排序，重复阅读会提到最前。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SError from '../../components/common/s-error.vue'
import { listHistory } from '../../services/user'
import type { HistoryItem } from '../../services/types'
import { errorText } from '../../utils/error'

const rows = ref<HistoryItem[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await listHistory()
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onShow(load)

function fmt(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function open(id: string) {
  uni.navigateTo({ url: `/pages-sub/culture/detail?id=${id}` })
}

function goCulture() {
  uni.reLaunch({ url: '/pages/culture/index' })
}
</script>

<template>
  <view class="page">
    <PageHeader title="浏览记录" :sub="`${rows.length} 条`" />

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else>
      <SEmpty
        v-if="!rows.length"
        text="还没有浏览记录"
        hint="看过的内容会自动记在这里"
        action="去看内容"
        @action="goCulture"
      />
      <view v-else class="list">
        <view v-for="h in rows" :key="h.id" class="row" @tap="open(h.id)">
          <view class="row__body">
            <text class="row__title">{{ h.title }}</text>
            <text class="row__sub">{{ h.tag }} · {{ fmt(h.at) }}</text>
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
.row__sub {
  display: block;
  margin-top: r(3);
  font-size: r(10);
  color: $ink-3;
}
</style>
