<script setup lang="ts">
import { atlas } from '../../services/atlas'
function open(index: number) {
  uni.navigateTo({ url: '/pages-sub/city/atlas?index=' + index })
}
</script>
<template>
  <view class="folio">
    <view class="heading" @tap="open(0)"
      ><text class="title">河南十八城</text><text class="link">翻开图鉴　→</text></view
    >
    <scroll-view scroll-x :show-scrollbar="false" class="strip">
      <view class="row">
        <view class="print" v-for="(city, i) in atlas.slice(0, 5)" :key="city.name" @tap="open(i)">
          <view class="window" :style="{ backgroundColor: city.color }">
            <image class="art" :src="'/static/scent/' + city.art + '.jpg'" mode="aspectFill" />
          </view>
          <text class="name">{{ city.name }}</text><text class="motif">{{ city.symbol }}</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>
<style lang="scss" scoped>
.heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: r(19) $gap-page r(13);
}
.title {
  font-family: $serif;
  letter-spacing: r(1);
  font-size: r(21);
  font-weight: 700;
}
.link {
  color: $clay;
  font-size: r(12);
  font-weight: 600;
}
.strip {
  white-space: nowrap;
}
.row {
  display: inline-flex;
  padding: 0 r(13);
}
.print {
  margin: 0 r(5.5);
  width: r(80);
  text-align: center;
}
.window {
  position: relative;
  overflow: hidden;
  border-radius: r(48) r(48) r(6) r(6);
  height: r(88);
}
.art {
  width: 100%;
  height: 100%;
  mix-blend-mode: multiply;
  display: block;
}
.name {
  font-family: $serif;
  font-weight: bold;
  font-size: r(16);
  display: block;
  margin-top: r(5);
  letter-spacing: r(1);
}
.motif {
  color: $ink-2;
  font-size: r(11);
  display: block;
}
</style>
