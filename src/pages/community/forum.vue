<script setup lang="ts">
/**
 * 香友会（帖子广场）。
 *
 * 贴吧式：谁都能发，能点赞、评论、收藏。
 * 这一页只负责列表，发帖在 compose 页，正文和评论在 post 页。
 *
 * 互动只改一条记录，计数由服务端（Demo 里是 mock）按记录算，
 * 所以这里不做本地加一减一，写完重新拉列表，避免和详情页的数字不一致。
 */
import { ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SError from '../../components/common/s-error.vue'
import { listPosts, toggleInteraction } from '../../services/community'
import type { PostWithState } from '../../services/types'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const posts = ref<PostWithState[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    posts.value = await listPosts()
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onShow(load)

onPullDownRefresh(async () => {
  await load()
  uni.stopPullDownRefresh()
})

/** 列表只留到「月-日 时:分」，翻年份没有意义 */
function fmt(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

async function toggle(post: PostWithState, kind: 'like' | 'collect') {
  const next = kind === 'like' ? !post.liked : !post.collected
  try {
    const res = await toggleInteraction(post.id, kind, next)
    if (kind === 'like') {
      post.liked = res.on
      post.likes = res.total
    } else {
      post.collected = res.on
      post.collects = res.total
      toast(res.on ? '已收藏' : '已取消收藏')
    }
  } catch (e) {
    toast(errorText(e, '操作失败'))
  }
}

function open(id: string) {
  uni.navigateTo({ url: `/pages-sub/community/post?id=${id}` })
}

function compose() {
  uni.navigateTo({ url: '/pages-sub/community/compose' })
}
</script>

<template>
  <view class="page">
    <PageHeader title="香友会" :sub="`${posts.length} 条动态`" />

    <view class="tip">
      <text class="tip__text">帖子公开展示，别留手机号和微信号；资料有出处再发，管理员会看。</text>
    </view>

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else>
      <SEmpty
        v-if="!posts.length"
        text="还没有香友发帖"
        hint="发第一条，聊聊你最近看到的河南"
        action="去发帖"
        @action="compose"
      />

      <view v-else class="feed">
        <view v-for="p in posts" :key="p.id" class="post" @tap="open(p.id)">
          <view class="post__head">
            <view class="post__seal">
              <text class="post__seal-text">{{ p.authorSeal }}</text>
            </view>
            <view class="post__who">
              <text class="post__name">{{ p.authorName }}</text>
              <text class="post__meta">{{ p.cityName }} · {{ fmt(p.createdAt) }}</text>
            </view>
            <text class="post__tag">{{ p.tag }}</text>
          </view>

          <text class="post__title">{{ p.title }}</text>
          <text class="post__excerpt">{{ p.body }}</text>

          <view class="post__pic" :class="`tone-${p.tone}`">
            <image class="post__illo" :src="`/static/illos/${p.illo}.png`" mode="aspectFit" />
          </view>

          <view class="acts">
            <view class="act" :class="{ on: p.liked }" @tap.stop="toggle(p, 'like')">
              <SIcon name="like" :size="15" :active="p.liked" />
              <text class="act__text">{{ p.likes || '赞' }}</text>
            </view>
            <view class="act" @tap.stop="open(p.id)">
              <SIcon name="comment" :size="15" />
              <text class="act__text">{{ p.comments || '评论' }}</text>
            </view>
            <view class="act" :class="{ on: p.collected }" @tap.stop="toggle(p, 'collect')">
              <SIcon name="bookmark" :size="15" />
              <text class="act__text">{{ p.collected ? '已收藏' : '收藏' }}</text>
            </view>
          </view>
        </view>
      </view>
    </block>

    <!-- 发帖：贴吧式的固定入口，滚到哪儿都能发 -->
    <view class="fab" @tap="compose">
      <text class="fab__plus">+</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(30);
}

.tip {
  margin: r(4) $gap-page 0;
  padding: r(9) r(11);
  border-radius: r(9);
  background: $ochre-soft;
}
.tip__text {
  font-size: r(10.5);
  line-height: 1.6;
  color: #7a5a24;
}

.pad {
  padding: r(10) $gap-page 0;
}

.feed {
  padding: r(10) $gap-page 0;
}
.post {
  margin-bottom: r(12);
  padding: r(13) r(13) r(6);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.post__head {
  display: flex;
  align-items: center;
}
.post__seal {
  width: r(30);
  height: r(30);
  border-radius: r(9);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.post__seal-text {
  font-family: $serif;
  font-size: r(15);
  font-weight: 700;
  color: $ink-inverse;
}
.post__who {
  flex: 1;
  min-width: 0;
  margin-left: r(9);
}
.post__name {
  font-size: r(12.5);
  font-weight: 600;
  color: $ink;
}
.post__meta {
  display: block;
  margin-top: r(2);
  font-size: r(10);
  color: $ink-3;
}
.post__tag {
  flex: none;
  padding: r(3) r(8);
  border-radius: r(6);
  background: $paper-3;
  font-size: r(10);
  color: $ink-2;
}
.post__title {
  display: block;
  margin-top: r(10);
  font-family: $serif;
  font-size: r(15.5);
  font-weight: 700;
  line-height: 1.45;
  color: $ink;
}
.post__excerpt {
  display: block;
  margin-top: r(6);
  font-size: r(11.5);
  line-height: 1.7;
  color: $ink-2;
  @include clamp(3);
}
.post__pic {
  height: r(84);
  margin-top: r(9);
  border-radius: r(10);
  display: flex;
  align-items: center;
  justify-content: center;
}
.post__illo {
  width: r(64);
  height: r(64);
}

.acts {
  display: flex;
  align-items: center;
  margin-top: r(6);
}
.act {
  display: flex;
  align-items: center;
  padding: r(7) r(10) r(7) 0;
  margin-right: r(12);
}
.act__text {
  margin-left: r(4);
  font-size: r(11);
  color: $ink-3;
}
.act.on .act__text {
  color: $clay;
  font-weight: 600;
}

.fab {
  position: fixed;
  right: r(18);
  bottom: r(26);
  width: r(46);
  height: r(46);
  border-radius: 50%;
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 r(4) r(14) rgba(168, 64, 46, 0.3);
  z-index: 20;
}
.fab__plus {
  margin-top: r(-2);
  font-size: r(27);
  font-weight: 300;
  line-height: 1;
  color: $ink-inverse;
}
</style>
