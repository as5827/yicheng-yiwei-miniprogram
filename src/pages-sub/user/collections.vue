<script setup lang="ts">
/**
 * 我的收藏。
 *
 * 列表直接复用文化列表的 row 卡片，字段完全对得上，不用再写一套排版。
 * 从详情页取消收藏后返回，onShow 会重拉一次，条数立刻对上。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SError from '../../components/common/s-error.vue'
import CultureCard from '../../components/culture/culture-card.vue'
import { listCollections } from '../../services/user'
import type { ArticleListItem } from '../../services/types'
import { errorText } from '../../utils/error'

const rows = ref<ArticleListItem[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await listCollections()
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onShow(load)

function open(id: string) {
  uni.navigateTo({ url: `/pages-sub/culture/detail?id=${id}` })
}

function goCulture() {
  uni.reLaunch({ url: '/pages/culture/index' })
}
</script>

<template>
  <view class="page">
    <PageHeader title="我的收藏" :sub="`${rows.length} 条`" />

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else>
      <SEmpty
        v-if="!rows.length"
        text="还没收藏过内容"
        hint="在内容详情页点收藏，之后会出现在这里"
        action="去看内容"
        @action="goCulture"
      />
      <view v-else class="list">
        <CultureCard v-for="a in rows" :key="a.id" :item="a" variant="row" @open="open" />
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
</style>
