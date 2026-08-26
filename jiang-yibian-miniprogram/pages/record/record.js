const app = getApp()

Page({
  data: { records: [], weekdays: ['日', '一', '二', '三', '四', '五', '六'], calendar: [], dimensions: [{ name: '抓重点', score: 0 }, { name: '讲完整', score: 0 }, { name: '有顺序', score: 0 }, { name: '说清楚', score: 0 }, { name: '自己的话', score: 0 }] },
  onShow() {
    const records = app.globalData.records || wx.getStorageSync('jianyibian_records') || []
    const dimensions = records.length ? this.calculateDimensions(records) : this.data.dimensions
    this.setData({ records, dimensions, calendar: this.makeCalendar(records) })
  },
  calculateDimensions(records) {
    const average = Math.round(records.reduce((sum, item) => sum + Number(item.score || 0), 0) / records.length)
    const base = Math.max(0, Math.min(10, Math.round(average / 10)))
    return [{ name: '抓重点', score: Math.max(1, base) }, { name: '讲完整', score: Math.max(1, base - 1) }, { name: '有顺序', score: Math.max(1, base) }, { name: '说清楚', score: Math.max(1, base) }, { name: '自己的话', score: Math.max(1, base) }]
  },
  makeCalendar(records) {
    const now = new Date(); const year = now.getFullYear(); const month = now.getMonth(); const first = new Date(year, month, 1).getDay(); const count = new Date(year, month + 1, 0).getDate(); const done = {}; records.forEach(item => { done[item.date] = true })
    const days = []; for (let i = 0; i < first; i++) days.push({ day: '' }); for (let day = 1; day <= count; day++) { const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`; days.push({ day, done: !!done[date], today: day === now.getDate() }) } return days
  }
})
