// 云函数 getOrders：按角色(买家/卖家)拉取订单列表
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const STATUS_TEXT = {
  pending_confirm: '待确认',
  pending_pickup: '待自提',
  completed: '已完成',
  cancelled: '已取消'
};

exports.main = async (event, context) => {
  try {
    const openid = cloud.getWXContext().OPENID;
    if (!openid) return { code: 0, list: [] };
    const role = (event && event.role) || 'buy';
    const where = role === 'sell' ? { sellerOpenid: openid } : { buyerOpenid: openid };
    const res = await db.collection('orders').where(where).orderBy('updateTime', 'desc').get();

    const list = (res.data || []).map(o => {
      const isBuy = role === 'buy';
      return {
        _id: o._id,
        orderNo: o.orderNo,
        itemId: o.itemId,
        itemTitle: o.itemTitle,
        itemCover: o.itemCover,
        amount: o.amount,
        status: o.status,
        statusText: STATUS_TEXT[o.status] || o.status,
        reviewed: !!o.reviewed,
        isBuyer: isBuy,
        name: isBuy ? (o.sellerName || '闲置用户') : (o.buyerName || '闲置用户'),
        avatar: isBuy ? (o.sellerAvatar || '') : (o.buyerAvatar || ''),
        createTime: o.createTime,
        updateTime: o.updateTime
      };
    });
    return { code: 0, list };
  } catch (e) {
    console.error('[getOrders] error:', e);
    return { code: -1, msg: (e && e.message) ? e.message : '加载失败' };
  }
};
