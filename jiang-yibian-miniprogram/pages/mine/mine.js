const app = getApp()
Page({
  data: { streakDays: 0, reminderOn: true, reminderTime: '20:00', modal: null },
  onShow() { this.setData({ streakDays: app.globalData.streakDays || wx.getStorageSync('jianyibian_streak') || 0, reminderOn: wx.getStorageSync('jianyibian_reminder_on') !== false, reminderTime: wx.getStorageSync('jianyibian_reminder_time') || '20:00' }) },
  toggleReminder(e) { const value = !!e.detail.value; this.setData({ reminderOn: value }); wx.setStorageSync('jianyibian_reminder_on', value) },
  changeTime(e) { const value = e.detail.value; this.setData({ reminderTime: value }); wx.setStorageSync('jianyibian_reminder_time', value); wx.showToast({ title: `已设为 ${value}`, icon: 'none' }) },
  showAbout() { this.setData({ modal: { title: '关于讲一遍', desc: '讲一遍是一款帮助你把看过的内容真正变成自己知识的训练工具。每天选一段材料，用自己的话讲出来，再根据结果持续练习。' } }) },
  showPrivacy() { this.setData({ modal: { title: '隐私说明', desc: '你的训练记录仅保存在当前设备。只有在你主动提交评分时，复述材料才会发送到已配置的评分服务；小程序不会将数据用于与训练无关的用途。' } }) },
  closeModal() { this.setData({ modal: null }) }
})
