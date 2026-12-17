<script setup lang="ts">
/**
 * 隐私政策。
 */
import PageHeader from '../../components/common/page-header.vue'

const sections = [
  {
    title: '一、我们收集什么',
    paras: [
      '位置信息：仅在你主动点击定位时读取，用于推荐所在城市的内容。',
      '相册图片：仅在你主动更换头像时读取你选择的那一张。',
      '昵称与印字：你自行填写，用于展示个人标识。',
      '使用记录：收藏、浏览、问答历史，用于在本机还原你的使用状态。'
    ]
  },
  {
    title: '二、我们为什么收集',
    paras: [
      '位置用于确定默认城市，相册图片用于头像，昵称用于展示，使用记录用于让你下次打开时看到自己的收藏与历史。'
    ]
  },
  {
    title: '三、这些数据存在哪里',
    paras: ['当前为演示版本，全部数据仅保存在你本机的存储中，不上传至任何服务器。']
  },
  {
    title: '四、我们不收集什么',
    paras: ['不读取通讯录，不采集身份证件、支付信息、人脸等生物特征，不做后台定位。']
  },
  {
    title: '五、第三方服务',
    paras: [
      '当前版本未接入第三方数据服务。若未来接入 AI 服务，会在本页明确说明传输范围并再次征得同意。'
    ]
  },
  {
    title: '六、权限说明',
    paras: [
      '位置权限可随时在系统设置中关闭，关闭后不影响手动选城。',
      '相册权限仅在更换头像时使用，可随时关闭。'
    ]
  },
  {
    title: '七、你的权利',
    paras: [
      '你可以随时在设置页清除本地记录，删除收藏、浏览与问答历史；卸载小程序即清除本机全部数据。'
    ]
  },
  {
    title: '八、未成年人',
    paras: ['未满 14 周岁的用户应在监护人指导下使用。']
  },
  {
    title: '九、政策更新',
    paras: ['本政策如有变更，会在小程序内公示。']
  },
  {
    title: '十、联系我们',
    paras: ['隐私相关问题可通过设置页的意见反馈与我们联系。']
  }
]
</script>

<template>
  <view class="page">
    <PageHeader title="隐私政策" />
    <view class="body">
      <text class="effective">生效日期：2026 年 12 月</text>
      <view v-for="s in sections" :key="s.title" class="section">
        <text class="section__title">{{ s.title }}</text>
        <text
          v-for="(p, idx) in s.paras"
          :key="idx"
          class="section__para"
          :class="{ 'section__para--gap': idx > 0 }"
        >{{ p }}</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(40)} + env(safe-area-inset-bottom));
}
.body {
  padding: r(16) $gap-page 0;
}
.effective {
  display: block;
  font-size: $fs-body-lg;
  line-height: 1.95;
  color: $ink-2;
}
.section + .section {
  margin-top: r(14);
}
.section__title {
  display: block;
  margin-top: r(14);
  font-family: $serif;
  font-size: r(15);
  color: $ink;
}
.section__para {
  display: block;
  margin-top: r(4);
  font-size: $fs-body-lg;
  line-height: 1.95;
  color: $ink-2;
}
.section__para--gap {
  margin-top: r(14);
}
</style>
