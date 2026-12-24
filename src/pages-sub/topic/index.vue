<script setup lang="ts">
/**
 * 香文化专题列表。
 *
 * 通用专题页：history 香文化历史 / formula 香方 / craft 制香科普，
 * 按 categoryId 取对应文章，复用文化列表卡片与详情页。
 */
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SError from '../../components/common/s-error.vue'
import CultureCard from '../../components/culture/culture-card.vue'
import { getCultures } from '../../services/culture'
import type { ArticleListItem } from '../../services/types'
import { errorText } from '../../utils/error'

const TOPICS: Record<string, { title: string; sub: string }> = {
  history: { title: '香文化历史', sub: '一缕烟里的用香脉络' },
  formula: { title: '香方', sub: '香材配伍与香韵' },
  craft: { title: '制香科普', sub: '工艺流程与日常养护' }
}

const type = ref('history')
const meta = computed(() => TOPICS[type.value] ?? TOPICS.history)
const rows = ref<ArticleListItem[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await getCultures({ categoryId: type.value, pageSize: 50 })
    rows.value = res.list
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onLoad((q) => {
  const t = q?.type
  if (t && TOPICS[t]) type.value = t
})

onShow(load)

function open(id: string) {
  uni.navigateTo({ url: `/pages-sub/culture/detail?id=${id}` })
}
</script>

<template>
  <view class="page">
    <PageHeader :title="meta.title" :sub="`${rows.length} 篇 · ${meta.sub}`" />

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <SEmpty v-else-if="!rows.length" text="还没有更多内容" hint="后续更新的专题内容会出现在这里" />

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
