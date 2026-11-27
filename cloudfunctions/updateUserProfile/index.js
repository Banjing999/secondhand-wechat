// 云函数 updateUserProfile：同步用户昵称/头像到 users 表（解决 mine 页 TODO）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID;
  const { nickName, avatarUrl } = event || {};

  const data = {};
  if (typeof nickName === 'string') data.nickName = nickName.slice(0, 30);
  if (typeof avatarUrl === 'string') data.avatarUrl = avatarUrl;

  const res = await db.collection('users').where({ _openid: openid }).get();
  if (res.data.length === 0) {
    await db.collection('users').add({
      data: Object.assign({ _openid: openid, creditScore: 100, status: 0, createTime: db.serverDate() }, data)
    });
  } else {
    await db.collection('users').doc(res.data[0]._id).update({ data });
  }
  return { code: 0 };
};
