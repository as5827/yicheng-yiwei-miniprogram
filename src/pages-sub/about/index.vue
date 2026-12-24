<script setup lang="ts">
/**
 * 关于一城一味。
 *
 * 整页一张长纸：缘起、一牌一码、一城一香、现在能做什么、还在做的、谁在做，纯静态文案。
 */
import { atlas } from '../../services/atlas'

const reasons = [
  '这几年文创市场长得很快，但长得快的代价是粗糙。景区柜台上摆的多数还是冰箱贴、帆布袋、钥匙扣——把一座城的名字印在工业品上，就算文创了。审美疲劳是必然的。',
  '香不太一样。中国用香能追到新石器时代的祭祀，秦汉时香料与本土香草、中医体系合流，明清走进日常。香是有身体记忆的东西，比一张贴纸难复制得多。据《中国香产业发展报告》，2024 年国内香产品市场规模已过 700 亿元，天然香年复合增长率 12.3%。它不是小众爱好。',
  '河南有耿氏制香，八百年，国家级非遗。香牌是这门手艺最日常的产物：压模、阴干、修边，掌心大小，能随身带着。',
  '可它今天多半还是躺在柜台上。卖出去，就没有下文了。'
]

const features = [
  {
    title: '绑定香牌',
    desc: '输入编号或靠近识别，把牌绑到账号上。一个账号可以绑多枚。'
  },
  {
    title: '翻开十八城',
    desc: '每座城一张图鉴，纹样、典故、物产，慢慢看。'
  },
  {
    title: '问牌牌',
    desc: '这味香怎么存、这个纹样什么意思、这座城还有什么可看。AI 会答，回答带出处。'
  },
  {
    title: '找香友',
    desc: '按编号加好友、建群，聊香事。同好之间那点交流，不用再开一个 App。'
  }
]

const cityNames = atlas.map((c) => c.name).join('　')

function backHome() {
  uni.reLaunch({ url: '/pages/culture/index' })
}
</script>

<template>
  <view class="page">
    <view class="mast">
      <view class="mast__title-wrap">
        <text class="mast__title">关于一城一味</text>
        <view class="mast__seal">
          <text class="mast__seal-text">味</text>
        </view>
      </view>
      <text class="mast__sub">AI 赋能 · 河南地域文化非遗香牌</text>
    </view>

    <view class="divider" />

    <view class="section">
      <text
        v-for="(p, idx) in reasons"
        :key="idx"
        class="para"
        :class="{ 'para--gap': idx > 0 }"
      >{{ p }}</text>
    </view>

    <view class="divider" />

    <view class="section">
      <view class="subhead">
        <view class="subhead__line" />
        <text class="subhead__text">我们想接上后半段</text>
      </view>
      <text class="para para--gap">一枚香牌离开柜台之后，应该还能说话。所以每枚牌里埋了一枚超薄 NFC 芯片。手机靠近，不装 App，直接打开属于它的那一页：哪座城、什么香、什么纹样、经谁的手。编号是这枚牌的身份证，也是它在系统里的钥匙。</text>
    </view>

    <view class="divider" />

    <view class="section">
      <view class="subhead">
        <view class="subhead__line" />
        <text class="subhead__text">一城一香，怎么来的</text>
      </view>
      <text class="para para--gap">河南 18 个地级市，含济源示范区，一城一味。</text>
      <text class="cities-line">{{ cityNames }}</text>
      <text class="para para--gap">香方不是随便配的。洛阳用牡丹，开封用菊，南阳用艾草——每座城的气候、物产、脾性不同，入方的植物也不同。传统制香靠师傅的经验，我们的做法是把这些经验拆成可计算的参数：中药材属性、地域气候、留香与成型要求，交给 AI 反复试配，最后由传承人拍板。</text>
      <text class="para para--gap">一城一香，一城一色。这是字面上的意思，也是我们最费功夫的地方。</text>
    </view>

    <view class="divider" />

    <view class="section">
      <view class="subhead">
        <view class="subhead__line" />
        <text class="subhead__text">这一版，已经能用的</text>
      </view>
      <view class="features">
        <view v-for="f in features" :key="f.title" class="feature">
          <text class="feature__title">{{ f.title }}</text>
          <text class="feature__desc">{{ f.desc }}</text>
        </view>
      </view>
    </view>

    <view class="divider" />

    <view class="section">
      <view class="subhead">
        <view class="subhead__line" />
        <text class="subhead__text">还在做的</text>
      </view>
      <text class="para para--gap">AI 生成纹样、AR 看牌、配件定制（钥匙扣、车挂、徽章）、线下制香体验课——这些写在计划书里，还没全做完。这一版是 v0.5，先把『认得牌、认得城、认得人』这三件事跑通。我们宁可把已经能用的东西做扎实，也不把规划写成现状。</text>
    </view>

    <view class="divider" />

    <view class="section">
      <view class="subhead">
        <view class="subhead__line" />
        <text class="subhead__text">谁在做</text>
      </view>
      <text class="para para--gap">黄淮学院 · 音乐学院 · 大学生创新创业园。一支跨专业的队伍：非遗传承组跟着耿氏学手艺、守品质；产品研发组管香方复配；市场营销组做渠道与社群；地域文化调研组跑十八城挖符号；综合管理组管成本和风险。</text>
    </view>

    <view class="divider" />

    <view class="actions">
      <view class="back-btn" @tap="backHome">
        <text class="back-btn__text">返回香文化</text>
      </view>
    </view>

    <view class="footer">
      <text class="footer__line">国创赛「人工智能+」赛道 · 指导教师 张尚君、岳洋</text>
      <text class="footer__line">v0.5.0 演示版 · 内容仅限河南省</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  box-sizing: border-box;
  padding-bottom: r(40);
  background: $paper;
}

