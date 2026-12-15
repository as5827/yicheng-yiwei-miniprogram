<script setup lang="ts">
/**
 * 群成员。
 *
 * 群主能邀请香友进群，其他成员只看名单；退群只把自己摘掉，别人的历史消息还在。
 */
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../components/common/page-header.vue'
import SIcon from '../../components/common/s-icon.vue'
import { getRoom, inviteToGroup, leaveGroup, listMembers } from '../../services/chat'
import { listFriends } from '../../services/friend'
import type { Friend, Room } from '../../services/types'
import { useUserStore } from '../../stores/user'
import { errorText } from '../../utils/error'
import { toast } from '../../utils/toast'

const userStore = useUserStore()

const roomId = ref('')
const room = ref<Room | null>(null)
const members = ref<Friend[]>([])
const friends = ref<Friend[]>([])
const loading = ref(true)
const inviting = ref(false)
const picked = ref<string[]>([])
const busy = ref(false)

const myId = computed(() => userStore.me?.id ?? '')
const isOwner = computed(() => Boolean(room.value && room.value.ownerId === myId.value))
const candidates = computed(() => friends.value.filter((f) => !members.value.some((m) => m.id === f.id)))

async function load() {
  loading.value = true
  try {
    const [detail, list, friendList] = await Promise.all([
      getRoom(roomId.value),
      listMembers(roomId.value),
      listFriends()
    ])
    room.value = detail
    members.value = list
    friends.value = friendList
  } catch (e) {
    toast(errorText(e, '成员列表拉取失败'))
  } finally {
    loading.value = false
  }
}

onLoad(async (query) => {
  roomId.value = (query?.id as string) ?? ''
  if (!roomId.value) {
    toast('群聊不存在')
    return
  }
  await userStore.init()
  await load()
})

function togglePick(id: string) {
  picked.value = picked.value.includes(id)
    ? picked.value.filter((x) => x !== id)
    : [...picked.value, id]
}

function openInvite() {
  picked.value = []
  inviting.value = true
}

async function submitInvite() {
  if (!picked.value.length || busy.value) return
  busy.value = true
  try {
    await inviteToGroup(roomId.value, picked.value)
    inviting.value = false
    picked.value = []
    toast('已邀请')
    await load()
  } catch (e) {
    toast(errorText(e, '邀请失败'))
  } finally {
    busy.value = false
  }
}

function confirmLeave() {
  uni.showModal({
    title: '退出群聊？',
    content: '退出后这个群会从你的会话列表消失，聊天记录不再展示。',
    confirmText: '退出',
    confirmColor: '#a8402e',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await leaveGroup(roomId.value)
        uni.reLaunch({ url: '/pages/community/index' })
      } catch (e) {
        toast(errorText(e, '退出失败'))
      }
    }
  })
}
</script>

<template>
  <view class="page">
    <PageHeader title="群成员" :sub="`${members.length} 位成员`" />

    <view v-if="loading" class="pad">
      <text class="pad__text">正在加载…</text>
    </view>

    <block v-else>
      <view class="list">
        <view v-for="m in members" :key="m.id" class="row">
          <view class="seal">
            <text class="seal__text">{{ m.seal }}</text>
          </view>
          <view class="row__body">
            <text class="row__title">{{ m.name }}</text>
            <text class="row__sub">{{ m.serial || '—' }}</text>
          </view>
          <text v-if="m.id === room?.ownerId" class="tag">群主</text>
          <text v-else-if="m.id === myId" class="row__hint">我</text>
        </view>
      </view>

      <!-- 只有群主能拉人 -->
      <block v-if="isOwner">
        <view class="invite" @tap="openInvite">
          <SIcon name="plus" :size="14" />
          <text class="invite__text">邀请香友进群</text>
          <SIcon name="chevron-right" :size="13" />
        </view>

        <block v-if="inviting">
          <view class="sec">
            <text class="sec__title">选择要邀请的香友</text>
            <text class="sec__hint">已在群里的不再显示</text>
          </view>

          <view v-if="!candidates.length" class="pad">
            <text class="pad__text">好友都已经在群里了</text>
          </view>

          <block v-else>
            <view class="list">
              <view v-for="f in candidates" :key="f.id" class="row" @tap="togglePick(f.id)">
                <view class="seal">
                  <text class="seal__text">{{ f.seal }}</text>
                </view>
                <view class="row__body">
                  <text class="row__title">{{ f.name }}</text>
                  <text class="row__sub">{{ f.serial }} · {{ f.cityName }}</text>
                </view>
                <view class="check" :class="{ 'check--on': picked.includes(f.id) }">
                  <SIcon v-if="picked.includes(f.id)" name="check" :size="12" />
                </view>
              </view>
            </view>

            <view class="actions">
              <view class="actions__btn" @tap="inviting = false">
                <text class="actions__btn-text">取消</text>
              </view>
              <view
                class="actions__btn actions__btn--primary"
                :class="{ off: !picked.length || busy }"
                @tap="submitInvite"
              >
                <text class="actions__btn-text actions__btn-text--inverse">
                  {{ busy ? '邀请中…' : `邀请 ${picked.length} 人` }}
                </text>
              </view>
            </view>
          </block>
        </block>
      </block>

      <view class="leave" @tap="confirmLeave">
        <text class="leave__text">退出群聊</text>
      </view>
    </block>
  </view>
