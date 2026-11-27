// 云函数 manageOrder：订单状态流转 + 商品状态联动 + 信用分
// action: confirm(卖家确认) / reject(卖家拒绝) / cancel(买家取消) / complete(任一方确认完成)
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  try {
    const openid = cloud.getWXContext().OPENID;
    const { orderId, action } = event || {};
    if (!openid) return { code: -1, msg: '请先登录' };
    if (!orderId || !action) return { code: -1, msg: '参数错误' };

    let order;
    try {
      order = (await db.collection('orders').doc(orderId).get()).data;
    } catch (e) {
      return { code: -1, msg: '订单不存在' };
    }
    if (!order) return { code: -1, msg: '订单不存在' };

    const isBuyer = order.buyerOpenid === openid;
    const isSeller = order.sellerOpenid === openid;
    if (!isBuyer && !isSeller) return { code: -3, msg: '无权操作' };

    const now = db.serverDate();

    // 卖家确认：pending_confirm -> pending_pickup，商品标记已预约
    if (action === 'confirm') {
      if (!isSeller) return { code: -3, msg: '只有卖家能确认' };
      if (order.status !== 'pending_confirm') return { code: -1, msg: '当前状态不可确认' };
      await db.collection('orders').doc(orderId).update({ data: { status: 'pending_pickup', updateTime: now } });
      try { await db.collection('items').doc(order.itemId).update({ data: { status: 'reserved' } }); } catch (e) {}
      return { code: 0 };
    }

    // 买家取消 / 卖家拒绝：-> cancelled，商品恢复上架
    if (action === 'cancel' || action === 'reject') {
      if (action === 'reject' && !isSeller) return { code: -3, msg: '只有卖家能拒绝' };
      if (action === 'cancel' && !isBuyer) return { code: -3, msg: '只有买家能取消' };
      if (order.status !== 'pending_confirm' && order.status !== 'pending_pickup') return { code: -1, msg: '当前状态不可取消' };
      await db.collection('orders').doc(orderId).update({ data: { status: 'cancelled', updateTime: now } });
      try { await db.collection('items').doc(order.itemId).update({ data: { status: 'on_sale' } }); } catch (e) {}
      return { code: 0 };
    }

    // 确认完成：pending_pickup -> completed，商品已售，双方信用分 +1
    if (action === 'complete') {
      if (order.status !== 'pending_pickup') return { code: -1, msg: '当前状态不可完成' };
      await db.collection('orders').doc(orderId).update({ data: { status: 'completed', updateTime: now } });
      try { await db.collection('items').doc(order.itemId).update({ data: { status: 'sold' } }); } catch (e) {}
      try {
        await Promise.all([
          db.collection('users').where({ _openid: order.buyerOpenid }).update({ data: { creditScore: _.inc(1) } }),
          db.collection('users').where({ _openid: order.sellerOpenid }).update({ data: { creditScore: _.inc(1) } })
        ]);
      } catch (e) {}
      return { code: 0 };
    }

    return { code: -1, msg: '未知操作' };
  } catch (e) {
    console.error('[manageOrder] error:', e);
    return { code: -1, msg: (e && e.message) ? e.message : '操作失败' };
  }
};
