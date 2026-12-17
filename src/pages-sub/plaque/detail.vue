<script setup lang="ts">
/**
 * 香牌详情。
 *
 * 参数只有 uid：绑定成功后的跳转、「我的香牌」点进来都走这里。
 * 「问这座城的事」会带 cityId 进问牌牌，检索范围跟着这块牌走；
 * 解绑只摘凭证，不影响已看过的内容。
 */
import { computed, ref } from 'vue'
import StoryAudio from '../../components/plaque/story-audio.vue'
import { storage } from '../../platform/storage'
import { onLoad, onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SError from '../../components/common/s-error.vue'
import { getPlaque, listPlaques, unbindPlaque } from '../../services/plaque'
import { atlas } from '../../services/atlas'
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

const fittings = [
  ['流苏', '包挂或车挂，丝线垂下，随步子轻轻摇动。'],
  ['金属扣', '扣上钥匙圈，出门时随手带走。'],
  ['挂绳', '挂在衣柜里，和衣物留一点距离。'],
  ['别针', '别在外套或布包上，当一枚小徽章。'],
  ['木支架', '把香牌立在书桌上，避开直射阳光。']
]
const choice = ref(0)
function choose(index: number) {
  choice.value = index
  storage.set('fitting:' + uid.value, index)
}
const canShare = computed(() => app.share.appMessage || app.share.copyLink)

const atlasIndex = computed(() => {
  const idx = atlas.findIndex((a) => a.name === plaque.value?.cityName)
  return idx >= 0 ? idx : 0
})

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
  const saved = storage.get<number>('fitting:' + uid.value, 0)
  choice.value = fittings[saved] ? saved : 0
})
onShow(() => {
  if (uid.value) void load()
})

function ask() {
  if (!plaque.value) return
  uni.navigateTo({ url: `/pages/ai/index?cityId=${plaque.value.cityId}` })
}

function goAtlas() {
  if (!plaque.value) return
  uni.navigateTo({ url: `/pages-sub/city/atlas?index=${atlasIndex.value}` })
}

function goCatalog() {
  if (!plaque.value) return
  uni.navigateTo({ url: `/pages-sub/plaque/catalog?city=${plaque.value.cityId}` })
}

function goBind() {
  if (!plaque.value) return
  uni.navigateTo({
    url:
      '/pages-sub/plaque/bind?cityId=' +
      plaque.value.cityId +
      '&uid=' +
      encodeURIComponent(plaque.value.uid)
  })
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
        if (getCurrentPages().length > 1) uni.navigateBack()
        else uni.reLaunch({ url: '/pages/culture/index' })
      } catch (e) {
        toast(errorText(e, '解绑失败'))
      }
    }
  })
}

function share() {
  if (!plaque.value) return
  copyShareText(
    `在一城一味发现了香牌《${plaque.value.name}》，一牌解锁${plaque.value.cityName}的讲解与问答。`
  )
}
</script>

