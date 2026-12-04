<script setup lang="ts">
/**
 * 应用壳。全局初始化都在这里，界面在 pages 里。
 *
 * 三件事：读设备信息（自绘导航栏要状态栏高度）、恢复登录态、恢复城市上下文。
 * 都不阻塞首屏：定位放在首页 onShow 里做，失败也不影响看内容。
 */
import { onLaunch, onShow } from '@dcloudio/uni-app'
import { useAppStore } from './stores/app'
import { useCityStore } from './stores/city'

const appStore = useAppStore()
const cityStore = useCityStore()

onLaunch(() => {
  appStore.init()
})

onShow(() => {
  cityStore.restore()
})
</script>

<style lang="scss">
@import './styles/global.scss';
</style>
