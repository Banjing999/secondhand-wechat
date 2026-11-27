// 云函数 getItem：商品详情（含卖家信息 + 距离，去除精确坐标）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

function distance(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

exports.main = async (event, context) => {
  const { id, latitude, longitude } = event;
  if (!id) return { item: null };

  let item;
  try {
    const res = await db.collection('items').doc(id).get();
    item = res.data;
  } catch (e) {
    return { item: null };
  }
  if (!item || item.status !== 'on_sale') return { item: null };

  // 查卖家信息
  let seller = {};
  try {
    const s = await db.collection('users').where({ _openid: item.sellerOpenid }).get();
    if (s.data && s.data[0]) {
      seller = {
        sellerName: s.data[0].nickName || '闲置用户',
        sellerAvatar: s.data[0].avatarUrl || '',
        creditScore: s.data[0].creditScore != null ? s.data[0].creditScore : 100
      };
    }
  } catch (e) { /* ignore */ }

  const safe = Object.assign({}, item, seller);
  delete safe.latitude;
  delete safe.longitude;

  if (latitude != null && longitude != null && item.latitude != null) {
    safe.distance = Math.round(distance(latitude, longitude, item.latitude, item.longitude));
  }

  return { item: safe };
};
