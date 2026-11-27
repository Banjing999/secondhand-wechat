// 云函数 getItems：LBS 商品列表（按距离排序 + 范围/关键词筛选 + 分页）
// 隐私：返回结果中已去除 latitude / longitude，前端只拿到 distance + 模糊位置
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

// Haversine 公式计算两点间距离（米）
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
  const { latitude, longitude, range, keyword, page, pageSize } = event;
  const pg = Number(page) || 0;
  const ps = Number(pageSize) || 10;

  // 取在售商品（云函数管理员权限可读全部）
  const res = await db.collection('items')
    .where({ status: 'on_sale' })
    .orderBy('createTime', 'desc')
    .limit(500)
    .get();

  let list = res.data;

  // 计算距离 + 范围过滤
  if (latitude != null && longitude != null) {
    list = list
      .map(it => Object.assign({}, it, { distance: Math.round(distance(latitude, longitude, it.latitude, it.longitude)) }))
      .filter(it => range ? it.distance <= Number(range) : true)
      .sort((a, b) => a.distance - b.distance);
  } else {
    list = list.map(it => Object.assign({}, it, { distance: null }));
  }

  // 关键词过滤（标题 + 描述）
  if (keyword) {
    const k = String(keyword).toLowerCase();
    list = list.filter(it =>
      (it.title || '').toLowerCase().includes(k) ||
      (it.desc || '').toLowerCase().includes(k)
    );
  }

  const total = list.length;

  // 分页
  const start = pg * ps;
  const pageList = list.slice(start, start + ps).map(it => {
    const safe = Object.assign({}, it);
    delete safe.latitude;   // 不暴露精确坐标
    delete safe.longitude;
    delete safe._openid;    // 卖家 openid 不暴露给列表
    return safe;
  });

  return { list: pageList, total };
};
