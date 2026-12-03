<script setup lang="ts">
/**
 * 图标。
 *
 * 小程序不支持内联 SVG，所以图标是 PNG（由 tools/make-assets.mjs 从线稿导出）。
 * 只有 tab 用的四个图标有选中色（clay），其余都是墨色。
 * 新增图标：在 tools/make-assets.mjs 里加一条 path，重跑导出脚本。
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: string
    /** 设计稿尺寸（px），内部换算成 rpx */
    size?: number
    /** 选中态，只有 home / city / ask / me 有 */
    active?: boolean
  }>(),
  { size: 22, active: false }
)

const src = computed(() => `/static/icons/${props.name}--${props.active ? 'clay' : 'ink'}.png`)
const box = computed(() => `${Math.round(props.size * 1.923)}rpx`)
</script>

<template>
  <image class="s-icon" :src="src" :style="{ width: box, height: box }" mode="aspectFit" />
</template>

<style lang="scss" scoped>
.s-icon {
  display: block;
  flex: none;
}
</style>
