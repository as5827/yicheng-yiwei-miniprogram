<script setup lang="ts">
/**
 * 分类横条。
 *
 * 「全部」由组件自己补，页面只用传接口返回的分类，省得每页都拼一次。
 */
import type { Category } from '../../services/types'

defineProps<{ list: Category[]; modelValue: string }>()

const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()
</script>

<template>
  <scroll-view class="cats" scroll-x :show-scrollbar="false">
    <view class="cats__row">
      <view
        class="cat"
        :class="{ on: modelValue === 'all' }"
        @tap="emit('update:modelValue', 'all')"
      >
        <text class="cat__text">全部</text>
      </view>
      <view
        v-for="c in list"
        :key="c.id"
        class="cat"
        :class="{ on: modelValue === c.id }"
        @tap="emit('update:modelValue', c.id)"
      >
        <text class="cat__text">{{ c.name }}</text>
      </view>
    </view>
  </scroll-view>
</template>

<style lang="scss" scoped>
.cats {
  white-space: nowrap;
  margin-top: r(14);
}
.cats__row {
  display: inline-flex;
  padding: 0 $gap-page;
}
.cat {
  flex: none;
  white-space: nowrap;
  margin-right: r(8);
  padding: r(6) r(14);
  border-radius: $radius-pill;
  background: linear-gradient(180deg, #fffaf0, #f6e8ce);
  border: 1px solid #e5cea5;
  box-shadow: 0 r(2) r(6) rgba(104, 62, 33, .06);
}
.cat.on {
  background: linear-gradient(110deg, #b93024, #dd6c32);
  border-color: #b93024;
  box-shadow: 0 r(4) r(10) rgba(176, 50, 34, .22);
}
.cat__text {
  font-size: r(12);
  color: $ink-2;
}
.cat.on .cat__text {
  color: $ink-inverse;
  font-weight: 600;
}
</style>
