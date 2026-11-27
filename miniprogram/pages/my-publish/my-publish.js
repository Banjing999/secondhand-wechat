// 我的发布：列表 + 下架/上架/删除
const util = require('../../utils/util.js');

const STATUS_MAP = {
  on_sale:   { text: '在售',   cls: 'st-on' },
  reserved:  { text: '已预约', cls: 'st-warn' },
  off_shelf: { text: '已下架', cls: 'st-off' },
  sold:      { text: '已售出', cls: 'st-sold' }
};

Page({
  data: { list: [], loading: true },

  onShow() { this.load(); },

  goIndex() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh());
  },

  load() {
    this.setData({ loading: true });
    return wx.cloud.callFunction({ name: 'getMyItems' })
      .then(res => {
        const raw = (res.result && res.result.list) || [];
        const list = raw.map(it => {
          const st = STATUS_MAP[it.status] || { text: it.status || '未知', cls: 'st-off' };
          return {
            ...it,
            cover: (it.images && it.images[0]) || '',
            priceText: util.formatPrice(it.price),
            createTimeText: util.formatTime(it.createTime),
            statusText: st.text,
            statusCls: st.cls,
            canOffShelf: it.status === 'on_sale',
            canOnShelf: it.status === 'off_shelf'
          };
        });
        this.setData({ list, loading: false });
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

  onAction(e) {
    const { id, action } = e.currentTarget.dataset;
    const tips = {
      off_shelf: '确认下架该商品？下架后他人不可见。',
      on_shelf: '确认重新上架该商品？',
      delete: '确认删除？删除后不可恢复，相关收藏也会清除。'
    };
    wx.showModal({
      title: '提示',
      content: tips[action] || '确认操作？',
      confirmColor: '#FF6A00',
      success: (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '处理中', mask: true });
        wx.cloud.callFunction({ name: 'manageItem', data: { id, action } })
          .then(res => {
            wx.hideLoading();
            if (res.result && res.result.code === 0) {
              wx.showToast({ title: '操作成功' });
              this.load();
            } else {
              wx.showToast({ title: (res.result && res.result.msg) || '操作失败', icon: 'none' });
            }
          })
          .catch(() => {
            wx.hideLoading();
            wx.showToast({ title: '操作失败', icon: 'none' });
          });
      }
    });
  }
});
