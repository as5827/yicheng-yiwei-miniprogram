<script setup lang="ts">
/**
 * 空态。列表筛完没结果、收藏为空都用它。
 * 有 action 时显示一个描边按钮，点击 emit('action')。
 */
withDefaults(defineProps<{ text?: string; hint?: string; action?: string }>(), {
  text: '这里还没有内容',
  hint: '',
  action: ''
})

const emit = defineEmits<{ (e: 'action'): void }>()
</script>

<template>
  <view class="empty">
    <image class="empty__icon" src="/static/icons/book-open--ink.png" mode="aspectFit" />
    <text class="empty__text">{{ text }}</text>
    <text v-if="hint" class="empty__hint">{{ hint }}</text>
    <view v-if="action" class="empty__btn" @tap="emit('action')">
      <text class="empty__btn-text">{{ action }}</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: r(40) r(20);
}
.empty__icon {
  width: r(44);
  height: r(44);
  opacity: 0.35;
}
.empty__text {
  margin-top: r(10);
  font-size: r(13);
  color: $ink-2;
}
.empty__hint {
  margin-top: r(6);
  font-size: r(11);
  color: $ink-3;
  text-align: center;
  line-height: 1.6;
}
.empty__btn {
  margin-top: r(14);
  padding: r(7) r(16);
  border-radius: r(999);
  border: 1px solid $clay;
}
.empty__btn-text {
  font-size: r(12);
  color: $clay;
  font-weight: 600;
}
</style>
