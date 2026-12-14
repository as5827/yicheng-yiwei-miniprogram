<script setup lang="ts">
/**
 * 帖子详情。
 *
 * 参数只有 id。正文按 \n\n 分段渲染，段落之间的空行在数据层就约定好了。
 * 评论发出去之后重新拉一次列表：计数以服务端为准，前端不自己加一。
 */
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SError from '../../components/common/s-error.vue'
import { addComment, getPost, listComments, toggleInteraction } from '../../services/community'
import type { PostComment, PostWithState } from '../../services/types'
import { copyShareText } from '../../platform/share'
import { useAppStore } from '../../stores/app'
import { isApiError } from '../../services/error'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const app = useAppStore()

const post = ref<PostWithState | null>(null)
const comments = ref<PostComment[]>([])
const loading = ref(true)
const error = ref('')
const notFound = ref(false)
const draft = ref('')
const sending = ref(false)
const id = ref('')

const paragraphs = computed(() => (post.value ? post.value.body.split('\n\n') : []))
const canShare = computed(() => app.share.appMessage || app.share.copyLink)
const canSend = computed(() => draft.value.trim().length > 0 && !sending.value)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [detail, list] = await Promise.all([getPost(id.value), listComments(id.value)])
    post.value = detail
    comments.value = list
  } catch (e) {
    if (isApiError(e) && e.code === 40401) notFound.value = true
    else error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  id.value = (query?.id as string) ?? ''
  if (!id.value) {
    notFound.value = true
    loading.value = false
    return
  }
  load()
})

