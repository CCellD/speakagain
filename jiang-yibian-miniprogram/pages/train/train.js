const { requestScore } = require('../../utils/api')

const SAMPLE = {
  title: '费曼学习法：把知识讲给别人听',
  text: '如果你不能用简单的话解释一件事，说明你还没有真正理解它。费曼学习法的核心，是先选择一个概念，再用自己的话把它讲给一个完全不了解的人听。讲到卡住的地方，就回到材料里重新学习，最后再把复杂的内容删减成简单、清楚的表达。'
}

const app = getApp()

Page({
  data: {
    streakDays: 0,
    progress: { visible: false, percent: 0, text: '' },
    material: { visible: false, hidden: false, title: '', text: '' },
    reciteText: '',
    recording: false,
    recordTime: '00:00',
    waveBars: [18, 34, 24, 44, 28, 52, 30, 40, 20, 36, 26, 46, 24, 38, 18],
    loadingScore: false,
    scoreProgress: 0,
    report: { visible: false, total: 0, dimensions: [], reference: '' },
    modal: null
  },

  onLoad() {
    this.recorder = wx.getRecorderManager()
    this.recorder.onStop(res => {
      this.setData({ recording: false })
      if (res.tempFilePath) wx.showToast({ title: '录音已完成', icon: 'success' })
    })
    this.setData({ streakDays: app.globalData.streakDays || 0 })
  },

  onUnload() {
    clearInterval(this.progressTimer)
    clearInterval(this.recordTimer)
    clearInterval(this.waveTimer)
    clearInterval(this.scoreTimer)
  },

  showProgress(text, callback) {
    clearInterval(this.progressTimer)
    this.setData({ progress: { visible: true, percent: 0, text } })
    let percent = 0
    this.progressTimer = setInterval(() => {
      percent += Math.max(4, Math.round((100 - percent) * .12))
      if (percent >= 100) {
        percent = 100
        clearInterval(this.progressTimer)
        this.setData({ 'progress.percent': percent, 'progress.text': '好了，内容已经放进今日材料。' })
        setTimeout(callback, 280)
      } else {
        this.setData({ 'progress.percent': percent })
      }
    }, 130)
  },

  loadMaterial(material = SAMPLE) {
    this.setData({
      'material.visible': true,
      'material.hidden': false,
      'material.title': material.title,
      'material.text': material.text,
      reciteText: '',
      report: { visible: false, total: 0, dimensions: [], reference: '' }
    })
    wx.nextTick(() => wx.pageScrollTo({ selector: '.material', duration: 260 }))
  },

  chooseFile() {
    wx.chooseMessageFile({ count: 1, type: 'file', extension: ['doc', 'docx', 'pdf', 'txt'], success: res => {
      const file = res.tempFiles[0]
      this.showProgress('正在读取文件内容……', () => {
        this.loadMaterial({ title: file.name || '导入的学习材料', text: '文件已选择。当前小程序已完成文件选择流程，接入后端解析服务后会自动提取 Word、PDF 或 TXT 中的正文内容。你也可以先用“粘贴一段文字”开始训练。' })
      })
    }, fail: err => { if (err.errMsg && err.errMsg.indexOf('cancel') < 0) this.showModal('文件导入失败', '请确认已从微信聊天中选择文件。') } })
  },

  chooseImage() {
    wx.chooseMedia({ count: 1, mediaType: ['image'], sourceType: ['camera', 'album'], success: res => {
      const path = res.tempFiles[0].tempFilePath
      this.showProgress('正在识别图片文字……', () => {
        this.loadMaterial({ title: '图片识别材料', text: '图片已选择。当前已完成图片选择流程，接入 OCR 服务后会自动识别图片中的文字。你可以继续输入或粘贴识别结果进行复述。' })
        this.setData({ 'material.imagePath': path })
      })
    } })
  },

  pasteText() {
    wx.getClipboardData({ success: res => {
      const text = (res.data || '').trim()
      if (!text) { this.showModal('还没有文字', '请先复制一段想要复述的内容，再点击粘贴。'); return }
      this.showProgress('正在整理你粘贴的内容……', () => this.loadMaterial({ title: '粘贴的学习材料', text }))
    } })
  },

  randomMaterial() { this.showProgress('正在生成今日材料……', () => this.loadMaterial()) },

  toggleMaterial() { this.setData({ 'material.hidden': !this.data.material.hidden }) },
  onReciteInput(e) { this.setData({ reciteText: e.detail.value }) },

  toggleRecording() {
    if (this.data.recording) {
      this.recorder.stop()
      clearInterval(this.recordTimer)
      clearInterval(this.waveTimer)
      this.setData({ recording: false })
      return
    }
    wx.authorize({ scope: 'scope.record', success: () => {
      this.recorder.start({ duration: 120000, sampleRate: 16000, numberOfChannels: 1, encodeBitRate: 96000, format: 'mp3' })
      let seconds = 0
      this.setData({ recording: true, recordTime: '00:00' })
      this.recordTimer = setInterval(() => { seconds++; this.setData({ recordTime: `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}` }) }, 1000)
      this.waveTimer = setInterval(() => this.setData({ waveBars: this.data.waveBars.map(() => 16 + Math.round(Math.random() * 42)) }), 180)
    }, fail: () => this.showModal('需要录音权限', '请在微信设置中允许“讲一遍”使用麦克风。') })
  },

  submitRecite() {
    const text = (this.data.reciteText || '').trim()
    if (text.length < 50) { this.showModal('还不能提交评分', '复述至少需要 50 个字，请再多讲一点。'); return }
    this.setData({ loadingScore: true, scoreProgress: 0, 'report.visible': false })
    let percent = 0
    this.scoreTimer = setInterval(() => {
      percent += Math.max(4, Math.round((100 - percent) * .12))
      this.setData({ scoreProgress: Math.min(percent, 100) })
      if (percent >= 100) { clearInterval(this.scoreTimer); this.fetchScore(text) }
    }, 140)
  },

  fetchScore(text) {
    const payload = { material: this.data.material.text, recitation: text, locale: 'zh-CN' }
    requestScore(payload).then(result => this.showReport(result)).catch(() => {
      this.showReport({ total: 78, dimensions: [{ name: '抓重点', score: 8 }, { name: '讲完整', score: 7 }, { name: '有顺序', score: 8 }, { name: '说清楚', score: 8 }, { name: '自己的话', score: 8 }], reference: '先说结论，再用自己的话解释原因和过程；遇到讲不清的地方，回到材料里重新确认，最后把表达压缩成简单清楚的一段话。', demo: true })
    })
  },

  showReport(result) {
    this.setData({ loadingScore: false, report: { visible: true, total: result.total || 0, dimensions: result.dimensions || [], reference: result.reference || '', demo: !!result.demo } })
    wx.nextTick(() => wx.pageScrollTo({ selector: '.report', duration: 260 }))
  },

  saveRecord() {
    const record = { date: new Date().toISOString().slice(0, 10), score: this.data.report.total, title: this.data.material.title }
    const records = [record].concat(app.globalData.records || []).slice(0, 30)
    app.globalData.records = records
    app.globalData.streakDays = (app.globalData.streakDays || 0) + 1
    wx.setStorageSync('jianyibian_records', records)
    wx.setStorageSync('jianyibian_streak', app.globalData.streakDays)
    this.setData({ streakDays: app.globalData.streakDays })
    this.showModal('已保存并打卡', '这次复述已经记入你的训练记录。')
  },

  resetTraining() { this.setData({ 'material.visible': false, progress: { visible: false, percent: 0, text: '' }, reciteText: '', report: { visible: false, total: 0, dimensions: [], reference: '' } }); wx.pageScrollTo({ scrollTop: 0, duration: 260 }) },
  showModal(title, desc) { this.setData({ modal: { title, desc } }) },
  closeModal() { this.setData({ modal: null }) },
  modalAction() { this.closeModal() }
})
