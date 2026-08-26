App({
  globalData: {
    streakDays: 0,
    records: [],
    profile: { name: '杨畅', reminder: '每天 20:00' }
  },
  onLaunch() {
    const records = wx.getStorageSync('jianyibian_records') || []
    const streakDays = wx.getStorageSync('jianyibian_streak') || 0
    this.globalData.records = records
    this.globalData.streakDays = streakDays
  }
})
