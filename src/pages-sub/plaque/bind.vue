<script setup lang="ts">
/**
 * 绑定香牌。
 *
 * 三条输入路径，优先级从真到演示：
 *   1. 扫码（牌背/包装盒上的码就是 UID，NFC 写入的也是这串）；
 *   2. 手动输入 UID（没有相机、码磨花了时的兜底）；
 *   3. 选城市体验（没有实物时给评审看的演示入口，直接绑该城的一枚香牌）。
 *
 * UID 校验放服务端，前端只负责把原文带上；查不到时错误文案由接口给。
 */
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import { bindPlaque, listCatalog } from '../../services/plaque'
import type { IncensePlaque } from '../../services/types'
import { useCityStore } from '../../stores/city'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const cityStore = useCityStore()

const uid = ref('')
const submitting = ref(false)
const error = ref('')
const catalog = ref<IncensePlaque[]>([])
const pickedCityId = ref<number | null>(null)

const demoRows = computed(() => catalog.value.filter((p) => p.cityId === pickedCityId.value))

onLoad((q) => {
  if (q?.uid) uid.value = String(q.uid)
  if (Number(q?.cityId)) pickedCityId.value = Number(q?.cityId)
})
onShow(async () => {
  await cityStore.init()
  if (!cityStore.list.some((c) => c.id === pickedCityId.value))
    pickedCityId.value = cityStore.current.id
  if (!catalog.value.length) {
    try {
      catalog.value = await listCatalog()
    } catch (e) {
      console.warn('[plaque] 香牌目录拉取失败', e)
    }
  }
})

/** 小程序的事件对象带 detail.value，H5 的 DOM 事件里没有这个字段 */
function onInput(e: Event) {
  uid.value = (e as unknown as { detail: { value: string } }).detail.value
}

async function submit() {
  if (submitting.value) return
  const value = uid.value.trim()
  if (!value) {
    error.value = '先填入牌背上的 UID'
    return
  }
  submitting.value = true
  error.value = ''
  try {
    const bound = await bindPlaque(value)
    toast('绑定成功')
    uni.redirectTo({ url: `/pages-sub/plaque/detail?uid=${bound.uid}` })
  } catch (e) {
    error.value = errorText(e, '绑定失败，稍后再试')
  } finally {
    submitting.value = false
  }
}

function scan() {
  // #ifdef H5
  toast('网页端没有扫码，手动输入牌背上的 UID 就行')
  return
  // #endif
  uni.scanCode({
    success: (res) => {
      uid.value = (res.result ?? '').trim()
      if (uid.value) submit()
    },
    fail: () => toast('没扫出来，可以手动输入 UID')
  })
}

async function bindDemo(p: IncensePlaque) {
  if (submitting.value) return
  submitting.value = true
  try {
    await bindPlaque(p.uid)
    toast(`已绑定《${p.name}》`)
    uni.redirectTo({ url: `/pages-sub/plaque/detail?uid=${p.uid}` })
  } catch (e) {
    toast(errorText(e, '绑定失败'))
  } finally {
    submitting.value = false
  }
}

function pickCity(id: number) {
  pickedCityId.value = id
}
</script>

<template>
  <view class="page">
    <PageHeader title="绑定香牌" sub="UID 在牌背，包装盒上也印了一串" />

    <view class="card">
      <text class="card__label">香牌 UID</text>
      <view class="field">
        <input
          class="field__input"
          :value="uid"
          placeholder="如 HN-ZZ-0001"
          placeholder-class="ph"
          confirm-type="done"
          :maxlength="24"
          @input="onInput"
          @confirm="submit"
        />
        <view class="field__scan" @tap="scan">
          <SIcon name="search" :size="16" />
          <text class="field__scan-text">扫码</text>
        </view>
      </view>

      <text v-if="error" class="err">{{ error }}</text>

      <view class="submit" :class="{ off: submitting }" @tap="submit">
        <text class="submit__text">{{ submitting ? '绑定中…' : '绑定' }}</text>
      </view>

      <view class="notes">
        <text class="notes__item">· 一枚牌对应一座城，一个账号可以绑多枚，也能随时解绑。</text>
        <text class="notes__item"
          >· 当前演示支持编号绑定，小程序端还可扫码。NFC 触碰暂未接入。</text
        >
        <text class="notes__item">· UID 无效不会卡住你，站内内容照常浏览。</text>
      </view>
    </view>

    <view class="divider">
      <view class="divider__line" />
      <text class="divider__text">没有实物香牌？</text>
      <view class="divider__line" />
    </view>

    <view class="demo">
      <text class="demo__title">选一座城，先体验绑定后的效果</text>
      <text class="demo__sub">选择下方任一款，在本机体验绑定。</text>

      <view class="cities">
        <text
          v-for="c in cityStore.list"
          :key="c.id"
          class="chip"
          :class="{ on: c.id === pickedCityId }"
          @tap="pickCity(c.id)"
        >
          {{ c.name }}
        </text>
      </view>

      <view v-if="!demoRows.length" class="demo__empty">
        <text class="demo__empty-text">这座城还没有上架的香牌</text>
      </view>

      <view v-for="p in demoRows" :key="p.uid" class="row">
        <view class="row__face" :class="`tone-${p.tone}`">
          <image v-if="p.cover" class="row__photo" :src="p.cover" mode="aspectFill" />
          <image v-else class="row__illo" :src="`/static/illos/${p.illo}.png`" mode="aspectFit" />
        </view>
        <view class="row__body">
          <text class="row__name">{{ p.name }}</text>
          <text class="row__meta">{{ p.uid }} · {{ p.scent }}</text>
        </view>
        <view class="row__btn" @tap="bindDemo(p)">
          <text class="row__btn-text">绑定</text>
        </view>
      </view>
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
.card__label {
  font-size: r(11);
  font-weight: 600;
  color: $ink-2;
}