<template>
  <view class="page">
    <PageHeader title="香牌小记" back>
      <template #right>
        <view v-if="canShare" class="hdr__share" @tap="share">
          <SIcon name="share" :size="16" />
        </view>
      </template>
    </PageHeader>

    <view v-if="loading" class="pad">
      <SSkeleton variant="line" :height="200" />
      <view class="gap" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else-if="plaque">
      <!-- 牌面：视觉主体 -->
      <view class="stage" :class="`tone-${plaque.tone}`">
        <image
          v-if="plaque.cover"
          class="stage__cover"
          :src="plaque.cover"
          mode="aspectFill"
        />
        <image
          v-else
          class="stage__illo"
          :src="`/static/illos/${plaque.illo}.png`"
          mode="aspectFit"
        />
        <view v-if="plaque.narration" class="stage__sound">
          <StoryAudio :src="plaque.narration" />
        </view>
      </view>

      <!-- 香牌身份卡 -->
      <view class="identity">
        <view class="identity__top">
          <view class="identity__title">
            <text class="identity__eyebrow">一城一香 · {{ plaque.cityName }}</text>
            <text class="identity__name">{{ plaque.name }}</text>
          </view>
          <view class="state" :class="{ 'state--on': bound }">
            <view class="state__dot" />
            <text class="state__text">{{ bound ? '已绑定' : '未绑定' }}</text>
          </view>
        </view>
        <view class="identity__uid">
          <text class="identity__uid-label">UID</text>
          <text class="identity__uid-code">{{ plaque.uid }}</text>
          <text class="identity__uid-city">{{ plaque.cityName }}</text>
        </view>
        <text class="identity__hint">{{
          bound ? '已凭这枚 UID 解锁下方文化权益' : '绑定这枚 UID 后解锁城市讲解与专属问答'
        }}</text>
      </view>

      <!-- 牌面小记 -->
      <view v-if="plaque.story" class="story">
        <text class="story__label">牌面小记</text>
        <text class="story__text">{{ plaque.story }}</text>
      </view>

      <!-- 香牌信息 -->
      <view class="sec">
        <text class="sec__title">香牌信息</text>
        <text class="sec__hint">香型 · 香韵 · 养护 · 批次</text>
      </view>
      <view class="info">
        <view class="info__grid">
          <view class="info__cell">
            <text class="info__label">香型</text>
            <text class="info__value info__value--strong">{{ plaque.scent }}</text>
          </view>
          <view class="info__cell">
            <text class="info__label">生产批次</text>
            <text class="info__value info__value--code">{{ plaque.batch }}</text>
          </view>
        </view>
        <view class="info__row">
          <text class="info__label">香韵</text>
          <text class="info__value">{{ plaque.note }}</text>
        </view>
        <view class="info__row">
          <text class="info__label">养护</text>
          <text class="info__value">{{ plaque.care }}</text>
        </view>
      </view>

      <!-- 个性化搭配 -->
      <view class="sec">
        <text class="sec__title">配件搭配</text>
        <text class="sec__hint">仅为个人偏好</text>
      </view>
      <view class="fittings">
        <view class="choices">
          <view
            v-for="(fit, i) in fittings"
            :key="fit[0]"
            class="choice"
            :class="{ selected: i === choice }"
            @tap="choose(i)"
          >
            <view class="choice__dot" :class="{ on: i === choice }" />
            <text class="choice__text">{{ fit[0] }}</text>
          </view>
        </view>
        <view class="usage">
          <text class="usage__title">当前搭配 · {{ fittings[choice][0] }}</text>
          <text class="usage__text">{{ fittings[choice][1] }}</text>
        </view>
        <text class="local">搭配偏好只保存在本机，可随时更换</text>
      </view>

      <!-- 文化权益 -->
      <view class="sec">
        <text class="sec__title">{{ bound ? '已解锁' : '绑定后解锁' }}</text>
        <text class="sec__hint">数字文化权益</text>
      </view>
      <view class="rights" :class="{ 'rights--on': bound }">
        <view class="rights__head">
          <view class="rights__icon">
            <SIcon name="book-open" :size="14" />
          </view>
          <view class="rights__headtext">
            <text class="rights__title">{{
              bound ? '数字文化权益已生效' : '绑定 UID 后生效'
            }}</text>
            <text class="rights__uid">UID {{ plaque.uid }} · {{ plaque.cityName }}</text>
          </view>
          <text class="rights__state">{{ bound ? '已解锁' : '待绑定' }}</text>
        </view>
        <view class="unlocks">
          <view v-for="(u, idx) in plaque.unlocks" :key="u" class="unlock">
            <text class="unlock__idx">{{ idx + 1 }}</text>
            <text class="unlock__text">{{ u }}</text>
          </view>
        </view>
      </view>

      <view class="note">
        <text class="note__text">
          香牌遗失或损坏，凭 UID {{ plaque.uid }} 与批次 {{ plaque.batch }} 在香友群里找管理员处理。
        </text>
      </view>

      <!-- 城市文化入口 -->
      <view class="sec">
        <text class="sec__title">继续了解{{ plaque.cityName }}</text>
        <text class="sec__hint">由香牌去往这座城</text>
      </view>
      <view class="explore">
        <view class="explore__item" @tap="goAtlas">
          <view class="explore__icon">
            <SIcon name="book-open" :size="14" />
          </view>
          <view class="explore__body">
            <text class="explore__title">翻开{{ plaque.cityName }}图鉴</text>
            <text class="explore__sub">纹样、典故与物产</text>
          </view>
          <SIcon name="chevron-right" :size="13" />
        </view>
        <view class="explore__item" @tap="goCatalog">
          <view class="explore__icon">
            <SIcon name="city" :size="14" />
          </view>
          <view class="explore__body">
            <text class="explore__title">{{ plaque.cityName }}的其他香牌</text>
            <text class="explore__sub">同城香事，一城多款</text>
          </view>
          <SIcon name="chevron-right" :size="13" />
        </view>
      </view>

      <view class="actions">
        <view class="action action--primary" @tap="ask">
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
  padding-bottom: calc(#{r(32)} + env(safe-area-inset-bottom));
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

/* 牌面展示 */
.stage {
  position: relative;
  height: r(226);
  margin: r(8) $gap-page 0;
  border-radius: $radius-lg;
  border: 1px solid $line;
  overflow: hidden;
}
.stage__cover {
  display: block;
  width: 100%;
  height: 100%;
}
.stage__illo {
  display: block;
  width: 100%;
  height: 100%;
}
.stage__sound {
  position: absolute;
  right: r(14);
  bottom: r(14);
}

/* 身份信息卡：压在牌面下缘 */
.identity {
  position: relative;
  z-index: 2;
  margin: r(-18) $gap-page 0;
  padding: r(14);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.identity__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.identity__title {
  flex: 1;
  min-width: 0;
}
.identity__eyebrow {
  display: block;
  font-size: $fs-caption;
  letter-spacing: r(0.8);
  color: $ink-3;
}
.identity__name {
  display: block;
  margin-top: r(3);
  font-family: $serif;
  font-size: r(26);
  font-weight: 700;
  line-height: 1.2;
  color: $ink;
  letter-spacing: r(1);
}
.state {
  display: flex;
  align-items: center;
  flex: none;
  margin-left: r(10);
  padding: r(4) r(8);
  border-radius: $radius-pill;
  background: $paper-3;
}
.state__dot {
  width: r(5);
  height: r(5);
  border-radius: 50%;
  background: $ink-3;
  margin-right: r(4);
}
.state__text {
  font-size: $fs-caption;
  color: $ink-3;
}
.state--on {
  background: $clay-soft;
}
.state--on .state__dot {
  background: $clay;
}
.state--on .state__text {
  color: $clay;
  font-weight: 600;
}
.identity__uid {
  display: flex;
  align-items: center;
  margin-top: r(11);
  padding-top: r(10);
  border-top: 1px solid $line-2;
}
.identity__uid-label {
  font-size: $fs-caption;
  letter-spacing: r(1);
  color: $ink-3;
}
.identity__uid-code {
  margin-left: r(7);
  font-size: r(12);
  font-weight: 600;
  letter-spacing: r(0.6);
  color: $ink;
}
.identity__uid-city {
  margin-left: r(8);
  padding-left: r(8);
  border-left: 1px solid $line;
  font-size: $fs-caption;
  color: $ink-2;
}
.identity__hint {
  display: block;
  margin-top: r(7);
  font-size: $fs-caption;
  line-height: 1.5;
  color: $ink-3;
}

/* 牌面小记 */
.story {
  margin: r(14) $gap-page 0;
  padding-left: r(11);
  border-left: 2px solid $line;
}
.story__label {
  display: block;
  margin-bottom: r(4);
  font-family: $serif;
  font-size: r(13);
  letter-spacing: r(1);
  color: $ink-3;
}
.story__text {
  display: block;
  font-size: r(13.5);
  line-height: 1.9;
  color: $ink-2;
}

/* 通用小标题 */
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
  font-size: $fs-meta;
  color: $ink-3;
}

/* 香牌信息 */
.info {
  margin: 0 $gap-page;
  padding: 0 r(13);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.info__grid {
  display: flex;
  border-bottom: 1px solid $line-2;
}
.info__cell {
  flex: 1;
  min-width: 0;
  padding: r(11) 0;
}
.info__cell + .info__cell {
  padding-left: r(12);
  border-left: 1px solid $line-2;
}
.info__row {
  display: flex;
  align-items: flex-start;
  padding: r(11) 0;
  border-bottom: 1px solid $line-2;
}
.info__row:last-child {
  border-bottom: none;
}
.info__label {
  display: block;
  width: r(46);
  flex: none;
  padding-top: r(1);
  font-size: r(11);
  color: $ink-3;
}
.info__cell .info__label {
  width: auto;
  padding-top: 0;
  margin-bottom: r(4);
}
.info__value {
  flex: 1;
  font-size: r(13);
  line-height: 1.75;
  color: $ink-2;
}
.info__value--strong {
  font-family: $serif;
  font-size: r(15);
  font-weight: 700;
  color: $ink;
  line-height: 1.4;
}
.info__value--code {
  font-size: r(11.5);
  letter-spacing: r(0.5);
  color: $ink-2;
  line-height: 1.5;
}

/* 配件搭配 */
.fittings {
  margin: 0 $gap-page;
  padding: r(13);
  border-radius: $radius-card;
  background: $paper-4;
  border: 1px solid $line-2;
}
.choices {
  display: flex;
  flex-wrap: wrap;
  gap: r(7);
}
.choice {
  display: flex;
  align-items: center;
  padding: r(8) r(11);
  border-radius: r(8);
  background: $paper-2;
  border: 1px solid $line;
}
.choice__dot {
  width: r(6);
  height: r(6);
  border-radius: 50%;
  border: 1px solid $ink-3;
  margin-right: r(5);
  flex: none;
}
.choice__dot.on {
  border-color: $ink-inverse;
  background: $ink-inverse;
}
.choice__text {
  font-size: r(12.5);
  color: $ink-2;
}
.choice.selected {
  background: $clay;
  border-color: $clay;
}
.choice.selected .choice__text {
  color: $ink-inverse;
  font-weight: 600;
}
.usage {
  margin-top: r(11);
  padding: r(10) r(11);
  border-radius: r(8);
  background: $paper-2;
  border: 1px solid $line-2;
}
.usage__title {
  display: block;
  font-family: $serif;
  font-size: r(12.5);
  font-weight: 700;
  color: $ink;
}
.usage__text {
  display: block;
  margin-top: r(4);
  font-size: r(12);
  line-height: 1.7;
  color: $ink-2;
}
.local {
  display: block;
  margin-top: r(9);
  font-size: $fs-caption;
  color: $ink-3;
}

/* 文化权益 */
.rights {
  margin: 0 $gap-page;
  padding: r(13);
  border-radius: $radius-card;
  background: $paper-4;
  border: 1px solid $line-2;
}
.rights--on {
  background: $paper-2;
  border-color: $line;
}
.rights__head {
  display: flex;
  align-items: center;
  padding-bottom: r(11);
  border-bottom: 1px solid $line-2;
}
.rights__icon {
  width: r(30);
  height: r(30);
  border-radius: r(8);
  background: $paper-3;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-right: r(9);
}
.rights__headtext {
  flex: 1;
  min-width: 0;
}
.rights__title {
  display: block;
  font-size: r(12.5);
  font-weight: 600;
  color: $ink;
}
.rights__uid {
  display: block;
  margin-top: r(2);
  font-size: $fs-caption;
  color: $ink-3;
  letter-spacing: r(0.3);
}
.rights__state {
  flex: none;
  margin-left: r(8);
  padding: r(3) r(8);
  border-radius: $radius-pill;
  background: $paper-3;
  font-size: $fs-caption;
  color: $ink-3;
}
.rights--on .rights__state {
  background: $clay-soft;
  color: $clay;
  font-weight: 600;
}
.unlocks {
  padding-top: r(4);
}
.unlock {
  display: flex;
  align-items: flex-start;
  padding: r(7) 0;
}
.unlock__idx {
  width: r(18);
  height: r(18);
  line-height: r(18);
  flex: none;
  margin-right: r(8);
  border-radius: r(5);
  background: $paper-3;
  text-align: center;
  font-family: $serif;
  font-size: r(10.5);
  color: $ink-2;
}
.rights--on .unlock__idx {
  background: $clay-soft;
  color: $clay;
}
.unlock__text {
  flex: 1;
  font-size: r(12.5);
  line-height: 1.65;
  color: $ink-2;
}

/* 遗失提示 */
.note {
  margin: r(12) $gap-page 0;
  padding: r(11) r(12);
  border-radius: $radius-card;
  background: $paper-4;
  border: 1px solid $line-2;
}
.note__text {
  font-size: $fs-meta;
  line-height: 1.75;
  color: $ink-2;
}

/* 城市文化入口 */
.explore {
  margin: 0 $gap-page;
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
  overflow: hidden;
}
.explore__item {
  display: flex;
  align-items: center;
  padding: r(12);
  border-bottom: 1px solid $line-2;
}
.explore__item:last-child {
  border-bottom: none;
}
.explore__icon {
  width: r(30);
  height: r(30);
  border-radius: r(8);
  background: $paper-4;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-right: r(10);
}
.explore__body {
  flex: 1;
  min-width: 0;
}
.explore__title {
  display: block;
  font-size: r(13);
  color: $ink;
}
.explore__sub {
  display: block;
  margin-top: r(2);
  font-size: $fs-caption;
  color: $ink-3;
}

/* 底部操作 */
.actions {
  display: flex;
  margin: r(18) $gap-page 0;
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
