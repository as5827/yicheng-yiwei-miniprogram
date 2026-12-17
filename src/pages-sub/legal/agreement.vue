<script setup lang="ts">
/**
 * 用户协议。
 */
import PageHeader from '../../components/common/page-header.vue'

const sections = [
  {
    title: '一、服务说明',
    paras: [
      '一城一味是面向河南地域文化与非遗香牌的演示型小程序，当前版本 v0.5.0，全部内容与数据均为演示用途。'
    ]
  },
  {
    title: '二、身份与编号',
    paras: [
      '绑定香牌后系统会分配一个香友编号。编号用于标识你与香牌的对应关系，是权益凭证，也是溯源线索。'
    ]
  },
  {
    title: '三、内容使用',
    paras: [
      '小程序内的城市介绍、纹样解读、香方说明由团队整理，仅供学习与交流。未经许可，不得用于商业用途或批量转载。'
    ]
  },
  {
    title: '四、用户行为',
    paras: [
      '你在香友功能中发布的内容须遵守法律法规，不得包含违法、侵权、骚扰或虚假信息。违规内容将被删除。'
    ]
  },
  {
    title: '五、信息准确性',
    paras: [
      '景点开放时间、交通与票价会变动，出发前请以官方渠道为准。小程序不承担因信息滞后造成的损失。'
    ]
  },
  {
    title: '六、服务变更',
    paras: ['演示版本的功能、内容与数据可能随时调整或清空，不另行通知。']
  },
  {
    title: '七、联系我们',
    paras: ['有任何问题，可通过设置页的意见反馈联系我们。']
  }
]
</script>

<template>
  <view class="page">
    <PageHeader title="用户协议" />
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
