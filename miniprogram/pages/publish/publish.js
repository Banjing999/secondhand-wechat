// 发布页：选图 -> 填信息 -> 选位置 -> 压缩上传 -> 调云函数（含内容安全审核）
const config = require('../../config/index.js');
const auth = require('../../utils/auth.js');
const util = require('../../utils/util.js');

Page({
  data: {
    images: [],
    title: '',
    desc: '',
    price: '',
    categories: ['家具家电', '数码3C', '母婴用品', '服饰鞋包', '图书文具', '运动户外', '家居日用', '其他'],
    categoryIndex: 0,
    conditions: ['全新', '几乎全新', '轻微使用', '明显使用'],
    conditionIndex: 0,
    location: null,
    locationText: '点击选择位置',
    submitting: false,
    maxImages: config.maxImages
  },

  chooseImages() {
    const remain = config.maxImages - this.data.images.length;
    if (remain <= 0) { wx.showToast({ title: '最多 ' + config.maxImages + ' 张', icon: 'none' }); return; }
    wx.chooseMedia({
      count: remain,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: res => {
        const files = res.tempFiles.map(f => f.tempFilePath);
        this.setData({ images: this.data.images.concat(files) });
      }
    });
  },

  removeImage(e) {
    const i = e.currentTarget.dataset.index;
    const images = this.data.images.slice();
    images.splice(i, 1);
    this.setData({ images });
  },

  previewImage(e) {
    const i = e.currentTarget.dataset.index;
    wx.previewImage({ urls: this.data.images, current: this.data.images[i] });
  },

  bindCategory(e) { this.setData({ categoryIndex: e.detail.value }); },
  bindCondition(e) { this.setData({ conditionIndex: e.detail.value }); },
  onInput(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },

  chooseLocation() {
    wx.chooseLocation({
      success: res => {
        this.setData({
          location: { latitude: res.latitude, longitude: res.longitude, name: res.name, address: res.address },
          locationText: res.name || res.address || '已选择位置'
        });
      },
      fail: () => {
        wx.getLocation({
          type: 'gcj02',
          success: res => {
            this.setData({
              location: { latitude: res.latitude, longitude: res.longitude },
              locationText: '当前位置'
            });
          },
          fail: () => wx.showToast({ title: '需要位置权限才能发布', icon: 'none' })
        });
      }
    });
  },

  promiseUpload(cloudPath, filePath) {
    return new Promise((resolve, reject) => {
      wx.cloud.uploadFile({ cloudPath, filePath, success: resolve, fail: reject });
    });
  },

  async submit() {
    const d = this.data;
    if (d.images.length === 0) { wx.showToast({ title: '请至少上传 1 张图', icon: 'none' }); return; }
    if (!d.title.trim()) { wx.showToast({ title: '请填写标题', icon: 'none' }); return; }
    if (d.price === '' || isNaN(Number(d.price)) || Number(d.price) < 0) { wx.showToast({ title: '价格不合法', icon: 'none' }); return; }
    if (!d.location) { wx.showToast({ title: '请选择位置', icon: 'none' }); return; }
    if (d.submitting) return;

    this.setData({ submitting: true });
    wx.showLoading({ title: '发布中…', mask: true });

    try {
      await auth.ensureLogin();

      // 压缩并逐张上传
      const fileIDs = [];
      for (let i = 0; i < d.images.length; i++) {
        const compressed = await util.compressImage(d.images[i]);
        const up = await this.promiseUpload('items/' + Date.now() + '_' + i + '.jpg', compressed);
        fileIDs.push(up.fileID);
      }

      const priceYuan = Number(d.price);
      const res = await wx.cloud.callFunction({
        name: 'publishItem',
        data: {
          title: d.title.trim(),
          desc: d.desc.trim(),
          price: Math.round(priceYuan * 100),
          category: d.categories[d.categoryIndex],
          condition: d.conditions[d.conditionIndex],
          images: fileIDs,
          latitude: d.location.latitude,
          longitude: d.location.longitude,
          locationName: (d.location.name || d.location.address || '').slice(0, 30)
        }
      });

      wx.hideLoading();
      const result = res.result || {};
      if (result.code === 0) {
        getApp().globalData._needRefresh = true;
        wx.showToast({ title: '发布成功' });
        const id = result.itemId;
        setTimeout(() => { wx.redirectTo({ url: '/pages/detail/detail?id=' + id }); }, 900);
      } else {
        wx.showToast({ title: result.msg || '发布失败', icon: 'none' });
        this.setData({ submitting: false });
      }
    } catch (err) {
      console.error('发布失败', err);
      wx.hideLoading();
      wx.showToast({ title: '发布失败：' + (err.errMsg || err.message || '网络错误'), icon: 'none' });
      this.setData({ submitting: false });
    }
  }
});
