// 云函数 login：获取 openid，首次登录写入 users 表
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  // 查询是否已存在
  const res = await db.collection('users').where({ _openid: openid }).get();
  if (res.data.length === 0) {
    await db.collection('users').add({
      data: {
        _openid: openid,
        nickName: '',
        avatarUrl: '',
        creditScore: 100,
        geoHash: '',
        status: 0,
        createTime: db.serverDate()
      }
    });
  }
  return { openid };
};
