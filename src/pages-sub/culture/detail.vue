<script setup lang="ts">
/**
 * 文化内容详情。
 *
 * 参数只有一个 id：/pages-sub/culture/detail?id=xxx
 * 正文拿到后再记一次浏览，记录失败不影响阅读。
 *
 * 分享按钮按平台能力显示：H5 没有小程序转发，就退化成复制文案；
 * 两个能力都没有时整颗按钮不渲染，不给用户一个必然失败的入口。
 */
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SError from '../../components/common/s-error.vue'
import { getCulture } from '../../services/culture'
import type { Article } from '../../services/types'
import { copyShareText } from '../../platform/share'
import { useAppStore } from '../../stores/app'
import { useUserStore } from '../../stores/user'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const app = useAppStore()
const userStore = useUserStore()

const article = ref<Article | null>(null)
const loading = ref(true)
const error = ref('')
const id = ref('')

const collected = computed(() => (article.value ? userStore.isCollected(article.value.id) : false))
const canShare = computed(() => app.share.appMessage || app.share.copyLink)

async function load() {
  loading.value = true
  error.value = ''
  try {
    article.value = await getCulture(id.value)
    userStore.view(id.value)
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  id.value = (query?.id as string) ?? ''
  if (!id.value) {
    error.value = '缺少内容 id'
    loading.value = false
    return
  }
  load()
})

async function toggleCollect() {
  if (!article.value) return
  try {
    const on = await userStore.toggle(article.value.id)
    toast(on ? '已收藏' : '已取消收藏')
  } catch (e) {
    toast(errorText(e, '收藏失败'))
  }
}

function share() {
  if (!article.value) return
  copyShareText(`${article.value.title} · 一城一味`)
}
</script>

<template>
  <view class="page">
    <PageHeader title="" sub="" back>
      <template #right>
        <view v-if="canShare" class="hdr__share" @tap="share">
          <SIcon name="share" :size="16" />
        </view>
      </template>
    </PageHeader>

    <view v-if="loading" class="pad">
      <SSkeleton variant="line" :height="180" />
      <view class="gap" />
      <SSkeleton variant="line" :height="28" />
      <view class="gap" />
      <SSkeleton variant="line" :height="120" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else-if="article">
      <!-- 封面 -->
      <view class="cover" :class="`tone-${article.tone}`">
        <image class="cover__illo" :src="`/static/illos/${article.illo}.png`" mode="aspectFit" />
        <text class="cover__mark">{{ article.mark }}</text>
        <view class="cover__tag">
          <text class="cover__tag-text">{{ article.tag }}</text>
        </view>
      </view>

      <!-- 标题 -->
      <view class="head">
        <text class="head__title">{{ article.title }}</text>
        <view class="head__meta">
          <text class="head__meta-text">{{ article.source }}</text>
          <text class="head__dot">·</text>
          <text class="head__meta-text">{{ article.minutes }} 分钟读完</text>
          <text class="head__dot">·</text>
          <text class="head__meta-text">{{ article.reviewedAt }}</text>
        </view>
      </view>

      <!-- 正文 -->
      <view class="body">
        <text v-for="(p, i) in article.body" :key="i" class="para">{{ p }}</text>

        <view v-if="article.quote" class="quote">
          <text class="quote__text">{{ article.quote.text }}</text>
          <text class="quote__from">—— {{ article.quote.from }}</text>
        </view>

        <view v-if="article.tips && article.tips.length" class="tips">
          <view class="tips__head">
            <SIcon name="spark" :size="13" />
            <text class="tips__title">看点提示</text>
          </view>
          <view v-for="(t, i) in article.tips" :key="i" class="tip">
            <view class="tip__dot" />
            <text class="tip__text">{{ t }}</text>
          </view>
        </view>
      </view>

      <view class="src">
        <text class="src__text">资料来源：{{ article.source }}</text>
        <text class="src__text">本页内容仅限河南省，未经授权请勿转载</text>
      </view>

      <!-- 操作条 -->
      <view class="actions">
        <view class="actions__collect" :class="{ on: collected }" @tap="toggleCollect">
          <SIcon name="bookmark" :size="17" :active="collected" />
          <text class="actions__collect-text">{{ collected ? '已收藏' : '收藏' }}</text>
        </view>
        <view v-if="canShare" class="actions__share" @tap="share">
          <SIcon name="share" :size="16" />
          <text class="actions__share-text">{{ app.share.appMessage ? '分享' : '复制' }}</text>
        </view>
      </view>
    </block>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(90);
}

