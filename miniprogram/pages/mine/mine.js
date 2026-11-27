// 我的页：登录授权 + 用户信息展示 + 各功能入口
const auth = require('../../utils/auth.js');

Page({
  data: {
    userInfo: null,
    openid: '',
    creditScore: 100,
    userInitial: '我'
  },

  onLoad() {
    auth.ensureLogin()
      .then(openid => {
        this.setData({ openid: openid ? (openid.slice(0, 6) + '…') : '' });
      })
      .catch(err => console.error('登录失败', err));
  },

  // 每次显示都从本地缓存刷新：编辑资料保存返回后，头像/昵称即时更新
  onShow() {
    const info = wx.getStorageSync('userInfo');
    if (info) {
      this.setData({ userInfo: info, userInitial: (info.nickName || '我').trim().charAt(0) });
    } else {
      this.setData({ userInfo: null, userInitial: '我' });
    }
  },

  goProfile() {
    wx.navigateTo({ url: '/pages/profile/profile' });
  },

  showCredit() {
    wx.showModal({
      title: '信用分说明',
      content: '初始信用分 100 分。完成交易会增加信用分，收到差评会扣减。信用分用于展示卖家的可靠程度。',
      showCancel: false,
      confirmColor: '#FF6A00'
    });
  },

  goMyPublish() { wx.navigateTo({ url: '/pages/my-publish/my-publish' }); },
  goOrders(e) {
    const tab = (e && e.currentTarget && e.currentTarget.dataset.tab) || 'buy';
    wx.navigateTo({ url: '/pages/orders/orders?tab=' + tab });
  },
  goFavorites() { wx.navigateTo({ url: '/pages/my-favorites/my-favorites' }); },
  goEarnings() { wx.navigateTo({ url: '/pages/earnings/earnings' }); },
  goSetting() { wx.navigateTo({ url: '/pages/setting/setting' }); },
  goAgreement() { wx.navigateTo({ url: '/pages/agreement/agreement' }); }
});
