<script setup lang="ts">
/**
 * 香牌详情。
 *
 * 参数只有 uid：绑定成功后的跳转、「我的香牌」点进来都走这里。
 * 「问这座城的事」会带 cityId 进问牌牌，检索范围跟着这块牌走；
 * 解绑只摘凭证，不影响已看过的内容。
 */
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SError from '../../components/common/s-error.vue'
import { getPlaque, listPlaques, unbindPlaque } from '../../services/plaque'
import type { IncensePlaque } from '../../services/types'
import { copyShareText } from '../../platform/share'
import { useAppStore } from '../../stores/app'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const app = useAppStore()

const plaque = ref<IncensePlaque | null>(null)
const bound = ref(false)
const loading = ref(true)
const error = ref('')
const uid = ref('')

const canShare = computed(() => app.share.appMessage || app.share.copyLink)

async function load() {
  loading.value = true
  error.value = ''
  try {
    // 两次请求并行：牌面信息与「是否已绑」互不依赖
    const [info, mine] = await Promise.all([getPlaque(uid.value), listPlaques()])
    plaque.value = info
    bound.value = mine.some((p) => p.uid === info.uid)
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onLoad((query) => {
  uid.value = (query?.uid as string) ?? ''
  if (!uid.value) {
    error.value = '缺少香牌 UID'
    loading.value = false
    return
  }
  load()
})

function ask() {
  if (!plaque.value) return
  uni.navigateTo({ url: `/pages/ai/index?cityId=${plaque.value.cityId}` })
}

function goBind() {
  uni.navigateTo({ url: '/pages-sub/plaque/bind' })
}

function confirmUnbind() {
  const p = plaque.value
  if (!p) return
  uni.showModal({
    title: '解绑这块香牌？',
    content: `解绑后《${p.name}》的城市讲解与专属问答会一起失效，随时可以再绑回来。`,
    confirmText: '解绑',
    confirmColor: '#a8402e',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await unbindPlaque(p.uid)
        toast('已解绑')
        uni.navigateBack()
      } catch (e) {
        toast(errorText(e, '解绑失败'))
      }
    }
  })
}

