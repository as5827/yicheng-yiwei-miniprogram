<script setup lang="ts">
/**
 * 香文化 · 全部帖子。
 *
 * 首页「查看更多」进入，展示所有省级香文化内容，复用文化列表 row 卡片。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SError from '../../components/common/s-error.vue'
import CultureCard from '../../components/culture/culture-card.vue'
import { getHomePosts } from '../../services/culture'
import type { ArticleListItem } from '../../services/types'
import { errorText } from '../../utils/error'

const rows = ref<ArticleListItem[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await getHomePosts(50)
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
</script>

<template>
  <view class="page">
    <PageHeader title="香文化 · 全部" :sub="`${rows.length} 篇`" />

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <SEmpty v-else-if="!rows.length" text="还没有更多帖子" hint="后续更新的香文化内容会出现在这里" />

    <view v-else class="list">
      <CultureCard v-for="a in rows" :key="a.id" :item="a" variant="row" @open="open" />
    </view>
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
