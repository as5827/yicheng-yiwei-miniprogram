<script setup lang="ts">
/**
 * 我的香牌。
 *
 * 一块牌对应一座城：绑定后才能问这座城的专属问题、看城市讲解。
 * 解绑不删数据，只是把凭证摘掉，再绑回来即可，所以这里只做确认弹窗，不做二次页。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SError from '../../components/common/s-error.vue'
import { listPlaques, unbindPlaque } from '../../services/plaque'
import type { BoundPlaque } from '../../services/types'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const rows = ref<BoundPlaque[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await listPlaques()
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}

onShow(load)

/** 列表只要日期，绑定时间精确到分没有意义 */
function fmt(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '--'
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function open(uid: string) {
  uni.navigateTo({ url: `/pages-sub/plaque/detail?uid=${uid}` })
}

function add() {
  uni.navigateTo({ url: '/pages-sub/plaque/bind' })
}

function confirmUnbind(row: BoundPlaque) {
  uni.showModal({
    title: '解绑这块香牌？',
    content: `解绑后《${row.name}》的城市讲解与专属问答会一起失效，随时可以再绑回来。`,
    confirmText: '解绑',
    confirmColor: '#a8402e',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await unbindPlaque(row.uid)
        toast('已解绑')
        await load()
      } catch (e) {
        toast(errorText(e, '解绑失败'))
      }
    }
  })
}
</script>

<template>
  <view class="page">
    <PageHeader title="我的香牌" :sub="`${rows.length} 枚`" />

    <view class="tip">
      <SIcon name="spark" :size="14" />
      <text class="tip__text">
        点开香牌，查看香韵、养护方法和你选的配件。没有实物也可以先体验绑定。
      </text>
    </view>

    <view v-if="loading" class="pad">
      <SSkeleton variant="card" />
      <SSkeleton variant="card" />
    </view>

    <SError v-else-if="error" :message="error" @retry="load" />

    <block v-else>
      <SEmpty
        v-if="!rows.length"
        text="还没有绑定香牌"
        hint="拿到实物后输入牌背上的 UID；暂时没有实物，也可以先选一座城体验"
        action="去绑定"
        @action="add"
      />

      <view v-else class="cards">
        <view v-for="p in rows" :key="p.uid" class="card">
          <view class="card__main" @tap="open(p.uid)">
            <view class="face" :class="`tone-${p.tone}`">
              <image v-if="p.cover" class="face__photo" :src="p.cover" mode="aspectFill" />
              <image
                v-else
                class="face__illo"
                :src="`/static/illos/${p.illo}.png`"
                mode="aspectFit"
              />
            </view>
            <view class="info">
              <view class="info__top">
                <text class="info__name">{{ p.name }}</text>
                <text class="info__city">{{ p.cityName }}</text>
              </view>
              <text class="info__scent">{{ p.scent }} · {{ p.note }}</text>
              <text class="info__meta">{{ p.uid }} · 绑定于 {{ fmt(p.boundAt) }}</text>
            </view>
            <SIcon name="chevron-right" :size="13" />
          </view>
          <view class="acts">
            <text class="acts__btn" @tap="open(p.uid)">查看权益</text>
            <text class="acts__btn acts__btn--danger" @tap="confirmUnbind(p)">解绑</text>
          </view>
        </view>
      </view>

      <view class="add" @tap="add">
        <SIcon name="plus" :size="14" />
        <text class="add__text">绑定新香牌</text>
      </view>
    </block>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: r(24);
}

.tip {
  display: flex;
  align-items: flex-start;
  margin: r(4) $gap-page 0;
  padding: r(10) r(12);
  border-radius: r(11);
  background: $ochre-soft;
}
.tip__text {
  flex: 1;
  margin-left: r(7);
  font-size: r(10.5);
  line-height: 1.65;
  color: #7a5a24;
}

.pad {
  padding: r(12) $gap-page 0;
}

.cards {
  padding: r(12) $gap-page 0;
}
.card {
  margin-bottom: r(10);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
  overflow: hidden;
}
.card__main {
  display: flex;
  align-items: center;
  padding: r(12);
}
.face {
  width: r(52);
  height: r(52);
  border-radius: r(11);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.face__photo {
  width: 100%;
  height: 100%;
  border-radius: r(9);
}
.face__illo {
  width: r(32);
  height: r(32);
}
.info {
  flex: 1;
  min-width: 0;
  margin: 0 r(9) 0 r(11);
}
.info__top {
  display: flex;
  align-items: center;
}
.info__name {
  font-family: $serif;
  font-size: r(15);
  font-weight: 700;
  color: $ink;
}
.info__city {
  margin-left: r(7);
  padding: r(1) r(6);
  border-radius: r(5);
  background: $paper-3;
  font-size: r(9.5);
  color: $ink-2;
}
.info__scent {
  display: block;
  margin-top: r(4);
  font-size: r(11);
  color: $ink-2;
  @include clamp(1);
}
.info__meta {
  display: block;
  margin-top: r(3);
  font-size: r(9.5);
  letter-spacing: r(0.2);
  color: $ink-3;
}
.acts {
  display: flex;
  border-top: 1px solid $line-2;
}
.acts__btn {
  flex: 1;
  padding: r(9) 0;
  text-align: center;
  font-size: r(11.5);
  color: $ink-2;
}
.acts__btn + .acts__btn {
  border-left: 1px solid $line-2;
}
.acts__btn--danger {
  color: $clay;
}

.add {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: r(4) $gap-page 0;
  padding: r(12);
  border-radius: $radius-pill;
  border: 1px dashed $line;
}
.add__text {
  margin-left: r(5);
  font-size: r(12);
  color: $ink-2;
}
</style>
