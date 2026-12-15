<script setup lang="ts">
/**
 * 文化内容卡片。
 *
 * feature 用在首屏「今日一味」，row 用在列表。
 * 两种形态的字段完全一样，差别只在排版，所以放一个组件里，
 * 避免两处各写一遍 clamp 和 tone 类名。
 */
import type { ArticleListItem } from '../../services/types'

withDefaults(defineProps<{ item: ArticleListItem; variant?: 'feature' | 'row' }>(), {
  variant: 'row'
})

const emit = defineEmits<{ (e: 'open', id: string): void }>()
</script>

<template>
  <view v-if="variant === 'feature'" class="fc" @tap="emit('open', item.id)">
    <view class="fc__cover" :class="`tone-${item.tone}`">
      <image class="fc__illo" :src="`/static/illos/${item.illo}.png`" mode="aspectFit" />
      <text class="fc__mark">{{ item.mark }}</text>
      <view class="fc__badge">
        <text class="fc__badge-text">今日一味</text>
      </view>
    </view>
    <view class="fc__body">
      <text class="fc__tag">{{ item.tag }}</text>
      <text class="fc__title">{{ item.title }}</text>
      <text class="fc__excerpt">{{ item.excerpt }}</text>
      <view class="fc__meta">
        <text class="fc__meta-text">{{ item.minutes }} 分钟读完</text>
        <text class="fc__dot">·</text>
        <text class="fc__meta-text">{{ item.collections }} 人收藏</text>
      </view>
    </view>
  </view>

  <view v-else class="rc" @tap="emit('open', item.id)">
    <view class="rc__body">
      <text class="rc__tag">{{ item.tag }}</text>
      <text class="rc__title">{{ item.title }}</text>
      <text class="rc__excerpt">{{ item.excerpt }}</text>
      <text class="rc__meta">{{ item.minutes }} 分钟 · {{ item.collections }} 人收藏</text>
    </view>
    <view class="rc__illo" :class="`tone-${item.tone}`">
      <image class="rc__img" :src="`/static/illos/${item.illo}.png`" mode="aspectFit" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
/* 首屏大卡 */
.fc {
  margin: 0 $gap-page;
  border-radius: $radius-lg;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid rgba(171, 98, 54, .2);
  box-shadow: $shadow-card;
}
.fc__cover {
  position: relative;
  height: r(178);
  display: flex;
  align-items: center;
  justify-content: center;
}
.fc__illo {
  width: r(118);
  height: r(118);
  opacity: 0.95;
}
.fc__mark {
  position: absolute;
  right: r(10);
  bottom: r(-14);
  font-family: $serif;
  font-size: r(80);
  font-weight: 700;
  color: rgba(36, 31, 26, 0.08);
}
.fc__badge {
  position: absolute;
  left: r(12);
  top: r(12);
  padding: r(3) r(9);
  border-radius: r(6);
  background: #fff5df;
  box-shadow: 0 r(2) r(9) rgba(80, 37, 22, .12);
}
.fc__badge-text {
  font-size: r(10);
  color: $clay;
  letter-spacing: r(0.5);
}
.fc__body {
  padding: r(14) r(15) r(15);
}
.fc__tag {
  font-size: r(10);
  color: $clay;
  letter-spacing: r(0.4);
}
.fc__title {
  display: block;
  margin-top: r(5);
  font-family: $serif;
  font-size: r(18);
  font-weight: 700;
  line-height: 1.45;
  color: $ink;
}
.fc__excerpt {
  display: block;
  margin-top: r(6);
  font-size: r(11.5);
  line-height: 1.7;
  color: $ink-2;
  @include clamp(2);
}
.fc__meta {
  display: flex;
  align-items: center;
  margin-top: r(8);
}
.fc__meta-text {
  font-size: r(10);
  color: $ink-3;
}
.fc__dot {
  margin: 0 r(5);
  font-size: r(10);
  color: $ink-3;
}

/* 列表行 */
.rc {
  display: flex;
  align-items: flex-start;
  padding: r(13) r(13);
  border-bottom: 1px solid $line-2;
  background: linear-gradient(105deg, #fffaf0, #fff7e9);
}
.rc:last-child {
  border-bottom: none;
}
.rc__body {
  flex: 1;
  min-width: 0;
}
.rc__tag {
  font-size: r(10);
  color: $clay;
  letter-spacing: r(0.3);
}
.rc__title {
  display: block;
  margin-top: r(3);
  font-family: $serif;
  font-size: r(14.5);
  font-weight: 600;
  line-height: 1.45;
  color: $ink;
  @include clamp(2);
}
.rc__excerpt {
  display: block;
  margin-top: r(4);
  font-size: r(11);
  line-height: 1.55;
  color: $ink-2;
  @include clamp(2);
}
.rc__meta {
  display: block;
  margin-top: r(5);
  font-size: r(10);
  color: $ink-3;
}
.rc__illo {
  width: r(58);
  height: r(58);
  border-radius: r(10);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-left: r(10);
}
.rc__img {
  width: r(44);
  height: r(44);
}
</style>
