// 通用工具函数

/** 格式化时间为 YYYY-MM-DD HH:mm */
function formatTime(date) {
  if (!(date instanceof Date)) date = new Date(date);
  const pad = n => (n < 10 ? '0' + n : '' + n);
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
    ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

/** 把米格式化成 320m / 1.2km */
function formatDistance(meters) {
  if (meters == null || isNaN(meters)) return '距离未知';
  if (meters < 1000) return Math.round(meters) + 'm';
  return (meters / 1000).toFixed(1) + 'km';
}

/** 价格：数据库存的是分，0 表示免费送 */
function formatPrice(priceFen) {
  if (priceFen === 0 || priceFen === '0') return '免费';
  const yuan = priceFen / 100;
  return yuan % 1 === 0 ? '' + yuan : yuan.toFixed(2);
}

/** 订单状态 → 列表样式类 */
const STATUS_CLS = {
  pending_confirm: 'st-warn',
  pending_pickup: 'st-info',
  completed: 'st-on',
  cancelled: 'st-off'
};

/** 简单的图片压缩（canvas），返回临时文件路径；maxSide 为压缩后最大边长 */
function compressImage(srcPath, maxSide = 1280) {
  return new Promise((resolve) => {
    wx.getImageInfo({
      src: srcPath,
      success: (info) => {
        let w = info.width, h = info.height;
        if (w > maxSide || h > maxSide) {
          if (w > h) { h = Math.round(h * maxSide / w); w = maxSide; }
          else { w = Math.round(w * maxSide / h); h = maxSide; }
        }
        const ctx = wx.createCanvasContext('compressCanvas');
        ctx.drawImage(srcPath, 0, 0, w, h);
        ctx.draw(false, () => {
          setTimeout(() => {
            wx.canvasToTempFilePath({
              canvasId: 'compressCanvas',
              x: 0, y: 0, width: w, height: h,
              destWidth: w, destHeight: h,
              fileType: 'jpg', quality: 0.7,
              success: (res) => resolve(res.tempFilePath),
              fail: () => resolve(srcPath)
            });
          }, 200);
        });
      },
      fail: () => resolve(srcPath)
    });
  });
}

module.exports = {
  formatTime,
  formatDistance,
  formatPrice,
  compressImage,
  STATUS_CLS
};