.field {
  display: flex;
  align-items: center;
  margin-top: r(8);
  padding: r(3) r(4) r(3) r(12);
  border-radius: r(11);
  background: $paper-3;
  border: 1px solid $line;
}
.field__input {
  flex: 1;
  height: r(24);
  font-size: r(13);
  letter-spacing: r(0.6);
  color: $ink;
}
.field__scan {
  display: flex;
  align-items: center;
  flex: none;
  padding: r(6) r(10);
  border-radius: r(8);
  background: $paper-2;
  border: 1px solid $line;
}
.field__scan-text {
  margin-left: r(4);
  font-size: r(11);
  color: $ink-2;
}

.err {
  display: block;
  margin-top: r(8);
  font-size: r(11);
  line-height: 1.5;
  color: $clay;
}

.submit {
  margin-top: r(12);
  padding: r(11) 0;
  border-radius: $radius-pill;
  background: $clay;
  text-align: center;
}
.submit.off {
  opacity: 0.6;
}
.submit__text {
  font-size: r(13);
  font-weight: 600;
  color: $ink-inverse;
}

.notes {
  margin-top: r(11);
}
.notes__item {
  display: block;
  font-size: r(10.5);
  line-height: 1.8;
  color: $ink-3;
}

.divider {
  display: flex;
  align-items: center;
  margin: r(20) $gap-page r(12);
}
.divider__line {
  flex: 1;
  height: 1px;
  background: $line;
}
.divider__text {
  margin: 0 r(9);
  font-size: r(10.5);
  color: $ink-3;
}

.demo {
  margin: 0 $gap-page;
  padding: r(14);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px solid $line;
}
.demo__title {
  font-family: $serif;
  font-size: r(14);
  font-weight: 700;
  color: $ink;
}
.demo__sub {
  display: block;
  margin-top: r(4);
  font-size: r(10.5);
  line-height: 1.6;
  color: $ink-3;
}

.cities {
  display: flex;
  flex-wrap: wrap;
  margin-top: r(10);
}
.chip {
  margin: 0 r(7) r(7) 0;
  padding: r(5) r(12);
  border-radius: $radius-pill;
  background: $paper;
  border: 1px solid $line;
  font-size: r(11);
  color: $ink-2;
}
.chip.on {
  background: $clay-soft;
  border-color: $clay;
  color: $clay;
  font-weight: 600;
}

.demo__empty {
  padding: r(14) 0 r(6);
}
.demo__empty-text {
  font-size: r(11);
  color: $ink-3;
}

.row {
  display: flex;
  align-items: center;
  margin-top: r(9);
  padding: r(9);
  border-radius: r(12);
  background: $paper;
  border: 1px solid $line-2;
}
.row__face {
  width: r(38);
  height: r(38);
  border-radius: r(9);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.row__photo {
  width: 100%;
  height: 100%;
  border-radius: r(8);
}
.row__illo {
  width: r(24);
  height: r(24);
}
.row__body {
  flex: 1;
  min-width: 0;
  margin: 0 r(8) 0 r(9);
}
.row__name {
  font-family: $serif;
  font-size: r(13.5);
  font-weight: 700;
  color: $ink;
}
.row__meta {
  display: block;
  margin-top: r(2);
  font-size: r(10);
  color: $ink-3;
}
.row__btn {
  flex: none;
  padding: r(5) r(12);
  border-radius: $radius-pill;
  border: 1px solid $clay;
}
.row__btn-text {
  font-size: r(11);
  font-weight: 600;
  color: $clay;
}
</style>