function share() {
  if (!plaque.value) return
  copyShareText(`我在一城一味绑了香牌《${plaque.value.name}》，一牌解锁${plaque.value.cityName}的讲解与问答。`)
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
      <SSkeleton variant="line" :height="170" />
      <view class="gap" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else-if="plaque">
      <!-- 牌面 -->
      <view class="hero" :class="`tone-${plaque.tone}`">
        <image class="hero__illo" :src="`/static/illos/${plaque.illo}.png`" mode="aspectFit" />
        <view class="hero__plate">
          <text class="hero__name">{{ plaque.name }}</text>
          <text class="hero__uid">{{ plaque.uid }}</text>
        </view>
        <view class="hero__tags">
          <text class="hero__tag">{{ plaque.cityName }}</text>
          <text class="hero__tag" :class="{ 'hero__tag--on': bound }">{{ bound ? '已绑定' : '未绑定' }}</text>
        </view>
      </view>

      <!-- 香牌信息 -->
      <view class="facts">
        <view class="fact">
          <text class="fact__label">香型</text>
          <text class="fact__value">{{ plaque.scent }}</text>
        </view>
        <view class="fact">
          <text class="fact__label">香韵</text>
          <text class="fact__value">{{ plaque.note }}</text>
        </view>
        <view class="fact">
          <text class="fact__label">养护</text>
          <text class="fact__value">{{ plaque.care }}</text>
        </view>
        <view class="fact">
          <text class="fact__label">批次</text>
          <text class="fact__value">{{ plaque.batch }}</text>
        </view>
      </view>

      <!-- 权益 -->
      <view class="sec">
        <text class="sec__title">{{ bound ? '已解锁' : '绑定后解锁' }}</text>
        <text class="sec__hint">{{ plaque.cityName }}</text>
      </view>
      <view class="unlocks">
        <view v-for="u in plaque.unlocks" :key="u" class="unlock">
          <SIcon name="check" :size="13" />
          <text class="unlock__text">{{ u }}</text>
        </view>
      </view>

      <view class="note">
        <text class="note__text">
          香牌遗失或损坏，凭 UID {{ plaque.uid }} 与批次 {{ plaque.batch }} 在香友会群里找管理员处理。
        </text>
      </view>

      <view class="actions">
        <view class="action action--primary" @tap="ask">
          <SIcon name="ask" :size="15" />
          <text class="action__text">问{{ plaque.cityName }}的事</text>
        </view>
        <view v-if="bound" class="action" @tap="confirmUnbind">
          <text class="action__text action__text--danger">解绑</text>
        </view>
        <view v-else class="action" @tap="goBind">
          <text class="action__text">去绑定</text>
        </view>
      </view>
    </block>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(24);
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

.hero {
  margin: r(2) $gap-page 0;
  padding: r(18) r(14) r(13);
  border-radius: $radius-card;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.hero__illo {
  width: r(56);
  height: r(56);
}
.hero__plate {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: r(9);
}
.hero__name {
  font-family: $serif;
  font-size: r(21);
  font-weight: 700;
  letter-spacing: r(2);
  color: $ink;
}
.hero__uid {
  margin-top: r(5);
  padding: r(2) r(9);
  border-radius: r(6);
  background: rgba(255, 255, 255, 0.55);
  font-size: r(10.5);
  letter-spacing: r(1);
  color: $ink-2;
}
.hero__tags {
  display: flex;
  margin-top: r(10);
}
.hero__tag {
  margin: 0 r(4);
  padding: r(3) r(9);
  border-radius: $radius-pill;
  background: rgba(255, 255, 255, 0.6);
  font-size: r(10);
  color: $ink-2;
}
.hero__tag--on {
  background: $clay;
  color: $ink-inverse;
}

.facts {
  margin: r(12) $gap-page 0;
  padding: r(4) r(13);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.fact {
  display: flex;
  align-items: flex-start;
  padding: r(10) 0;
  border-bottom: 1px solid $line-2;
}
.fact:last-child {
  border-bottom: none;
}
.fact__label {
  width: r(42);
  flex: none;
  font-size: r(11);
  color: $ink-3;
}
.fact__value {
  flex: 1;
  font-size: r(11.5);
  line-height: 1.65;
  color: $ink-2;
}

.sec {
  display: flex;
  align-items: baseline;
  padding: r(16) $gap-page r(8);
}
.sec__title {
  font-family: $serif;
  font-size: r(15);
  font-weight: 700;
  color: $ink;
}
.sec__hint {
  margin-left: r(7);
  font-size: r(10.5);
  color: $ink-3;
}

.unlocks {
  margin: 0 $gap-page;
  padding: r(12);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.unlock {
  display: flex;
  align-items: center;
  padding: r(5) 0;
}
.unlock__text {
  margin-left: r(8);
  font-size: r(11.5);
  color: $ink-2;
}

.note {
  margin: r(12) $gap-page 0;
  padding: r(11) r(12);
  border-radius: r(11);
  background: $ochre-soft;
}
.note__text {
  font-size: r(10.5);
  line-height: 1.7;
  color: #7a5a24;
}

.actions {
  display: flex;
  margin: r(16) $gap-page 0;
}
.action {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: r(11) r(18);
  border-radius: $radius-pill;
  border: 1px solid $line;
  background: $paper-2;
}
.action--primary {
  flex: 1;
  margin-right: r(9);
  border-color: $clay;
  background: $clay;
}
.action--primary .action__text {
  color: $ink-inverse;
  font-weight: 600;
}
.action__text {
  margin-left: r(5);
  font-size: r(12);
  color: $ink-2;
}
.action__text--danger {
  margin-left: 0;
  color: $clay;
}
</style>
