// 设置页
Page({
  data: { cacheSize: '0 KB' },

  onShow() { this.calcCache(); },

  calcCache() {
    try {
      const info = wx.getStorageInfoSync();
      const kb = info.currentSize || 0;
      this.setData({ cacheSize: kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB' });
    } catch (e) {
      this.setData({ cacheSize: '0 KB' });
    }
  },

  about() {
    wx.showModal({
      title: '关于邻里闲置',
      content: '邻里闲置 v1.0.0\n\n一个面向 3 公里近距离的二手闲置交易平台，让闲置物品在邻里之间高效流转。',
      showCancel: false,
      confirmColor: '#FF6A00'
    });
  },

  clearCache() {
    wx.showModal({
      title: '提示',
      content: '确认清除本地缓存？不会影响你发布的商品与收藏。',
      confirmColor: '#FF6A00',
      success: (r) => {
        if (!r.confirm) return;
        const ui = wx.getStorageSync('userInfo');
        wx.clearStorageSync();
        if (ui) wx.setStorageSync('userInfo', ui);
        this.calcCache();
        wx.showToast({ title: '已清除' });
      }
    });
  },

  goAgreement(e) {
    const tab = e.currentTarget.dataset.tab;
    wx.navigateTo({ url: '/pages/agreement/agreement?tab=' + tab });
  },

  feedback() {
    wx.showModal({
      title: '意见反馈',
      content: '感谢你的反馈！可将问题描述发送至：\nlinli-xianzhi@example.com',
      showCancel: false,
      confirmColor: '#FF6A00'
    });
  }
});