.mast {
  padding: r(26) $gap-page r(22);
  display: flex;
  flex-direction: column;
  align-items: center;
}
.mast__title-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.mast__title {
  font-family: $serif;
  font-size: r(26);
  line-height: 1.3;
  letter-spacing: r(2);
  color: $ink;
}
.mast__seal {
  position: absolute;
  left: calc(100% + #{r(14)});
  top: 50%;
  width: 44rpx;
  height: 44rpx;
  border-radius: r(3);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: translateY(-50%) rotate(-2deg);
}
.mast__seal-text {
  font-family: $serif;
  font-size: 26rpx;
  font-weight: 700;
  line-height: 1;
  color: $white;
}
.mast__sub {
  margin-top: r(10);
  font-size: $fs-body;
  color: $ink-2;
}

.divider {
  margin: 0 $gap-page;
  height: 1px;
  background: $line;
}

.section {
  padding: r(26) $gap-page r(22);
}

.para {
  display: block;
  font-size: $fs-body-lg;
  line-height: 1.95;
  color: $ink-2;
}
.para--gap {
  margin-top: r(14);
}

.subhead {
  display: flex;
  align-items: center;
}
.subhead__line {
  flex: none;
  width: r(16);
  height: 1px;
  margin-right: r(8);
  background: $clay;
}
.subhead__text {
  font-family: $serif;
  font-size: r(15);
  font-weight: 600;
  letter-spacing: r(2);
  color: $ink;
}

.cities-line {
  display: block;
  margin-top: r(14);
  font-family: $serif;
  font-size: r(13);
  line-height: 2.1;
  color: $ink-2;
}

.features {
  margin-top: r(18);
}
.feature + .feature {
  margin-top: r(16);
}
.feature__title {
  display: block;
  font-family: $serif;
  font-size: r(15);
  color: $ink;
}
.feature__desc {
  display: block;
  margin-top: r(4);
  font-size: $fs-body-lg;
  line-height: 1.95;
  color: $ink-2;
}

.actions {
  padding: r(26) $gap-page r(22);
  display: flex;
  justify-content: center;
}
.back-btn {
  width: r(160);
  height: r(40);
  border-radius: $radius-pill;
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
}
.back-btn__text {
  font-size: r(14);
  font-weight: 600;
  color: $white;
}

.footer {
  padding: 0 $gap-page;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.footer__line {
  font-size: $fs-meta;
  line-height: 1.9;
  color: $ink-3;
  text-align: center;
}
</style>
