<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import { atlas } from '../../services/atlas'
import { useCityStore } from '../../stores/city'
const store = useCityStore()
const current = ref(0)
const entry = computed(() => atlas[current.value])
const guide = computed(() => store.list.find((c) => c.enabled && c.name === entry.value.name))
onLoad((q) => {
  const i = Number(q?.index)
  if (Number.isInteger(i) && atlas[i]) current.value = i
  void store.init()
})
function visit() {
  if (!guide.value) return
  store.selectManually(guide.value.id)
  uni.reLaunch({ url: '/pages/city/index' })
}
function catalog() {
  uni.navigateTo({ url: '/pages-sub/plaque/catalog?city=' + guide.value?.id })
}
</script>
<template>
  <view class="page">
    <PageHeader title="河南十八城" sub="城市纹样与香方灵感" />
    <view class="plate" :style="{ backgroundColor: entry.color }">
      <view class="side">
        <text class="num">第 {{ current + 1 }} 卷　/　18</text>
        <text class="place">{{ entry.name }}</text>
        <text class="sign">{{ entry.symbol }}</text>
      </view>
      <image
        v-if="entry.art"
        class="art"
        :src="'/static/scent/' + entry.art + '.jpg'"
        mode="aspectFill"
      />
      <text v-else class="mark">{{ entry.symbol.slice(0, 1) }}</text>
    </view>
    <view v-if="entry.formula" class="formula">
      <view><text class="caption">香材</text>{{ entry.formula.material }}</view>
      <view><text class="caption">香韵</text>{{ entry.formula.note }}</view>
      <view
        ><text class="caption">色泽</text
        ><view class="swatch" :style="{ backgroundColor: entry.color }" />{{
          entry.formula.hue
        }}</view
      >
    </view>
    <text class="story">{{ entry.story }}</text>
    <view class="actions" v-if="guide">
      <text class="visit" @tap="visit">逛{{ entry.name }}</text
      ><text class="pick" @tap="catalog">看本城香牌　→</text>
    </view>
    <text class="pending" v-else>本城导览与香牌尚未开放。</text>
    <view class="grid">
      <text
        v-for="(c, i) in atlas"
        :key="c.name"
        @tap="current = i"
        class="cell"
        :class="{ active: current === i }"
        >{{ c.name }}</text
      >
    </view>
  </view>
</template>
<style lang="scss" scoped>
.plate,
.actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: r(10) $gap-page 0;
}
.plate {
  border-radius: r(10);
  height: r(215);
  overflow: hidden;
  position: relative;
}
.side {
  margin-left: r(17);
  z-index: 1;
  color: #1f303f;
}
.num,
.sign {
  display: block;
  font-size: r(12);
  letter-spacing: r(1);
}
.place {
  display: block;
  font-family: $brush;
  font-size: r(34);
  font-weight: bold;
  margin: r(12) 0 r(5);
}
.art,
.mark {
  position: absolute;
  right: r(-7);
  width: r(219);
  height: r(218);
  mix-blend-mode: multiply;
}
.mark {
  text-align: center;
  font-family: $brush;
  font-size: r(172);
  line-height: 1.2;
  color: rgba(26, 59, 88, 0.4);
}
.formula {
  display: flex;
  justify-content: space-between;
  margin: r(16) $gap-page 0;
  padding: 0 r(10) r(14);
  border-bottom: 1px solid $line;
  font-family: $serif;
  font-size: r(15);
  font-weight: bold;
}
.caption {
  display: block;
  color: $ink-2;
  font: normal r(11) $sans;
  margin-bottom: r(4);
}
.swatch {
  display: inline-block;
  width: r(12);
  height: r(12);
  margin-right: r(5);
  border: 1px solid rgba(48, 32, 24, 0.1);
  border-radius: 50%;
}
.story {
  display: block;
  margin: r(17) $gap-page;
  font-size: r(15);
  line-height: 1.9;
}
.visit,
.pick {
  width: 48%;
  border: 1px solid $clay;
  border-radius: r(7);
  padding: r(10) 0;
  text-align: center;
  color: $clay;
}
.pick,
.active.cell {
  background: $clay;
  color: white;
}
.pending {
  display: block;
  margin: 0 $gap-page;
  color: $ink-2;
  font-size: r(12);
}
.grid {
  display: flex;
  flex-wrap: wrap;
  margin: r(22) $gap-page;
  border-top: 1px solid $line;
  padding-top: r(14);
}
.cell {
  width: 23%;
  margin: 1%;
  text-align: center;
  font-size: r(14);
  padding: r(10) 0;
  background: #f5ebdb;
  border-radius: r(7);
  color: $ink;
}
</style>
