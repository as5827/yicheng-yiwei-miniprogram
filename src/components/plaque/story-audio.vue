<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { onHide } from '@dcloudio/uni-app'
import { toast } from '../../utils/toast'
const props = defineProps<{ src: string }>()
const playing = ref(false)
let player: UniApp.InnerAudioContext | undefined
function toggle() {
  if (!player) {
    player = uni.createInnerAudioContext()
    player.src = props.src
    player.onPlay(() => {
      playing.value = true
    })
    player.onPause(() => {
      playing.value = false
    })
    player.onEnded(() => {
      playing.value = false
    })
    player.onError(() => {
      playing.value = false
      toast('讲解暂时无法播放')
    })
  }
  if (playing.value) player.pause()
  else player.play()
}
onHide(() => player?.pause())
onUnmounted(() => player?.destroy())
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
