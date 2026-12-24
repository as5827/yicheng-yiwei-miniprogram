<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { onHide } from '@dcloudio/uni-app'
import { toast } from '../../utils/toast'
const props = defineProps<{ src: string; active?: boolean }>()
const emit = defineEmits<{ (e: 'state', playing: boolean): void }>()
const playing = ref(false)
let player: UniApp.InnerAudioContext | undefined

function setPlaying(v: boolean) {
  if (playing.value === v) return
  playing.value = v
  emit('state', v)
}

// 轮播里同屏存在多份播放器，切走的那张要停下来
watch(
  () => props.active,
  (v) => {
    if (v === false && playing.value) player?.pause()
  }
)

function toggle() {
  if (!player) {
    player = uni.createInnerAudioContext()
    player.src = props.src
    player.onPlay(() => {
      setPlaying(true)
    })
    player.onPause(() => {
      setPlaying(false)
    })
    player.onEnded(() => {
      setPlaying(false)
    })
    player.onStop(() => {
      setPlaying(false)
    })
    player.onError(() => {
      setPlaying(false)
      toast('讲解暂时无法播放')
    })
  }
  if (playing.value) player.pause()
  else player.play()
}
onHide(() => player?.pause())
onUnmounted(() => player?.destroy())

/** 父级切图时主动叫停 */
function pause() {
  if (playing.value) player?.pause()
}
defineExpose({ pause })
</script>
<template>
  <view class="listen" @tap.stop="toggle" role="button">
    <view class="disc"><view :class="playing ? 'pause' : 'play'" /></view>
    <text class="label">{{ playing ? '暂停' : '听故事' }}</text>
  </view>
</template>
<style lang="scss" scoped>
.listen {
  display: flex;
  align-items: center;
  flex-direction: column;
  color: #fff8e5;
}
.disc {
  width: r(46);
  height: r(46);
  border-radius: 50%;
  border: 1px solid #fff1cf;
  background: rgba(98, 12, 31, 0.58);
  display: flex;
  align-items: center;
  justify-content: center;
}
.play {
  width: 0;
  height: 0;
  border-style: solid;
  border-width: r(8) 0 r(8) r(13);
  border-color: transparent transparent transparent #fff7da;
  margin-left: r(3);
}
.pause {
  height: r(15);
  width: r(12);
  border-left: r(4) solid;
  border-right: r(4) solid;
}
.label {
  margin-top: r(4);
  font-size: r(12);
  font-weight: 600;
  letter-spacing: r(1);
}
</style>
