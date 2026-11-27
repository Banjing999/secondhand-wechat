// 云函数 initDB：初始化数据库集合（首次部署后运行一次）
// 在开发者工具中：右键 initDB -> 上传并部署 -> 云端测试或本地调试运行一次
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const COLLECTIONS = ['users', 'items', 'orders', 'conversations', 'messages', 'reviews', 'favorites', 'reports'];

exports.main = async (event, context) => {
  const results = [];
  for (const name of COLLECTIONS) {
    try {
      await db.createCollection(name);
      results.push({ name, ok: true });
    } catch (e) {
      // 集合已存在会报错，忽略
      results.push({ name, ok: false, err: e.errMsg || e.message });
    }
  }
  // 给 items 建常用索引（可选，失败不影响）
  try {
    await db.collection('items').createIndex({
      name: 'idx_status_time',
      unique: false,
      keys: { status: 1, createTime: -1 }
    });
  } catch (e) { /* ignore */ }

  return { ok: true, results };
};
