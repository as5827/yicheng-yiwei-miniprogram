<script setup lang="ts">
/**
 * 底部弹层。
 *
 * 用法：<SSheet v-model:show="open" title="我的收藏" sub="收藏的内容"> 内容 </SSheet>
 * 小程序没有 teleport，这里是普通 fixed 定位，放在页面根节点下即可。
 * 点遮罩关闭；滑动手势没做（真要做用 movable-area，Demo 阶段不需要）。
 */
const props = withDefaults(defineProps<{ show: boolean; title?: string; sub?: string }>(), {
  title: '',
  sub: ''
})

const emit = defineEmits<{ (e: 'update:show', v: boolean): void }>()

function close() {
  emit('update:show', false)
}

/** 阻止点击内容区时冒泡到遮罩 */
function noop() {}
</script>

<template>
  <view v-if="props.show" class="mask" @tap="close">
    <view class="sheet" @tap.stop="noop">
      <view class="sheet__bar" />
      <view class="sheet__head">
        <text class="sheet__title">{{ title }}</text>
        <text v-if="sub" class="sheet__sub">{{ sub }}</text>
      </view>
      <scroll-view class="sheet__body" scroll-y>
        <slot />
      </scroll-view>
      <view class="sheet__foot" @tap="close">
        <text class="sheet__close">关闭</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 90;
  background: rgba(36, 31, 26, 0.42);
  display: flex;
  align-items: flex-end;
}
.sheet {
  width: 100%;
  max-height: 76vh;
  background: $paper-2;
  border-radius: r(20) r(20) 0 0;
  padding: 0 r(18);
  padding-bottom: env(safe-area-inset-bottom);
}
.sheet__bar {
  width: r(36);
  height: r(4);
  border-radius: r(4);
  background: $line;
  margin: r(9) auto r(4);
}
.sheet__head {
  padding: r(8) 0 r(12);
  border-bottom: 1px solid $line-2;
}
.sheet__title {
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  color: $ink;
}
.sheet__sub {
  margin-left: r(8);
  font-size: r(11);
  color: $ink-3;
}
.sheet__body {
  max-height: 52vh;
}
.sheet__foot {
  padding: r(13) 0 r(16);
  border-top: 1px solid $line-2;
  display: flex;
  justify-content: center;
}
.sheet__close {
  font-size: r(13);
  color: $ink-2;
}
</style>
