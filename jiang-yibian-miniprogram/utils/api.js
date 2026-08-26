// AI 评分服务配置。上线时请填入 HTTPS 域名，并在微信公众平台配置 request 合法域名。
const API_BASE_URL = ''

function requestScore(payload) {
  return new Promise((resolve, reject) => {
    if (!API_BASE_URL) {
      reject(new Error('AI评分服务尚未配置'))
      return
    }
    wx.request({
      url: API_BASE_URL + '/v1/recite/score',
      method: 'POST',
      header: { 'content-type': 'application/json' },
      data: payload,
      timeout: 30000,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300 && res.data) {
          resolve(res.data)
        } else {
          reject(new Error('评分服务返回异常'))
        }
      },
      fail: reject
    })
  })
}

module.exports = { API_BASE_URL, requestScore }
