// 登录封装：确保拿到 openid，全局缓存

/**
 * 确保已登录，返回 openid（Promise）
 * 已登录则直接返回缓存的 openid，否则调用 login 云函数
 */
function ensureLogin() {
  const app = getApp();
  if (app.globalData.openid) {
    return Promise.resolve(app.globalData.openid);
  }
  return wx.cloud.callFunction({ name: 'login' }).then(res => {
    const openid = res && res.result && res.result.openid;
    if (!openid) throw new Error('登录失败：未获取到 openid');
    app.globalData.openid = openid;
    return openid;
  });
}

module.exports = { ensureLogin };
