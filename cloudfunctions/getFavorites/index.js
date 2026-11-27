// 云函数 getFavorites：我的收藏列表；传 itemId 时仅返回是否已收藏（供详情页初始化）
// 传 latitude/longitude 时计算每件商品的距离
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
  const openid = cloud.getWXContext().OPENID;
  const { latitude, longitude } = event || {};

  // 仅检查单条是否已收藏
  if (event && event.itemId) {
    const r = await db.collection('favorites').where({ _openid: openid, itemId: event.itemId }).get();
    return { code: 0, favorited: r.data.length > 0 };
  }

  // 全量收藏列表（关联商品信息）
  const res = await db.collection('favorites')
    .where({ _openid: openid })
    .orderBy('createTime', 'desc')
    .get();
  const favs = res.data || [];
  const list = [];
  for (const f of favs) {
    try {
      const r = await db.collection('items').doc(f.itemId).get();
      const it = r.data;
      if (!it) continue;
      const o = {
        _id: it._id,
        title: it.title,
        price: it.price,
        images: it.images,
        condition: it.condition,
        category: it.category,
        status: it.status
      };
      if (latitude != null && longitude != null && it.latitude != null) {
        o.distance = Math.round(distance(latitude, longitude, it.latitude, it.longitude));
      }
      list.push(o);
    } catch (e) { /* 商品已删除，跳过 */ }
  }
  return { code: 0, list };
};
