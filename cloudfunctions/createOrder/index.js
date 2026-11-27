// 云函数 createOrder：买家对商品下单（线下自提模式），状态 pending_confirm
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  try {
    const openid = cloud.getWXContext().OPENID;
    const itemId = event && event.itemId;
    if (!openid) return { code: -1, msg: '请先登录' };
    if (!itemId) return { code: -1, msg: '参数错误' };

    // 1. 取商品
    let item;
    try {
      item = (await db.collection('items').doc(itemId).get()).data;
    } catch (e) {
      return { code: -1, msg: '商品不存在' };
    }
    if (!item) return { code: -1, msg: '商品不存在' };
    if (item.status !== 'on_sale') return { code: -1, msg: '商品已下架或已售出' };
    if (item.sellerOpenid === openid) return { code: -1, msg: '不能购买自己的商品' };

    // 2. 防重复：同一商品同一买家已有进行中订单
    const dup = await db.collection('orders').where({
      itemId,
      buyerOpenid: openid,
      status: _.in(['pending_confirm', 'pending_pickup'])
    }).get();
    if (dup.data && dup.data.length) {
      return { code: -2, msg: '你已预约该商品，请在订单中查看', orderId: dup.data[0]._id };
    }

    // 3. 买卖双方信息（冗余到订单，列表展示不用再查）
    const [sellerRes, buyerRes] = await Promise.all([
      db.collection('users').where({ _openid: item.sellerOpenid }).get(),
      db.collection('users').where({ _openid: openid }).get()
    ]);
    const seller = sellerRes.data && sellerRes.data[0];
    const buyer = buyerRes.data && buyerRes.data[0];

    const orderNo = 'OD' + Date.now() + Math.floor(Math.random() * 1000);
    const now = db.serverDate();
    const res = await db.collection('orders').add({
      data: {
        _openid: openid,
        orderNo,
        itemId,
        itemTitle: item.title,
        itemCover: (item.images && item.images[0]) || '',
        amount: item.price || 0,
        sellerOpenid: item.sellerOpenid,
        sellerName: (seller && seller.nickName) || '闲置用户',
        sellerAvatar: (seller && seller.avatarUrl) || '',
        buyerOpenid: openid,
        buyerName: (buyer && buyer.nickName) || '闲置用户',
        buyerAvatar: (buyer && buyer.avatarUrl) || '',
        status: 'pending_confirm',
        type: 'offline',
        reviewed: false,
        createTime: now,
        updateTime: now
      }
    });
    console.log('[createOrder] created', res._id);
    return { code: 0, orderId: res._id };
  } catch (e) {
    console.error('[createOrder] error:', e);
    return { code: -1, msg: (e && e.message) ? e.message : '下单失败' };
  }
};
