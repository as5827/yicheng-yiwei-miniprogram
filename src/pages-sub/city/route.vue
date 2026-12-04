<script setup lang="ts">
/**
 * 路线详情。
 *
 * 参数：/pages-sub/city/route?id=r1
 * 时间轴按接口返回的 stops 顺序渲染，不在前端重排：行程顺序是编辑给的，不是算出来的。
 */
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SError from '../../components/common/s-error.vue'
import SIcon from '../../components/common/s-icon.vue'
import { getRoute } from '../../services/city'
import type { RouteDetail } from '../../services/types'
import { errorText } from '../../utils/error'

const item = ref<RouteDetail | null>(null)
const loading = ref(true)
const error = ref('')
const id = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    item.value = await getRoute(id.value)
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  id.value = (query?.id as string) ?? ''
  if (!id.value) {
    error.value = '缺少路线 id'
    loading.value = false
    return
  }
  load()
})
</script>

<template>
  <view class="page">
    <PageHeader :title="item?.title ?? '路线'" :sub="item?.duration ?? ''" />

    <view v-if="loading" class="pad">
      <SSkeleton variant="line" :height="26" />
      <view class="gap" />
      <SSkeleton variant="line" :height="160" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else-if="item">
      <view class="intro">
        <text class="intro__text">{{ item.intro }}</text>
        <view class="intro__meta">
          <SIcon name="pin" :size="12" />
          <text class="intro__meta-text">{{ item.duration }} · {{ item.stops.length }} 站</text>
        </view>
      </view>

      <view class="sec">
        <text class="sec__title">怎么走</text>
      </view>

      <view class="route">
        <view v-for="(s, i) in item.stops" :key="i" class="stop">
          <view class="stop__line">
            <view class="stop__dot" />
            <view v-if="i < item.stops.length - 1" class="stop__bar" />
          </view>
          <view class="stop__body">
            <text class="stop__time">{{ s.time }}</text>
            <text class="stop__name">{{ s.name }}</text>
            <text class="stop__note">{{ s.note }}</text>
          </view>
        </view>
      </view>

      <view v-if="item.tips.length" class="tips">
        <view class="tips__head">
          <SIcon name="spark" :size="13" />
          <text class="tips__title">路上注意</text>
        </view>
        <view v-for="(t, i) in item.tips" :key="i" class="tip">
          <view class="tip__dot" />
          <text class="tip__text">{{ t }}</text>
        </view>
      </view>

      <view class="src">
        <text class="src__text">资料来源：{{ item.source }}</text>
      </view>
    </block>
  </view>
</template>

<style lang="scss" scoped>
.pad {
  padding: r(10) $gap-page;
}
.gap {
  height: r(10);
}

.intro {
  margin: r(6) $gap-page 0;
  padding: r(14);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.intro__text {
  font-size: r(12.5);
  line-height: 1.85;
  color: $ink-2;
}
.intro__meta {
  display: flex;
  align-items: center;
  margin-top: r(9);
  padding-top: r(9);
  border-top: 1px solid $line-2;
}
.intro__meta-text {
  margin-left: r(4);
  font-size: r(10.5);
  color: $ink-3;
}

.route {
  margin: 0 $gap-page;
  padding: r(14) r(12) r(4);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.stop {
  display: flex;
}
.stop__line {
  width: r(20);
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: none;
}
.stop__dot {
  width: r(7);
  height: r(7);
  border-radius: 50%;
  background: $clay;
  margin-top: r(6);
}
.stop__bar {
  flex: 1;
  width: 1px;
  background: $line;
  margin: r(3) 0;
}
.stop__body {
  flex: 1;
  padding: 0 0 r(16) r(6);
}
.stop__time {
  font-size: r(10);
  color: $clay;
  letter-spacing: r(0.6);
}
.stop__name {
  display: block;
  margin-top: r(1);
  font-family: $serif;
  font-size: r(13.5);
  font-weight: 600;
  color: $ink;
}
.stop__note {
  display: block;
  margin-top: r(2);
  font-size: r(11);
  line-height: 1.55;
  color: $ink-2;
}

.tips {
  margin: r(12) $gap-page 0;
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
  margin: r(16) $gap-page r(20);
  padding-top: r(12);
  border-top: 1px solid $line-2;
}
.src__text {
  font-size: r(10);
  color: $ink-3;
}
</style>
