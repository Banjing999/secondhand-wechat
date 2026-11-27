// 评价订单：买家对已完成订单评价卖家
Page({
  data: {
    orderId: '',
    itemTitle: '',
    stars: [1, 2, 3, 4, 5],
    rating: 5,
    ratingText: '非常满意',
    content: '',
    submitting: false
  },

  onLoad(options) {
    const orderId = options && options.orderId;
    if (!orderId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1000);
      return;
    }
    this.setData({ orderId });
    // 拉订单标题展示（失败不阻塞提交）
    wx.cloud.callFunction({ name: 'getOrders', data: { role: 'buy' } })
      .then(res => {
        const list = (res.result && res.result.list) || [];
        const o = list.find(x => x._id === orderId);
        if (o) this.setData({ itemTitle: o.itemTitle || '' });
      })
      .catch(() => {});
  },

  setRating(e) {
    const r = parseInt(e.currentTarget.dataset.star, 10);
    const text = { 5: '非常满意', 4: '满意', 3: '一般', 2: '不满', 1: '很差' }[r] || '';
    this.setData({ rating: r, ratingText: text });
  },

  onInput(e) {
    this.setData({ content: e.detail.value });
  },

  onSubmit() {
    if (this.data.submitting) return;
    const { orderId, rating, content } = this.data;
    if (!orderId) return;
    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中' });
    wx.cloud.callFunction({
      name: 'submitReview',
      data: { orderId, rating, content }
    }).then(res => {
      wx.hideLoading();
      const result = res.result || {};
      if (result.code === 0) {
        wx.showToast({ title: '评价成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1000);
      } else {
        this.setData({ submitting: false });
        wx.showToast({ title: result.msg || '评价失败', icon: 'none' });
      }
    }).catch(() => {
      wx.hideLoading();
      this.setData({ submitting: false });
      wx.showToast({ title: '评价失败', icon: 'none' });
    });
  }
});