/** 只留到「月-日 时:分」，帖子不需要年份 */
function fmt(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

async function toggle(kind: 'like' | 'collect') {
  const p = post.value
  if (!p) return
  const next = kind === 'like' ? !p.liked : !p.collected
  try {
    const res = await toggleInteraction(p.id, kind, next)
    if (kind === 'like') {
      p.liked = res.on
      p.likes = res.total
    } else {
      p.collected = res.on
      p.collects = res.total
      toast(res.on ? '已收藏' : '已取消收藏')
    }
  } catch (e) {
    toast(errorText(e, '操作失败'))
  }
}

function onInput(e: Event) {
  draft.value = (e as unknown as { detail: { value: string } }).detail.value
}

async function send() {
  if (!canSend.value || !post.value) return
  sending.value = true
  try {
    await addComment(post.value.id, draft.value)
    draft.value = ''
    comments.value = await listComments(post.value.id)
    post.value.comments = comments.value.length
  } catch (e) {
    toast(errorText(e, '评论失败'))
  } finally {
    sending.value = false
  }
}

function share() {
  if (!post.value) return
  copyShareText(`${post.value.title} · 一城一味香友会`)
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
      <SSkeleton variant="line" :height="120" />
      <view class="gap" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <SEmpty
      v-else-if="notFound"
      text="这条帖子不在了"
      hint="可能被作者删除，回香友会看看别的"
    />

    <block v-else-if="post">
      <view class="head">
        <view class="seal">
          <text class="seal__text">{{ post.authorSeal }}</text>
        </view>
        <view class="who">
          <text class="who__name">{{ post.authorName }}</text>
          <text class="who__meta">{{ post.cityName }} · {{ fmt(post.createdAt) }}</text>
        </view>
        <text class="tag">{{ post.tag }}</text>
      </view>

      <text class="title">{{ post.title }}</text>

      <view class="body">
        <text v-for="(p, i) in paragraphs" :key="i" class="body__p">{{ p }}</text>
      </view>

      <view class="pic" :class="`tone-${post.tone}`">
        <image class="pic__illo" :src="`/static/illos/${post.illo}.png`" mode="aspectFit" />
      </view>

      <view class="acts">
        <view class="act" :class="{ on: post.liked }" @tap="toggle('like')">
          <SIcon name="like" :size="16" :active="post.liked" />
          <text class="act__text">{{ post.likes || '赞' }}</text>
        </view>
        <view class="act" :class="{ on: post.collected }" @tap="toggle('collect')">
          <SIcon name="bookmark" :size="16" />
          <text class="act__text">{{ post.collected ? '已收藏' : '收藏' }}</text>
        </view>
      </view>

      <view class="sec">
        <text class="sec__title">评论</text>
        <text class="sec__hint">{{ comments.length }} 条</text>
      </view>

      <SEmpty v-if="!comments.length" text="还没有评论" hint="说两句，楼主能看见" />

      <view v-else class="comments">
        <view v-for="c in comments" :key="c.id" class="comment">
          <view class="comment__seal">
            <text class="comment__seal-text">{{ c.userName.slice(0, 1) }}</text>
          </view>
          <view class="comment__body">
            <view class="comment__top">
              <text class="comment__name">{{ c.userName }}</text>
              <text class="comment__time">{{ fmt(c.at) }}</text>
            </view>
            <text class="comment__text">{{ c.text }}</text>
          </view>
        </view>
      </view>

      <view class="composer-pad" />

      <view class="composer">
        <view class="composer__field">
          <input
            class="composer__input"
            :value="draft"
            placeholder="说点什么"
            placeholder-class="ph"
            confirm-type="send"
            :maxlength="120"
            @input="onInput"
            @confirm="send"
          />
        </view>
        <view class="composer__send" :class="{ off: !canSend }" @tap="send">
          <image class="composer__send-icon" src="/static/icons/send--white.png" mode="aspectFit" />
        </view>
      </view>
    </block>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: env(safe-area-inset-bottom);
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

.head {
  display: flex;
  align-items: center;
  margin: r(2) $gap-page 0;
}
.seal {
  width: r(34);
  height: r(34);
  border-radius: r(10);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.seal__text {
  font-family: $serif;
  font-size: r(17);
  font-weight: 700;
  color: $ink-inverse;
}
.who {
  flex: 1;
  min-width: 0;
  margin-left: r(9);
}
.who__name {
  font-size: r(12.5);
  font-weight: 600;
  color: $ink;
}
.who__meta {
  display: block;
  margin-top: r(2);
  font-size: r(10);
  color: $ink-3;
}
.tag {
  flex: none;
  padding: r(3) r(8);
  border-radius: r(6);
  background: $paper-3;
  font-size: r(10);
  color: $ink-2;
}

.title {
  display: block;
  margin: r(14) $gap-page 0;
  font-family: $serif;
  font-size: r(19);
  font-weight: 700;
  line-height: 1.45;
  color: $ink;
}

.body {
  margin: r(10) $gap-page 0;
}
.body__p {
  display: block;
  margin-bottom: r(11);
  font-size: r(12.5);
  line-height: 1.9;
  color: $ink-2;
}

.pic {
  height: r(120);
  margin: r(4) $gap-page 0;
  border-radius: $radius-card;
  display: flex;
  align-items: center;
  justify-content: center;
}
.pic__illo {
  width: r(88);
  height: r(88);
}

.acts {
  display: flex;
  align-items: center;
  margin: r(8) $gap-page 0;
  padding: r(8) 0;
  border-bottom: 1px solid $line-2;
}
.act {
  display: flex;
  align-items: center;
  margin-right: r(20);
  padding: r(4) 0;
}
.act__text {
  margin-left: r(5);
  font-size: r(11.5);
  color: $ink-3;
}
.act.on .act__text {
  color: $clay;
  font-weight: 600;
}

.sec {
  display: flex;
  align-items: baseline;
  padding: r(14) $gap-page r(6);
}
.sec__title {
  font-family: $serif;
  font-size: r(14.5);
  font-weight: 700;
  color: $ink;
}
.sec__hint {
  margin-left: r(7);
  font-size: r(10.5);
  color: $ink-3;
}

.comments {
  margin: 0 $gap-page;
}
.comment {
  display: flex;
  padding: r(11) 0;
  border-bottom: 1px solid $line-2;
}
.comment__seal {
  width: r(28);
  height: r(28);
  border-radius: 50%;
  background: $paper-3;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.comment__seal-text {
  font-family: $serif;
  font-size: r(13);
  font-weight: 700;
  color: $ink-2;
}
.comment__body {
  flex: 1;
  min-width: 0;
  margin-left: r(9);
}
.comment__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.comment__name {
  font-size: r(11.5);
  font-weight: 600;
  color: $ink-2;
}
.comment__time {
  font-size: r(9.5);
  color: $ink-3;
}
.comment__text {
  display: block;
  margin-top: r(3);
  font-size: r(12);
  line-height: 1.7;
  color: $ink;
}

.composer-pad {
  height: r(64);
}

.composer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  padding: r(8) r(12);
  padding-bottom: calc(#{r(8)} + env(safe-area-inset-bottom));
  background: $paper-2;
  border-top: 1px solid $line;
}
.composer__field {
  flex: 1;
  padding: 0 r(12);
  height: r(34);
  border-radius: $radius-pill;
  background: $paper-3;
  display: flex;
  align-items: center;
}
.composer__input {
  flex: 1;
  font-size: r(12.5);
  color: $ink;
}
.composer__send {
  width: r(34);
  height: r(34);
  margin-left: r(9);
  border-radius: 50%;
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.composer__send.off {
  opacity: 0.45;
}
.composer__send-icon {
  width: r(15);
  height: r(15);
}
</style>
