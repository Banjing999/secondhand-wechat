// 云函数 publishItem：发布商品（含内容安全审核 + 存库）
// 隐私：商品精确经纬度只存云数据库，列表/详情返回时已在 getItems / getItem 中去除
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';
function encodeGeohash(lat, lon, precision) {
  precision = precision || 7;
  let latMin = -90, latMax = 90, lonMin = -180, lonMax = 180;
  let geohash = '', bit = 0, ch = 0, even = true;
  while (geohash.length < precision) {
    if (even) {
      const mid = (lonMin + lonMax) / 2;
      if (lon >= mid) { ch |= (1 << (4 - bit)); lonMin = mid; } else { lonMax = mid; }
    } else {
      const mid = (latMin + latMax) / 2;
      if (lat >= mid) { ch |= (1 << (4 - bit)); latMin = mid; } else { latMax = mid; }
    }
    even = !even; bit++;
    if (bit === 5) { geohash += BASE32[ch]; bit = 0; ch = 0; }
  }
  return geohash;
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { title, desc, price, category, condition, images, latitude, longitude, locationName } = event;

  // 基本校验
  if (!title || !images || !images.length) return { code: -1, msg: '参数不完整' };
  if (latitude == null || longitude == null) return { code: -1, msg: '缺少位置信息' };

  // ===== 内容安全：文本审核 =====
  try {
    const textCheck = await cloud.openapi.security.msgSecCheck({
      content: (title + ' ' + (desc || '')).slice(0, 500)
    });
    if (textCheck.errCode !== 0) {
      return { code: -2, msg: '内容包含违规信息，请修改后再发布' };
    }
  } catch (e) {
    // 未开通内容安全权限或接口异常时降级放行，避免阻塞发布（上线前请在小程序后台开通内容安全权限）
    console.error('msgSecCheck 异常（已降级放行）：', e.errMsg || e.message);
  }

  // ===== 内容安全：图片审核（前 3 张，容错）=====
  try {
    const checkImgs = images.slice(0, 3);
    for (const fid of checkImgs) {
      const dl = await cloud.downloadFile({ fileID: fid });
      const imgCheck = await cloud.openapi.security.imgSecCheck({
        media: { contentType: 'image/jpeg', value: dl.fileContent }
      });
      if (imgCheck.errCode !== 0) {
        return { code: -2, msg: '图片包含违规内容，请更换后再发布' };
      }
    }
  } catch (e) {
    console.error('imgSecCheck 异常（已降级放行）：', e.errMsg || e.message);
  }

  // ===== 写入数据库 =====
  const addRes = await db.collection('items').add({
    data: {
      _openid: openid,
      sellerOpenid: openid,
      title: String(title).slice(0, 30),
      desc: String(desc || '').slice(0, 500),
      price: Number(price) || 0,
      category: category || '其他',
      condition: condition || '轻微使用',
      images: images,
      latitude: Number(latitude),
      longitude: Number(longitude),
      geoHash: encodeGeohash(Number(latitude), Number(longitude), 7),
      fuzzyLocation: String(locationName || '').slice(0, 30),
      status: 'on_sale',
      createTime: db.serverDate()
    }
  });

  return { code: 0, itemId: addRes._id };
};
