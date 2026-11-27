// 云函数 submitReview：订单完成后买家评价卖家，写 reviews 集合，好评卖家信用 +1
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  try {
    const openid = cloud.getWXContext().OPENID;
    const { orderId, rating, content } = event || {};
    if (!openid) return { code: -1, msg: '请先登录' };
    if (!orderId) return { code: -1, msg: '参数错误' };
    const r = parseInt(rating, 10);
    if (!(r >= 1 && r <= 5)) return { code: -1, msg: '请选择评分' };

    let order;
    try {
      order = (await db.collection('orders').doc(orderId).get()).data;
    } catch (e) {
      return { code: -1, msg: '订单不存在' };
    }
    if (!order) return { code: -1, msg: '订单不存在' };
    if (order.buyerOpenid !== openid) return { code: -3, msg: '只有买家能评价' };
    if (order.status !== 'completed') return { code: -1, msg: '订单完成后才能评价' };
    if (order.reviewed) return { code: -1, msg: '已评价过啦' };

    const now = db.serverDate();
    await db.collection('reviews').add({
      data: {
        _openid: openid,
        orderId,
        itemId: order.itemId,
        sellerOpenid: order.sellerOpenid,
        reviewerOpenid: openid,
        reviewerName: order.buyerName || '闲置用户',
        reviewerAvatar: order.buyerAvatar || '',
        rating: r,
        content: String(content || '').slice(0, 200),
        createTime: now
      }
    });
    await db.collection('orders').doc(orderId).update({ data: { reviewed: true, updateTime: now } });

    if (r >= 4) {
      try { await db.collection('users').where({ _openid: order.sellerOpenid }).update({ data: { creditScore: _.inc(1) } }); } catch (e) {}
    }
    return { code: 0 };
  } catch (e) {
    console.error('[submitReview] error:', e);
    return { code: -1, msg: (e && e.message) ? e.message : '评价失败' };
  }
};
