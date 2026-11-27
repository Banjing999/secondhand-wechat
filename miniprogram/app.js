// app.js - 小程序入口
const config = require('./config/index.js');

App({
  globalData: {
    userInfo: null,   // { nickName, avatarUrl }
    openid: null,     // 登录后由云函数返回
    location: null    // { latitude, longitude } 首页定位后写入
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: config.envId, // 云开发环境 ID，在 config/index.js 中配置
        traceUser: true
      });
    }
  }
});
