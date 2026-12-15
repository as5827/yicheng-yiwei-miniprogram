<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SError from '../../components/common/s-error.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SSkeleton from '../../components/common/s-skeleton.vue'
import { listCatalog } from '../../services/plaque'
import { craft } from '../../services/atlas'
import type { IncensePlaque } from '../../services/types'
import { errorText } from '../../utils/error'
const items = ref<IncensePlaque[]>([])
const city = ref(0)
const workshop = ref(false)
const step = ref(0)
const error = ref('')
const loading = ref(true)
const cities = computed(() =>
  Array.from(new Map(items.value.map((p) => [p.cityId, p.cityName])), ([id, name]) => ({
    id,
    name
  }))
)
const selected = computed(() => items.value.filter((p) => !city.value || p.cityId === city.value))
async function load() {
  loading.value = true
  error.value = ''
  try {
    items.value = await listCatalog()
    if (!cities.value.some((c) => c.id === city.value)) city.value = 0
  } catch (e) {
    error.value = errorText(e)
  } finally {
    loading.value = false
  }
}
onLoad((q) => {
  city.value = Number(q?.city) || 0
  workshop.value = q?.craft === '1'
  void load()
})
function open(p: IncensePlaque) {
  uni.navigateTo({ url: '/pages-sub/plaque/detail?uid=' + encodeURIComponent(p.uid) })
}
function bind() {
  uni.navigateTo({ url: '/pages-sub/plaque/bind' })
}
</script>
<template>
  <view class="page">
    <PageHeader title="河南香牌" sub="一城一香，一牌一故事" />
    <view class="modes">
      <text :class="{ chosen: !workshop }" @tap="workshop = false">选香与搭配</text>
      <text :class="{ chosen: workshop }" @tap="workshop = true">制香手记</text>
    </view>
    <view v-if="workshop" class="workshop">
      <view class="poster">
        <image class="sketch" src="/static/scent/butterfly.jpg" mode="aspectFill" />
        <text class="poster__title">从香粉到蝶翼</text>
        <text class="poster__sub">耿氏制香 · 四步看成形</text>
      </view>
      <view class="steps">
        <view
          v-for="(item, i) in craft"
          :key="item[0]"
          class="step"
          @tap="step = i"
          :class="{ active: i === step }"
          ><text>0{{ i + 1 }}</text
          ><text>{{ item[0] }}</text></view
        >
      </view>
      <text class="explain">{{ craft[step][1] }}</text>
      <text class="next" @tap="step === 3 ? (workshop = false) : step++"
        >{{ step === 3 ? '去挑一枚香牌' : '下一步 · ' + craft[step + 1][0] }}　→</text
      >
    </view>
    <block v-else>
      <view v-if="loading" class="grid"><SSkeleton variant="card" /></view>
      <SError v-else-if="error" :message="error" @retry="load" />
      <SEmpty v-else-if="!items.length" text="香牌正在整理中" action="重新加载" @action="load" />
      <block v-else>
        <view class="filters">
          <text @tap="city = 0" class="filter" :class="{ active: !city }">全部</text>
          <text
            v-for="c in cities"
            :key="c.id"
            class="filter"
            :class="{ active: city === c.id }"
            @tap="city = c.id"
            >{{ c.name }}</text
          >
        </view>
        <view class="grid">
          <view
            v-for="p in selected"
            :key="p.uid"
            class="product"
            :class="{ wide: p.cover }"
            @tap="open(p)"
          >
            <view class="panel" :class="'tone-' + p.tone">
              <image
                class="graphic"
                :class="{ photo: p.cover }"
                :src="p.cover || '/static/illos/' + p.illo + '.png'"
                :mode="p.cover ? 'aspectFill' : 'aspectFit'"
              />
              <text class="origin">{{ p.cityName }}</text>
            </view>
            <view class="caption"
              ><text class="name">{{ p.name }}</text
              ><text class="scent">{{ p.scent }}　›</text></view
            >
          </view>
        </view>
      </block>
      <view class="bound" @tap="bind">已有香牌？去绑定　→</view>
    </block>
  </view>
</template>
<style lang="scss" scoped>
.modes,
.filters,
.steps,
.caption {
  display: flex;
  align-items: center;
}
.modes {
  justify-content: space-around;
  border-bottom: 1px solid $line;
  font-size: r(16);
  color: $ink-2;
}
.modes text {
  padding: r(9) 0;
}
.chosen {
  font-weight: bold;
  color: $clay;
  border-bottom: r(3) solid $clay;
}
.filters {
  margin: r(14) $gap-page;
  flex-wrap: wrap;
  gap: r(8);
}
.filter {
  padding: r(6) r(16);
  background: #f4e7d7;
  border-radius: r(20);
  font-size: r(13);
}
.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: r(13);
  margin: 0 $gap-page;
}
.product {
  border-radius: r(10);
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line-2;
}
.wide {
  grid-column: 1 / -1;
}
.panel {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: r(110);
}
.wide .panel {
  height: r(184);
}
.graphic {
  width: r(95);
  height: r(95);
}
.photo {
  width: 102%;
  height: 100%;
}
.origin {
  position: absolute;
  left: r(9);
  top: r(9);
  padding: r(2) r(7);
  font-size: r(11);
  background: #fff9ef;
  color: $clay;
  border-radius: r(4);
}
.caption {
  justify-content: space-between;
  padding: r(8) r(10);
}
.name {
  font-size: r(17);
  font-family: $serif;
  font-weight: bold;
}
.scent {
  font-size: r(12);
  color: $clay;
}
.bound,
.next {
  display: block;
  margin: r(20) $gap-page;
  padding: r(12);
  text-align: center;
  background: $clay;
  color: white;
  border-radius: r(7);
}
.workshop {
  padding: $gap-page;
}
.poster {
  position: relative;
  background: #f5c3af;
  padding: r(120) r(16) r(19);
  overflow: hidden;
  border-radius: r(12);
}
.sketch {
  position: absolute;
  width: r(240);
  height: r(240);
  top: r(-28);
  right: r(-22);
  mix-blend-mode: multiply;
}
.poster__title,
.poster__sub {
  position: relative;
  display: block;
  color: #65142a;
}
.poster__title {
  font-family: $brush;
  font-weight: bold;
  font-size: r(29);
}
.steps {
  justify-content: space-between;
  margin: r(20) 0;
}
.step {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 23%;
  padding: r(9);
  border-radius: r(9);
  color: $ink-2;
  background: #f3e6d6;
}
.active {
  background: $clay;
  color: white;
}
.explain {
  display: block;
  font-size: r(16);
  line-height: 2;
  min-height: r(95);
}
.next {
  margin: r(12) 0;
}
</style>
