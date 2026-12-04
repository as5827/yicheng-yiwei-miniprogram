<script setup lang="ts">
/**
 * 景点详情。
 *
 * 参数：/pages-sub/city/attraction?id=a1
 * 实用信息（地址、开放时间、提示）放在正文之后，先让人知道这是什么，再考虑怎么去。
 */
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SError from '../../components/common/s-error.vue'
import SIcon from '../../components/common/s-icon.vue'
import { getAttraction } from '../../services/city'
import type { AttractionDetail } from '../../services/types'
import { errorText } from '../../utils/error'

const item = ref<AttractionDetail | null>(null)
const loading = ref(true)
const error = ref('')
const id = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    item.value = await getAttraction(id.value)
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  id.value = (query?.id as string) ?? ''
  if (!id.value) {
    error.value = '缺少景点 id'
    loading.value = false
    return
  }
  load()
})
</script>

<template>
  <view class="page">
    <PageHeader :title="item?.name ?? '景点'" :sub="item?.area ?? ''" />

    <view v-if="loading" class="pad">
      <SSkeleton variant="line" :height="140" />
      <view class="gap" />
      <SSkeleton variant="line" :height="28" />
      <view class="gap" />
      <SSkeleton variant="line" :height="100" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else-if="item">
      <view class="cover" :class="`tone-${item.tone}`">
        <image class="cover__illo" :src="`/static/illos/${item.illo}.png`" mode="aspectFit" />
        <text class="cover__suggest">{{ item.suggest }}</text>
      </view>

      <view class="head">
        <text class="head__brief">{{ item.brief }}</text>
        <view class="head__meta">
          <SIcon name="pin" :size="12" />
          <text class="head__meta-text">{{ item.area }}</text>
        </view>
      </view>

      <view class="body">
        <text v-for="(p, i) in item.intro" :key="i" class="para">{{ p }}</text>
      </view>

      <view v-if="item.address || item.hours" class="info">
        <view v-if="item.address" class="info__row">
          <text class="info__label">地址</text>
          <text class="info__value">{{ item.address }}</text>
        </view>
        <view v-if="item.hours" class="info__row">
          <text class="info__label">开放</text>
          <text class="info__value">{{ item.hours }}</text>
        </view>
      </view>

      <view v-if="item.tips.length" class="tips">
        <view class="tips__head">
          <SIcon name="spark" :size="13" />
          <text class="tips__title">去之前先看</text>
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

.cover {
  position: relative;
  margin: r(4) $gap-page 0;
  height: r(160);
  border-radius: $radius-lg;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cover__illo {
  width: r(124);
  height: r(124);
  opacity: 0.95;
}
.cover__suggest {
  position: absolute;
  left: r(12);
  bottom: r(12);
  padding: r(3) r(10);
  border-radius: r(6);
  background: rgba(255, 253, 248, 0.85);
  font-size: r(10);
  color: $ink-2;
}

.head {
  padding: r(15) $gap-page 0;
}
.head__brief {
  display: block;
  font-size: r(13.5);
  line-height: 1.8;
  color: $ink;
  font-weight: 500;
}
.head__meta {
  display: flex;
  align-items: center;
  margin-top: r(8);
}
.head__meta-text {
  margin-left: r(4);
  font-size: r(10.5);
  color: $ink-3;
}

.body {
  padding: r(14) $gap-page 0;
}
.para {
  display: block;
  margin-bottom: r(13);
  font-size: r(13);
  line-height: $lh-prose;
  color: $ink-2;
  text-align: justify;
}

.info {
  margin: r(4) $gap-page 0;
  padding: r(12) r(13);
  border-radius: r(12);
  background: $paper-2;
  border: 1px solid $line;
}
.info__row {
  display: flex;
  align-items: flex-start;
  margin-bottom: r(8);
}
.info__row:last-child {
  margin-bottom: 0;
}
.info__label {
  width: r(34);
  flex: none;
  font-size: r(10.5);
  color: $ink-3;
}
.info__value {
  flex: 1;
  font-size: r(11.5);
  line-height: 1.7;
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
