// 订单页：我买到的 / 我卖出的，带状态流转操作 + 评价入口
const util = require('../../utils/util.js');

Page({
  data: {
    tab: 'buy',
    list: [],
    loading: false
  },

  onLoad(options) {
    if (options && (options.tab === 'buy' || options.tab === 'sell')) {
      this.setData({ tab: options.tab });
    }
  },

  onShow() {
    this.load();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === this.data.tab) return;
    this.setData({ tab });
    this.load();
  },

  load() {
    this.setData({ loading: true });
    wx.cloud.callFunction({
      name: 'getOrders',
      data: { role: this.data.tab }
    }).then(res => {
      const list = ((res.result && res.result.list) || []).map(o => ({
        ...o,
        statusCls: util.STATUS_CLS[o.status] || 'st-off',
        priceText: o.amount === 0 ? '免费送' : '¥' + util.formatPrice(o.amount),
        timeText: util.formatTime(o.updateTime || o.createTime),
        actions: this.computeActions(o)
      }));
      this.setData({ list, loading: false });
    }).catch(() => {
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  computeActions(o) {
    if (o.status === 'pending_confirm') {
      return o.isBuyer
        ? [{ key: 'cancel', label: '取消订单' }]
        : [{ key: 'reject', label: '拒绝' }, { key: 'confirm', label: '确认', primary: true }];
    }
    if (o.status === 'pending_pickup') {
      if (o.isBuyer) {
        return [{ key: 'cancel', label: '取消' }, { key: 'complete', label: '确认完成', primary: true }];
      }
      return [{ key: 'complete', label: '确认完成', primary: true }];
    }
    if (o.status === 'completed') {
      return (o.isBuyer && !o.reviewed) ? [{ key: 'review', label: '去评价', primary: true }] : [];
    }
    return [];
  },

  onAction(e) {
    const { id, action } = e.currentTarget.dataset;
    if (action === 'review') {
      wx.navigateTo({ url: '/pages/review/review?orderId=' + id });
      return;
    }
    const tips = {
      confirm: '确认接受该预约？确认后商品将下架，等待买家自提。',
      reject: '确定拒绝该预约？',
      cancel: '确定取消该订单？',
      complete: '确认已完成线下交易？完成后双方信用分各 +1。'
    };
    wx.showModal({
      title: '提示',
      content: tips[action] || '确定操作？',
      success: (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '处理中' });
        wx.cloud.callFunction({
          name: 'manageOrder',
          data: { orderId: id, action }
        }).then(res2 => {
          wx.hideLoading();
          const result = res2.result || {};
          if (result.code === 0) {
            wx.showToast({ title: '操作成功', icon: 'success' });
            this.load();
          } else {
            wx.showToast({ title: result.msg || '操作失败', icon: 'none' });
          }
        }).catch(() => {
          wx.hideLoading();
          wx.showToast({ title: '操作失败', icon: 'none' });
        });
      }
    });
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
  },

  goIndex() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
