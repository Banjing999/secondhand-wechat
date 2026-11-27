// 全局配置 - 需按实际情况替换
module.exports = {
  // ===== 必填：云开发环境 ID =====
  // 登录微信开发者工具 -> 云开发 -> 开通后获取环境 ID（形如 cloud1-xxxx）
  envId: 'cloud1-d5g53b3a1fbfe8aab',

  // ===== 选填：腾讯位置服务 Key =====
  // 不填也能跑通：距离计算在云函数用经纬度完成，首页仍可显示"X米"。
  // 填了之后可启用"模糊位置文案"（如"XX小区附近"），申请地址：https://lbs.qq.com/
  mapKey: '',

  // 默认展示范围（米）
  defaultRange: 3000,

  // 商品图片最大张数
  maxImages: 9
};
