// 云函数 getEarnings：统计卖家已完成（completed）订单的收益
// 返回：累计收益、本月收益、成交笔数、本月笔数、最近 20 条收益明细
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const PAGE_SIZE = 100;

exports.main = async (event, context) => {
  try {
    const openid = cloud.getWXContext().OPENID;
    if (!openid) {
      return { code: 0, totalEarnings: 0, monthEarnings: 0, orderCount: 0, monthCount: 0, list: [] };
    }

    // 分页拉取该卖家所有已完成订单（单次最多 100，循环拉全）
    const all = [];
    let skip = 0;
    while (skip < 5000) {
      const res = await db.collection('orders')
        .where({ sellerOpenid: openid, status: 'completed' })
        .orderBy('updateTime', 'desc')
        .skip(skip)
        .limit(PAGE_SIZE)
        .get();
      all.push(...res.data);
      if (res.data.length < PAGE_SIZE) break;
      skip += PAGE_SIZE;
    }

    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    let totalEarnings = 0;
    let monthEarnings = 0;
    let monthCount = 0;
    all.forEach(o => {
      totalEarnings += Number(o.amount) || 0;
      const t = o.updateTime ? new Date(o.updateTime) : null;
      if (t && t.getFullYear() === y && t.getMonth() === m) {
        monthEarnings += Number(o.amount) || 0;
        monthCount++;
      }
    });

    // 明细只返回最近 20 条，避免一次返回过多
    const list = all.slice(0, 20).map(o => ({
      _id: o._id,
      itemId: o.itemId,
      itemTitle: o.itemTitle || '商品',
      itemCover: o.itemCover || '',
      amount: Number(o.amount) || 0,
      buyerName: o.buyerName || '',
      updateTime: o.updateTime
    }));

    return {
      code: 0,
      totalEarnings,
      monthEarnings,
      orderCount: all.length,
      monthCount,
      list
    };
  } catch (e) {
    console.error('[getEarnings] error:', e);
    return { code: -1, msg: (e && e.message) ? e.message : '加载失败' };
  }
};
