// 首页：定位 + LBS 瀑布流列表
const config = require('../../config/index.js');

Page({
  data: {
    list: [],
    loading: false,
    noMore: false,
    page: 0,
    pageSize: 10,
    locationText: '定位中…',
    keyword: '',
    range: config.defaultRange
  },

  onLoad() {
    this.locateAndLoad();
  },

  onPullDownRefresh() {
    this.setData({ list: [], page: 0, noMore: false });
    this.locateAndLoad().then(() => wx.stopPullDownRefresh());
  },

  onShow() {
    // 从发布页返回时刷新
    if (this.data.list.length > 0 && getApp().globalData._needRefresh) {
      getApp().globalData._needRefresh = false;
      this.setData({ list: [], page: 0, noMore: false });
      this.loadList(true);
    }
  },

  onReachBottom() {
    if (!this.data.noMore && !this.data.loading) this.loadMore();
  },

  locateAndLoad() {
    return this.getLocation()
      .then(loc => {
        getApp().globalData.location = loc;
        this.setData({ locationText: '附近' + (config.defaultRange / 1000) + 'km' });
        return this.loadList(true);
      })
      .catch(() => {
        this.setData({ locationText: '未定位' });
        // 未授权位置也加载（云函数按时间排序返回）
        return this.loadList(true);
      });
  },

  getLocation() {
    return new Promise((resolve, reject) => {
      wx.getLocation({
        type: 'gcj02',
        success: res => resolve({ latitude: res.latitude, longitude: res.longitude }),
        fail: reject
      });
    });
  },

  loadList(reset) {
    if (this.data.loading) return Promise.resolve();
    this.setData({ loading: true });
    const loc = getApp().globalData.location;
    return wx.cloud.callFunction({
      name: 'getItems',
      data: {
        latitude: loc ? loc.latitude : null,
        longitude: loc ? loc.longitude : null,
        range: this.data.range,
        keyword: this.data.keyword,
        page: reset ? 0 : this.data.page,
        pageSize: this.data.pageSize
      }
    }).then(res => {
      const items = (res.result && res.result.list) || [];
      const newList = reset ? items : this.data.list.concat(items);
      this.setData({
        list: newList,
        page: (reset ? 0 : this.data.page) + 1,
        noMore: items.length < this.data.pageSize,
        loading: false
      });
    }).catch(err => {
      console.error('加载失败', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败，请下拉重试', icon: 'none' });
    });
  },

  loadMore() { this.loadList(false); },

  onSearchInput(e) { this.setData({ keyword: e.detail.value }); },

  onSearch() {
    this.setData({ list: [], page: 0, noMore: false });
    this.loadList(true);
  },

  goPublish() { wx.switchTab({ url: '/pages/publish/publish' }); }
});
