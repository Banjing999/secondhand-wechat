// 我的收益页：汇总卖家已完成（线下自提成交）订单的收益
// 金额在云函数聚合（单位：分），此页只负责格式化展示
const util = require('../../utils/util.js');

// 金额格式化：0 显示 0，其余走 util.formatPrice（自动转元）
function money(fen) {
  return fen > 0 ? util.formatPrice(fen) : '0';
}

Page({
  data: {
    loading: true,
    totalText: '0',
    monthText: '0',
    orderCount: 0,
    monthCount: 0,
    list: []
  },

  onLoad() {
    this.load();
  },

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh());
  },

  load() {
    this.setData({ loading: true });
    return wx.cloud.callFunction({ name: 'getEarnings' })
      .then(res => {
        const r = res.result || {};
        const list = (r.list || []).map(o => ({
          _id: o._id,
          itemId: o.itemId,
          itemTitle: o.itemTitle || '商品',
          itemCover: o.itemCover || '',
          buyerName: o.buyerName || '',
          priceText: util.formatPrice(o.amount),
          timeText: util.formatTime(o.updateTime)
        }));
        this.setData({
          totalText: money(r.totalEarnings),
          monthText: money(r.monthEarnings),
          orderCount: r.orderCount || 0,
          monthCount: r.monthCount || 0,
          list,
          loading: false
        });
      })
      .catch(() => {
        this.setData({ loading: false });
        wx.showToast({ title: '加载失败', icon: 'none' });
      });
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
  },

  goPublish() {
    wx.switchTab({ url: '/pages/publish/publish' });
  }
});
