<script setup lang="ts">
/**
 * 切换账号（二级页）。
 *
 * 列出本机已保存的账号：演示账号 + 本机微信账号，点某一行即切换；
 * 当前账号右侧打勾。新增账号在演示阶段占位提示，不接注册流程。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SAvatar from '../../components/common/s-avatar.vue'
import { listAccounts, type LocalAccount } from '../../services/accounts'
import { getActiveUserId, switchActiveUser } from '../../services/mock-session'
import { useUserStore } from '../../stores/user'
import { toast } from '../../utils/toast'

const userStore = useUserStore()

const accounts = ref<LocalAccount[]>([])
const activeId = ref('')

onShow(async () => {
  accounts.value = listAccounts()
  activeId.value = getActiveUserId()
  await userStore.init()
})

async function pick(acc: LocalAccount) {
  if (acc.id === activeId.value) return
  switchActiveUser(acc.id)
  activeId.value = acc.id
  await userStore.init(true)
  toast(`已切换到${acc.nickname}`)
  uni.reLaunch({ url: '/pages/culture/index' })
}

function addAccount() {
  toast('演示阶段暂不支持注册新账号')
}
</script>

<template>
  <view class="page">
    <PageHeader title="切换账号" sub="在本机已保存的账号之间切换" />

    <view class="rows">
      <view class="row" v-for="acc in accounts" :key="acc.id" @tap="pick(acc)">
        <image
          v-if="acc.avatar"
          class="row__avatar"
          :src="acc.avatar"
          mode="aspectFill"
        />
        <SAvatar
          v-else
          :char="acc.sealChar || acc.nickname.slice(0, 1)"
          :tone="acc.sealTone"
          :size="48"
          shape="circle"
        />
        <view class="row__body">
          <text class="row__name">{{ acc.nickname }}</text>
          <text class="row__sub">{{ acc.serial }}{{ acc.cityName ? ' · ' + acc.cityName : '' }}</text>
        </view>
        <view v-if="acc.id === activeId" class="row__check">
          <text class="row__check-icon">✓</text>
        </view>
      </view>
    </view>

    <view class="rows rows--add">
      <view class="row" @tap="addAccount">
        <view class="row__plus">
          <text class="row__plus-icon">+</text>
        </view>
        <text class="row__add-label">添加或注册新账号</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.rows {
  margin: r(12) $gap-page 0;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
  box-shadow: $shadow-card;
}
.rows--add {
  margin-top: r(10);
}
.row {
  display: flex;
  align-items: center;
  padding: r(13) r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.row__avatar {
  width: r(48);
  height: r(48);
  border-radius: 50%;
  flex: none;
  background: $paper-3;
}
.row__body {
  flex: 1;
  min-width: 0;
  margin-left: r(12);
}
.row__name {
  display: block;
  font-size: r(14);
  font-weight: 600;
  color: $ink;
}
.row__sub {
  display: block;
  margin-top: r(3);
  font-size: r(10.5);
  color: $ink-3;
}
.row__check {
  width: r(22);
  height: r(22);
  border-radius: 50%;
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.row__check-icon {
  font-size: r(13);
  font-weight: 700;
  color: $white;
}
.row__plus {
  width: r(48);
  height: r(48);
  border-radius: 50%;
  background: $paper-3;
  border: 1px dashed $line;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.row__plus-icon {
  font-size: r(22);
  color: $ink-2;
  line-height: 1;
}
.row__add-label {
  flex: 1;
  margin-left: r(12);
  font-size: r(14);
  color: $ink;
}
</style>
