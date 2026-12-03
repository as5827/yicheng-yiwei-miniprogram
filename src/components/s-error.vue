<script setup lang="ts">
/**
 * 错误态。文案分两种情况：
 *   - 接口报错：显示后端给的 message（比如"内容不存在或已下线"）
 *   - 网络断了：显示"连不上服务端"
 * 两种都提供重试按钮，retry 由页面决定做什么。
 */
withDefaults(defineProps<{ message?: string; retry?: string }>(), {
  message: '加载失败',
  retry: '重试'
})

const emit = defineEmits<{ (e: 'retry'): void }>()
</script>

<template>
  <view class="err">
    <view class="err__mark">
      <text class="err__mark-text">!</text>
    </view>
    <text class="err__msg">{{ message }}</text>
    <view class="err__btn" @tap="emit('retry')">
      <text class="err__btn-text">{{ retry }}</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.err {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: r(36) r(24);
}
.err__mark {
  width: r(38);
  height: r(38);
  border-radius: 50%;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
}
.err__mark-text {
  font-family: $serif;
  font-size: r(18);
  color: $clay;
}
.err__msg {
  margin-top: r(12);
  font-size: r(13);
  color: $ink-2;
  text-align: center;
  line-height: 1.6;
}
.err__btn {
  margin-top: r(16);
  padding: r(7) r(18);
  border-radius: r(999);
  background: $clay;
}
.err__btn-text {
  font-size: r(12);
  color: #fff;
  font-weight: 600;
}
</style>
