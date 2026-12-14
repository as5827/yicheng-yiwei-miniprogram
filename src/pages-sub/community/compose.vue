<script setup lang="ts">
/**
 * 发帖。
 *
 * 只收标题、正文、标签三样：城市跟着当前浏览的城市走，作者跟着账号走，
 * 都交给服务端补，页面上少两个必然填错的输入框。
 *
 * 发布成功用 navigateBack，列表页 onShow 会重新拉一遍，不用手动回传数据。
 */
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import { createPost } from '../../services/community'
import { useCityStore } from '../../stores/city'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const TAGS = ['香事', '见闻', '提问']

const cityStore = useCityStore()

const title = ref('')
const body = ref('')
const tag = ref(TAGS[0])
const submitting = ref(false)
const error = ref('')

const canSubmit = computed(() => title.value.trim().length >= 2 && body.value.trim().length >= 5)

onShow(() => {
  void cityStore.init()
})

/** 小程序的事件对象带 detail.value，H5 的 DOM 事件里没有这个字段 */
function onTitle(e: Event) {
  title.value = (e as unknown as { detail: { value: string } }).detail.value
}

function onBody(e: Event) {
  body.value = (e as unknown as { detail: { value: string } }).detail.value
}

async function submit() {
  if (submitting.value) return
  if (title.value.trim().length < 2) {
    error.value = '标题至少 2 个字'
    return
  }
  if (body.value.trim().length < 5) {
    error.value = '正文至少 5 个字，说清楚再发'
    return
  }

  submitting.value = true
  error.value = ''
  try {
    await createPost({ title: title.value, body: body.value, tag: tag.value })
    toast('已发布')
    uni.navigateBack()
  } catch (e) {
    error.value = errorText(e, '发布失败，稍后再试')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <view class="page">
    <PageHeader title="发帖" sub="香友会 · 公开展示" />

    <view class="card">
      <input
        class="title"
        :value="title"
        placeholder="起个标题，30 字以内"
        placeholder-class="ph"
        :maxlength="30"
        @input="onTitle"
      />

      <textarea
        class="body"
        :value="body"
        placeholder="说说你看到的、吃到的、想问的…… 分段请空一行"
        placeholder-class="ph"
        :maxlength="500"
        auto-height
        @input="onBody"
      />

      <view class="meta">
        <text class="meta__city">{{ cityStore.current.name }}</text>
        <text class="meta__hint">城市取你正在浏览的，发出来会显示在帖子头部</text>
      </view>
    </view>

    <view class="sec">
      <text class="sec__title">标签</text>
      <text class="sec__hint">选一个</text>
    </view>
    <view class="tags">
      <text
        v-for="t in TAGS"
        :key="t"
        class="tag"
        :class="{ on: t === tag }"
        @tap="tag = t"
      >
        {{ t }}
      </text>
    </view>

    <text v-if="error" class="err">{{ error }}</text>

    <view class="submit" :class="{ off: !canSubmit || submitting }" @tap="submit">
      <text class="submit__text">{{ submitting ? '发布中…' : '发布' }}</text>
    </view>

    <view class="foot">
      <text class="foot__text">发帖前请确认：不留手机号微信号，不转未核实的消息。</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(24);
}

.card {
  margin: r(4) $gap-page 0;
  padding: r(14);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.title {
  height: r(28);
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  color: $ink;
}
.body {
  width: 100%;
  min-height: r(150);
  margin-top: r(10);
  padding-top: r(10);
  border-top: 1px solid $line-2;
  font-size: r(12.5);
  line-height: 1.8;
  color: $ink-2;
}
.meta {
  display: flex;
  align-items: center;
  margin-top: r(10);
  padding-top: r(10);
  border-top: 1px solid $line-2;
}
.meta__city {
  flex: none;
  padding: r(2) r(8);
  border-radius: r(5);
  background: $paper-3;
  font-size: r(10);
  color: $ink-2;
}
.meta__hint {
  margin-left: r(7);
  font-size: r(10);
  color: $ink-3;
  @include clamp(1);
}

.sec {
  display: flex;
  align-items: baseline;
  padding: r(14) $gap-page r(8);
}
.sec__title {
  font-family: $serif;
  font-size: r(14);
  font-weight: 700;
  color: $ink;
}
.sec__hint {
  margin-left: r(7);
  font-size: r(10);
  color: $ink-3;
}

.tags {
  display: flex;
  padding: 0 $gap-page;
}
.tag {
  margin-right: r(8);
  padding: r(6) r(14);
  border-radius: $radius-pill;
  background: $paper-2;
  border: 1px solid $line;
  font-size: r(11.5);
  color: $ink-2;
}
.tag.on {
  background: $clay-soft;
  border-color: $clay;
  color: $clay;
  font-weight: 600;
}

.err {
  display: block;
  margin: r(12) $gap-page 0;
  font-size: r(11);
  color: $clay;
}

.submit {
  margin: r(18) $gap-page 0;
  padding: r(12) 0;
  border-radius: $radius-pill;
  background: $clay;
  text-align: center;
}
.submit.off {
  opacity: 0.5;
}
.submit__text {
  font-size: r(13);
  font-weight: 600;
  color: $ink-inverse;
}

.foot {
  margin-top: r(12);
  display: flex;
  justify-content: center;
}
.foot__text {
  font-size: r(10);
  color: $ink-3;
}
</style>