.hdr__share {
  width: r(32);
  height: r(32);
  border-radius: 50%;
  background: $paper-2;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pad {
  padding: r(10) $gap-page;
}
.gap {
  height: r(10);
}

.cover {
  position: relative;
  margin: r(4) $gap-page 0;
  height: r(180);
  border-radius: $radius-lg;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cover__illo {
  width: r(140);
  height: r(140);
  opacity: 0.95;
}
.cover__mark {
  position: absolute;
  right: r(10);
  bottom: r(-16);
  font-family: $serif;
  font-size: r(92);
  font-weight: 700;
  color: rgba(36, 31, 26, 0.08);
}
.cover__tag {
  position: absolute;
  left: r(12);
  top: r(12);
  padding: r(3) r(9);
  border-radius: r(6);
  background: rgba(255, 253, 248, 0.82);
}
.cover__tag-text {
  font-size: r(10);
  color: $clay;
  letter-spacing: r(0.5);
}

.head {
  padding: r(16) $gap-page 0;
}
.head__title {
  font-family: $serif;
  font-size: r(22);
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: r(0.5);
  color: $ink;
}
.head__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-top: r(8);
}
.head__meta-text {
  font-size: r(10.5);
  color: $ink-3;
}
.head__dot {
  margin: 0 r(5);
  font-size: r(10.5);
  color: $ink-3;
}

.body {
  padding: r(14) $gap-page 0;
}
.para {
  display: block;
  margin-bottom: r(14);
  font-size: r(13.5);
  line-height: $lh-prose;
  color: $ink-2;
  text-align: justify;
}

.quote {
  margin: r(6) 0 r(16);
  padding: r(12) r(14);
  border-left: r(2) solid $clay;
  background: $clay-soft;
  border-radius: 0 r(8) r(8) 0;
}
.quote__text {
  font-family: $serif;
  font-size: r(13);
  line-height: 1.8;
  color: #6d3327;
}
.quote__from {
  display: block;
  margin-top: r(6);
  font-size: r(10.5);
  color: #8a5a4d;
}

.tips {
  padding: r(13);
  border-radius: r(12);
  background: $paper-2;
  border: 1px solid $line;
}
.tips__head {
  display: flex;
  align-items: center;
  margin-bottom: r(8);
}
.tips__title {
  margin-left: r(5);
  font-size: r(11.5);
  font-weight: 600;
  color: $ink;
}
.tip {
  display: flex;
  align-items: flex-start;
  margin-top: r(6);
}
.tip__dot {
  width: r(5);
  height: r(5);
  border-radius: 50%;
  background: $ochre;
  margin: r(8) r(7) 0 0;
  flex: none;
}
.tip__text {
  flex: 1;
  font-size: r(11.5);
  line-height: 1.75;
  color: $ink-2;
}

.src {
  margin: r(18) $gap-page r(10);
  padding-top: r(12);
  border-top: 1px solid $line-2;
}
.src__text {
  display: block;
  font-size: r(10);
  color: $ink-3;
  line-height: 1.9;
}

.actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  padding: r(9) $gap-page;
  padding-bottom: calc(r(9) + env(safe-area-inset-bottom));
  background: $paper-2;
  border-top: 1px solid $line;
}
.actions__collect {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  height: r(38);
  border-radius: $radius-pill;
  border: 1px solid $clay;
  margin-right: r(10);
}
.actions__collect.on {
  background: $clay;
}
.actions__collect-text {
  margin-left: r(5);
  font-size: r(12.5);
  font-weight: 600;
  color: $clay;
}
.actions__collect.on .actions__collect-text {
  color: $ink-inverse;
}
.actions__share {
  width: r(76);
  height: r(38);
  border-radius: $radius-pill;
  background: $paper-3;
  display: flex;
  align-items: center;
  justify-content: center;
}
.actions__share-text {
  margin-left: r(4);
  font-size: r(12);
  color: $ink-2;
}
</style>
