<script setup lang="ts">
/**
 * 文章详情。
 *
 * 页面参数只有一个 id：/pages/article/index?id=xxx
 * 进来先拉正文，成功后再记一次浏览（失败不影响阅读）。
 *
 * 收藏按钮读的是 user store 的 isCollected，点一下先本地切换再请求，
 * 请求失败要回滚 —— 现在没做回滚，因为 Demo 里只有"成功"这一种结果；
 * 接真后端后请补上 try/catch 回滚。
 */
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import SIcon from '../../components/s-icon.vue'
import SSkeleton from '../../components/s-skeleton.vue'
import SError from '../../components/s-error.vue'
import { getCulture } from '../../services/api'
import type { Article } from '../../services/types'
import { useUserStore } from '../../stores/user'
import { system } from '../../utils/system'
import { toast, toastError } from '../../utils/toast'

const userStore = useUserStore()

const article = ref<Article | null>(null)
const loading = ref(true)
const error = ref('')
const id = ref('')

const collected = computed(() => (article.value ? userStore.isCollected(article.value.id) : false))

async function load() {
  loading.value = true
  error.value = ''
  try {
    article.value = await getCulture(id.value)
    // 记一次浏览，失败不打扰用户
    userStore.view(id.value)
  } catch (e) {
    error.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  id.value = (query?.id as string) ?? ''
  if (!id.value) {
    error.value = '缺少文章 id'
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
    toastError(e, '收藏失败')
  }
}

function back() {
  const pages = getCurrentPages()
  if (pages.length > 1) uni.navigateBack()
  else uni.reLaunch({ url: '/pages/index/index' })
}

function share() {
  // 小程序里真正的分享要开 onShareAppMessage，这里只给个提示
  toast('右上角菜单里可以转发')
}
</script>

<template>
  <view class="page">
    <!-- 顶部 -->
    <view class="bar" :style="{ paddingTop: system.statusBarHeight + 'px' }">
      <view class="bar__inner">
        <view class="bar__btn" @tap="back">
          <SIcon name="back" :size="18" />
        </view>
        <view class="bar__btn" @tap="share">
          <SIcon name="share" :size="17" />
        </view>
      </view>
    </view>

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

      <!-- 标题区 -->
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

        <!-- 引文 -->
        <view v-if="article.quote" class="quote">
          <text class="quote__text">{{ article.quote.text }}</text>
          <text class="quote__from">—— {{ article.quote.from }}</text>
        </view>

        <!-- 小贴士 -->
        <view v-if="article.tips && article.tips.length" class="tips">
          <view class="tips__head">
            <SIcon name="spark" :size="13" />
            <text class="tips__title">怎么听出来</text>
          </view>
          <view v-for="(t, i) in article.tips" :key="i" class="tip">
            <view class="tip__dot" />
            <text class="tip__text">{{ t }}</text>
          </view>
        </view>
      </view>

      <!-- 底部来源 -->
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
        <view class="actions__share" @tap="share">
          <SIcon name="share" :size="16" />
          <text class="actions__share-text">分享</text>
        </view>
      </view>
    </block>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(90);
}

/* 顶部按钮 */
.bar {
  background: $paper;
}
.bar__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: r(6) r(14);
}
.bar__btn {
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
  padding: r(10) r(18);
}
.gap {
  height: r(10);
}

/* 封面 */
.cover {
  position: relative;
  margin: r(4) r(18) 0;
  height: r(180);
  border-radius: r(18);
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

/* 标题 */
.head {
  padding: r(16) r(18) 0;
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

/* 正文 */
.body {
  padding: r(14) r(18) 0;
}
.para {
  display: block;
  margin-bottom: r(14);
  font-size: r(13.5);
  line-height: 1.95;
  color: $ink-2;
  text-align: justify;
}

/* 引文 */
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

/* 小贴士 */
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

/* 来源 */
.src {
  margin: r(18) r(18) r(10);
  padding-top: r(12);
  border-top: 1px solid $line-2;
}
.src__text {
  display: block;
  font-size: r(10);
  color: $ink-3;
  line-height: 1.9;
}

/* 操作条 */
.actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  padding: r(9) r(18);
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
  border-radius: r(999);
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
  color: #fff;
}
.actions__share {
  width: r(76);
  height: r(38);
  border-radius: r(999);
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

.tone-clay {
  background: $clay-soft;
}
.tone-celadon {
  background: $celadon-soft;
}
.tone-ochre {
  background: $ochre-soft;
}
.tone-plum {
  background: $plum-soft;
}
.tone-paper {
  background: $paper-3;
}
</style>