</template>

<style lang="scss" scoped>
.page {
  padding-bottom: calc(#{r(40)} + env(safe-area-inset-bottom));
}

.pad {
  padding: r(24) $gap-page;
  display: flex;
  justify-content: center;
}
.pad__text {
  font-size: r(11);
  color: $ink-3;
}

.list {
  margin: r(6) $gap-page 0;
  border-radius: $radius-card;
  overflow: hidden;
  background: $paper-2;
  border: 1px solid $line;
}
.row {
  display: flex;
  align-items: center;
  padding: r(11) r(12);
  border-bottom: 1px solid $line-2;
}
.row:last-child {
  border-bottom: none;
}
.seal {
  width: r(36);
  height: r(36);
  border-radius: r(10);
  background: $clay;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.seal__text {
  font-family: $serif;
  font-size: r(16);
  font-weight: 700;
  color: $ink-inverse;
}
.row__body {
  flex: 1;
  min-width: 0;
  margin: 0 r(9);
}
.row__title {
  font-size: r(13);
  font-weight: 600;
  color: $ink;
}
.row__sub {
  display: block;
  margin-top: r(2);
  font-size: r(10);
  color: $ink-3;
}
.row__hint {
  flex: none;
  font-size: r(10);
  color: $ink-3;
}
.tag {
  flex: none;
  padding: r(2) r(7);
  border-radius: $radius-pill;
  background: $clay-soft;
  font-size: r(9.5);
  color: $clay;
}

.invite {
  display: flex;
  align-items: center;
  margin: r(10) $gap-page 0;
  padding: r(12);
  border-radius: $radius-card;
  background: $paper-2;
  border: 1px dashed $line;
}
.invite__text {
  flex: 1;
  margin-left: r(7);
  font-size: r(12.5);
  color: $ink-2;
}

.check {
  width: r(21);
  height: r(21);
  border-radius: 50%;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.check--on {
  border-color: $clay;
  background: $clay-soft;
}

.actions {
  display: flex;
  margin: r(12) $gap-page 0;
}
.actions__btn {
  flex: 1;
  height: r(42);
  border-radius: $radius-pill;
  border: 1px solid $line;
  display: flex;
  align-items: center;
  justify-content: center;
}
.actions__btn + .actions__btn {
  margin-left: r(10);
}
.actions__btn--primary {
  border-color: $clay;
  background: $clay;
}
.actions__btn.off {
  opacity: 0.45;
}
.actions__btn-text {
  font-size: r(12.5);
  color: $ink-2;
}
.actions__btn-text--inverse {
  color: $ink-inverse;
  font-weight: 600;
}

.leave {
  margin: r(24) $gap-page 0;
  height: r(44);
  border-radius: $radius-pill;
  border: 1px solid $clay;
  display: flex;
  align-items: center;
  justify-content: center;
}
.leave__text {
  font-size: r(12.5);
  font-weight: 600;
  color: $clay;
}
</style>
