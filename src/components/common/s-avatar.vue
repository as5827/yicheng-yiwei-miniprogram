<script setup lang="ts">
/**
 * 文字印章头像。
 *
 * 未指定 tone 时按字符哈希取色板颜色，保证同一字符在各处颜色一致。
 */
import { computed } from 'vue'

type Tone = 'clay' | 'ochre' | 'plum' | 'celadon' | 'ink'

const props = withDefaults(
  defineProps<{
    char: string
    tone?: Tone
    size?: number
    shape?: 'square' | 'circle'
  }>(),
  { size: 40, shape: 'square' }
)

const TONES: Tone[] = ['clay', 'ochre', 'plum', 'celadon', 'ink']

const resolvedTone = computed<Tone>(() => {
  if (props.tone) return props.tone
  let sum = 0
  for (let i = 0; i < props.char.length; i++) sum += props.char.charCodeAt(i)
  return TONES[sum % TONES.length]
})

function toRpx(value: number) {
  return `${Math.round(value * 1.923 * 100) / 100}rpx`
}

const boxStyle = computed(() => ({
  width: toRpx(props.size),
  height: toRpx(props.size),
  fontSize: toRpx(props.size * 0.42)
}))
</script>

<template>
  <view class="s-avatar" :class="['s-avatar--' + resolvedTone, 's-avatar--' + shape]" :style="boxStyle">
    <text class="s-avatar__text">{{ char }}</text>
  </view>
</template>

<style lang="scss" scoped>
.s-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  overflow: hidden;
}
.s-avatar--square {
  border-radius: r(7);
}
.s-avatar--circle {
  border-radius: 50%;
}
.s-avatar--clay {
  background: $clay;
}
.s-avatar--ochre {
  background: $ochre;
}
.s-avatar--plum {
  background: $plum;
}
.s-avatar--celadon {
  background: $celadon;
}
.s-avatar--ink {
  background: $ink;
}
.s-avatar__text {
  font-family: $serif;
  font-weight: 700;
  line-height: 1;
  color: $white;
}
</style>
