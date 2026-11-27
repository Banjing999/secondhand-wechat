// 云函数 manageItem：管理自己发布的商品（下架/上架/删除），校验归属
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID;
  const { id, action } = event || {};
  if (!id || !action) return { code: -1, msg: '参数不完整' };

  let item;
  try {
    const doc = await db.collection('items').doc(id).get();
    item = doc.data;
  } catch (e) {
    return { code: -1, msg: '商品不存在' };
  }
  if (!item || item.sellerOpenid !== openid) return { code: -3, msg: '无权操作' };

  if (action === 'delete') {
    await db.collection('items').doc(id).remove();
    try { await db.collection('favorites').where({ itemId: id }).remove(); } catch (e) { /* ignore */ }
    return { code: 0 };
  }
  if (action === 'off_shelf') {
    await db.collection('items').doc(id).update({ data: { status: 'off_shelf' } });
    return { code: 0 };
  }
  if (action === 'on_shelf') {
    await db.collection('items').doc(id).update({ data: { status: 'on_sale' } });
    return { code: 0 };
  }
  return { code: -1, msg: '未知操作' };
};
