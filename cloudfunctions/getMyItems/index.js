// 云函数 getMyItems：获取当前用户发布的所有商品（含各状态）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const openid = cloud.getWXContext().OPENID;
    // 控制台云端测试无用户身份，直接返回空，避免 undefined 导致 SDK 抛错
    if (!openid) {
      console.log('[getMyItems] no openid, return empty (console test)');
      return { code: 0, list: [] };
    }
    const res = await db.collection('items')
      .where({ sellerOpenid: openid })
      .orderBy('createTime', 'desc')
      .get();

    const list = (res.data || []).map(it => ({
      _id: it._id,
      title: it.title,
      price: it.price,
      images: it.images,
      status: it.status,
      category: it.category,
      condition: it.condition,
      fuzzyLocation: it.fuzzyLocation,
      createTime: it.createTime
    }));
    console.log('[getMyItems] openid=', openid, 'count=', list.length);
    return { code: 0, list };
  } catch (e) {
    console.error('[getMyItems] error:', e);
    return { code: -1, msg: (e && e.message) ? e.message : String(e) };
  }
};
