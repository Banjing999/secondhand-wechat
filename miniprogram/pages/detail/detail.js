// 商品详情页
const util = require('../../utils/util.js');

Page({
  data: {
    item: null,
    loading: true,
    priceText: '',
    distanceText: '',
    createTimeText: '',
    sellerInitial: '闲',
    favorited: false,
    isMine: false
  },

  onLoad(options) {
    const id = options.id;
    if (!id) { wx.showToast({ title: '参数错误', icon: 'none' }); return; }
    wx.cloud.callFunction({ name: 'getItem', data: { id } })
      .then(res => {
        const item = res.result && res.result.item;
        if (item) {
          this.setData({
            item,
            loading: false,
            isMine: item.sellerOpenid === getApp().globalData.openid,
            priceText: util.formatPrice(item.price),
            distanceText: util.formatDistance(item.distance),
            createTimeText: util.formatTime(item.createTime),
            sellerInitial: (item.sellerName || '闲').trim().charAt(0)
          });
          // 查是否已收藏
          wx.cloud.callFunction({ name: 'getFavorites', data: { itemId: id } })
            .then(r => { if (r.result) this.setData({ favorited: !!r.result.favorited }); })
            .catch(() => {});
        } else {
          this.setData({ loading: false });
          wx.showToast({ title: '商品不存在或已下架', icon: 'none' });
        }
      })
      .catch(() => {
        this.setData({ loading: false });
        wx.showToast({ title: '加载失败', icon: 'none' });
      });
  },

  previewImage(e) {
    const i = e.currentTarget.dataset.index;
    const imgs = this.data.item.images || [];
    if (imgs.length) wx.previewImage({ urls: imgs, current: imgs[i] });
  },

  // 收藏 / 取消收藏
  onToggleFavorite() {
    if (!this.data.item) return;
    const id = this.data.item._id;
    const next = !this.data.favorited;
    this.setData({ favorited: next }); // 乐观更新
    wx.cloud.callFunction({ name: 'toggleFavorite', data: { itemId: id } })
      .then(res => {
        if (res.result && res.result.code === 0) {
          this.setData({ favorited: res.result.favorited });
          wx.showToast({ title: res.result.favorited ? '已收藏' : '已取消', icon: 'none' });
        } else {
          this.setData({ favorited: !next });
          wx.showToast({ title: '操作失败', icon: 'none' });
        }
      })
      .catch(() => {
        this.setData({ favorited: !next });
        wx.showToast({ title: '操作失败', icon: 'none' });
      });
  },

  // 跳转到我的发布（自己的商品）
  goMyPublish() {
    wx.navigateTo({ url: '/pages/my-publish/my-publish' });
  },

  // 聊一聊：IM 模块 C 批接入，先占位
  comingSoon() {
    wx.showToast({ title: '聊天功能开发中，敬请期待', icon: 'none' });
  },

  // 预约自提 → 下单（线下自提模式）
  onCreateOrder() {
    const item = this.data.item;
    if (!item) return;
    if (this.data.isMine) {
      wx.showToast({ title: '这是你发布的商品', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '预约自提',
      content: '确认向卖家预约线下自提？线下交易平台不担保资金，请当面验货后再交易。',
      confirmText: '确认预约',
      success: (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '提交中' });
        wx.cloud.callFunction({ name: 'createOrder', data: { itemId: item._id } })
          .then(res => {
            wx.hideLoading();
            const result = res.result || {};
            if (result.code === 0) {
              wx.showToast({ title: '已预约，等待卖家确认', icon: 'success' });
              setTimeout(() => wx.navigateTo({ url: '/pages/orders/orders?tab=buy' }), 1200);
            } else if (result.code === -2) {
              wx.showToast({ title: result.msg || '已预约', icon: 'none' });
              setTimeout(() => wx.navigateTo({ url: '/pages/orders/orders?tab=buy' }), 1200);
            } else {
              wx.showToast({ title: result.msg || '下单失败', icon: 'none' });
            }
          })
          .catch(() => {
            wx.hideLoading();
            wx.showToast({ title: '下单失败', icon: 'none' });
          });
      }
    });
  },

  // 立即购买 = 担保支付（Mode B），需主体资质，当前引导用预约自提
  onBuyNow() {
    wx.showModal({
      title: '担保支付暂未开通',
      content: '平台担保交易需主体资质，当前仅支持线下自提。是否改用预约自提？',
      confirmText: '去预约',
      success: (r) => { if (r.confirm) this.onCreateOrder(); }
    });
  }
});
