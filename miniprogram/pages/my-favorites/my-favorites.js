// 我的收藏：列表（复用 item-card 组件）
Page({
  data: { list: [], loading: true },

  onShow() { this.load(); },

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh());
  },

  load() {
    this.setData({ loading: true });
    const locPromise = new Promise(resolve => {
      wx.getLocation({ type: 'gcj02', success: r => resolve(r), fail: () => resolve(null) });
    });
    return locPromise.then(loc => {
      const data = {};
      if (loc) { data.latitude = loc.latitude; data.longitude = loc.longitude; }
      return wx.cloud.callFunction({ name: 'getFavorites', data });
    })
      .then(res => {
        this.setData({ list: (res.result && res.result.list) || [], loading: false });
      })
      .catch(() => {
        this.setData({ loading: false });
        wx.showToast({ title: '加载失败', icon: 'none' });
      });
  }
});
