// 编辑资料页：自定义头像（chooseAvatar）+ 昵称（input type=nickname）
// 选头像后拿到的是临时路径，保存时压缩上传云存储拿 fileID，再同步到 users 表
const auth = require('../../utils/auth.js');
const util = require('../../utils/util.js');

// 头像展示尺寸约 120rpx，压缩到 300px 足够清晰
const AVATAR_SIZE = 300;

Page({
  data: {
    avatarUrl: '', // 已存的 cloud:// fileID，或刚选的临时路径
    nickName: '',
    saving: false
  },

  onLoad() {
    const info = wx.getStorageSync('userInfo') || {};
    this.setData({
      avatarUrl: info.avatarUrl || '',
      nickName: info.nickName || ''
    });
  },

  // e.detail.avatarUrl 是临时路径，仅用于预览
  onChooseAvatar(e) {
    const tempPath = e.detail && e.detail.avatarUrl;
    if (tempPath) this.setData({ avatarUrl: tempPath });
  },

  onNicknameInput(e) {
    this.setData({ nickName: e.detail.value });
  },

  uploadAvatar(filePath) {
    return new Promise((resolve, reject) => {
      wx.cloud.uploadFile({
        cloudPath: 'avatars/' + Date.now() + '.jpg',
        filePath,
        success: res => resolve(res.fileID),
        fail: reject
      });
    });
  },

  async onSave() {
    const { avatarUrl, nickName, saving } = this.data;
    const name = nickName.trim();
    if (!name) { wx.showToast({ title: '请填写昵称', icon: 'none' }); return; }
    if (name.length > 30) { wx.showToast({ title: '昵称最多 30 个字', icon: 'none' }); return; }
    if (saving) return;

    this.setData({ saving: true });
    wx.showLoading({ title: '保存中…', mask: true });

    try {
      await auth.ensureLogin();
      // 刚选的头像是临时路径需上传；已存的是 cloud:// fileID，直接复用
      let finalAvatar = avatarUrl;
      if (avatarUrl && avatarUrl.indexOf('cloud://') !== 0) {
        const compressed = await util.compressImage(avatarUrl, AVATAR_SIZE);
        finalAvatar = await this.uploadAvatar(compressed);
      }

      const res = await wx.cloud.callFunction({
        name: 'updateUserProfile',
        data: { nickName: name, avatarUrl: finalAvatar }
      });
      wx.hideLoading();

      const result = res.result || {};
      if (result.code === 0) {
        const info = { nickName: name, avatarUrl: finalAvatar };
        wx.setStorageSync('userInfo', info);
        getApp().globalData.userInfo = info;
        wx.showToast({ title: '已保存' });
        setTimeout(() => wx.navigateBack(), 700);
      } else {
        this.setData({ saving: false });
        wx.showToast({ title: result.msg || '保存失败', icon: 'none' });
      }
    } catch (err) {
      console.error('保存资料失败', err);
      wx.hideLoading();
      this.setData({ saving: false });
      wx.showToast({ title: '保存失败，请重试', icon: 'none' });
    }
  }
});
