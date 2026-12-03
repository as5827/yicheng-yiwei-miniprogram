<script setup lang="ts">
/**
 * 应用壳。只做全局初始化，界面都在 pages 里。
 *
 * 小程序没有浏览器的 100vh/环境变量那套，头部要自己让出状态栏高度，
 * 这里在 onLaunch 时把状态栏高度写进 utils/system.ts，页面按需取用。
 */
import { onLaunch } from '@dcloudio/uni-app'
import { initSystemInfo } from './utils/system'

onLaunch(() => {
  initSystemInfo()
})
</script>

<style lang="scss">
/* 全局样式：写在 App.vue 里会编译成 app.wxss，对全部页面生效 */
page {
  background: $paper;
  color: $ink;
  font-family: $sans;
  font-size: r(14);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

view,
text,
image,
scroll-view,
input,
textarea {
  box-sizing: border-box;
}

/* 页面通用内边距 */
.page {
  min-height: 100vh;
  padding-bottom: r(18);
}

/* 章节标题：左侧一道赭红短竖线 */
.sec {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 0 r(18);
  margin: r(28) 0 r(12);
}
.sec__title {
  position: relative;
  padding-left: r(12);
  font-family: $serif;
  font-size: r(16.5);
  font-weight: 700;
  letter-spacing: r(0.3);
}
.sec__title::before {
  content: '';
  position: absolute;
  left: 0;
  top: r(5);
  width: r(3);
  height: r(14);
  border-radius: r(2);
  background: $clay;
}
.sec__hint {
  font-size: r(11);
  color: $ink-3;
}

/* 弱化信息行 */
.meta {
  font-size: r(11);
  color: $ink-3;
}

/* 卡片 */
.card {
  @include card;
}
</style>
