// 云函数 toggleFavorite：收藏/取消收藏切换
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID;
  const { itemId } = event || {};
  if (!itemId) return { code: -1, msg: '参数不完整' };

  const res = await db.collection('favorites').where({ _openid: openid, itemId }).get();
  let favorited;
  if (res.data.length > 0) {
    await db.collection('favorites').doc(res.data[0]._id).remove();
    favorited = false;
  } else {
    await db.collection('favorites').add({
      data: { _openid: openid, itemId, createTime: db.serverDate() }
    });
    favorited = true;
  }
  return { code: 0, favorited };
};
