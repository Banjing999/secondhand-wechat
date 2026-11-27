// 消息页：展示订单动态（轻量版，IM 模块 C 批再升级为实时聊天）
const util = require('../../utils/util.js');

Page({
  data: {
    list: [],
    loading: true
  },

  onShow() {
    this.load();
  },

  load() {
    this.setData({ loading: true });
    Promise.all([
      wx.cloud.callFunction({ name: 'getOrders', data: { role: 'buy' } }),
      wx.cloud.callFunction({ name: 'getOrders', data: { role: 'sell' } })
    ]).then(([buyRes, sellRes]) => {
      const listOf = res => (res.result && res.result.list) || [];
      const all = listOf(buyRes).map(o => this.toCard(o, 'buy'))
        .concat(listOf(sellRes).map(o => this.toCard(o, 'sell')))
        .sort((a, b) => b.time.localeCompare(a.time));
      this.setData({ list: all, loading: false });
    }).catch(() => {
      this.setData({ loading: false });
    });
  },

  toCard(o, role) {
    const isBuyer = role === 'buy';
    let text = '订单已取消';
    if (o.status === 'pending_confirm') {
      text = isBuyer ? '你预约了该商品，等待卖家确认' : '该商品有新的预约请求，待你确认';
    } else if (o.status === 'pending_pickup') {
      text = isBuyer ? '卖家已确认，等待线下自提' : '等待买家自提';
    } else if (o.status === 'completed') {
      text = isBuyer ? (o.reviewed ? '交易已完成' : '交易已完成，去评价') : '交易已完成';
    }
    return {
      _id: o._id,
      role,
      title: o.itemTitle || '商品',
      cover: o.itemCover || '',
      text,
      statusText: o.statusText,
      statusCls: util.STATUS_CLS[o.status] || 'st-off',
      time: util.formatTime(o.updateTime || o.createTime)
    };
  },

  onTapItem(e) {
    const role = e.currentTarget.dataset.role;
    wx.navigateTo({ url: '/pages/orders/orders?tab=' + role });
  },

  goIndex() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
