<script setup lang="ts">
/**
 * 我的城市足迹。
 *
 * 只列已点亮的城市，点某座城进对应的城市导览页。
 * 从「我的」页的单行入口进入，是二级页。
 */
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SEmpty from '../../components/common/s-empty.vue'
import SIcon from '../../components/common/s-icon.vue'
import { atlas } from '../../services/atlas'
import { useCityStore } from '../../stores/city'

const store = useCityStore()

/** 已点亮的城 */
const litCities = computed(() => store.list.filter((c) => c.enabled))
/** 足迹印章色轮换：朱砂、赭石、青绿 */
const SEAL_TONES = ['clay', 'ochre', 'celadon'] as const

onShow(async () => {
  await store.init()
})

function goCity(id: number) {
  store.selectManually(id)
  uni.reLaunch({ url: '/pages/city/index' })
}
</script>

<template>
  <view class="page">
    <PageHeader title="我的城市足迹" :sub="`已点亮 ${litCities.length} / ${atlas.length} 城`" />

    <SEmpty
      v-if="!litCities.length"
      text="还没有点亮的城市"
      hint="浏览过的城市会出现在这里"
    />

    <view v-else class="rows">
      <view
        class="row"
        v-for="(c, i) in litCities"
        :key="c.id"
        @tap="goCity(c.id)"
      >
        <view class="row__seal" :class="'row__seal--' + SEAL_TONES[i % SEAL_TONES.length]">{{
          c.name.slice(0, 1)
        }}</view>
        <text class="row__label">{{ c.name }}</text>
        <text class="row__hint">{{ c.subtitle }}</text>
        <SIcon name="chevron-right" :size="14" />
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.rows {
  margin: r(12) $gap-page 0;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
  box-shadow: $shadow-card;
}
.row {
  display: flex;
  align-items: center;
  padding: r(13) r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.row__seal {
  width: r(30);
  height: r(30);
  border-radius: r(6);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  font-family: $serif;
  font-size: r(14);
  font-weight: 700;
  color: $paper-2;
  transform: rotate(-3deg);
}
.row__seal--clay {
  background: $clay;
}
.row__seal--ochre {
  background: $ochre;
}
.row__seal--celadon {
  background: $celadon;
}
.row__label {
  flex: 1;
  margin-left: r(10);
  font-size: r(13);
  color: $ink;
}
.row__hint {
  margin-right: r(4);
  font-size: r(11);
  color: $ink-3;
}
</style>
