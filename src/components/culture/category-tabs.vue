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
  background: $paper-2;
  border: 1px solid $line;
}
.cat.on {
  background: $clay;
  border-color: $clay;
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
