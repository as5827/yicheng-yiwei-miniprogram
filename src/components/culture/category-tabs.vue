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
  border-bottom: 1px solid $line;
}
.cats__row {
  display: inline-flex;
  padding: 0 $gap-page r(5);
}
.cat {
  flex: none;
  white-space: nowrap;
  position: relative;
  margin-right: r(21);
  padding: r(7) 0 r(8);
  background: transparent;
}
.cat.on {
  background: transparent;
}
.cat.on::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: r(-6);
  height: r(3);
  background: $clay;
}
.cat__text {
  font-family: $serif;
  font-size: r(12.5);
  color: $ink-2;
}
.cat.on .cat__text {
  color: $clay;
  font-weight: 700;
}
</style>
