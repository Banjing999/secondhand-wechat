// 云函数 payOrder：微信支付担保交易 - 预留（默认未启用）
//
// 启用前提：
//   1. 小程序主体为「企业」或「个体工商户」（个人主体无法开通微信支付）；
//   2. 已开通微信支付商户号，并在「云开发控制台 -> 设置 -> 全局设置 -> 微信支付」中绑定商户号；
//   3. 新建支付回调云函数 payCallback，用于接收支付结果通知更新订单状态。
//
// 启用步骤：取消下方注释并补充商户号配置，同时在前端 detail/publish 对接下单流程。

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event, context) => {
  // 默认返回未开通提示，前端据此引导用户走线下自提模式
  return {
    code: -1,
    msg: '微信支付暂未开通（需企业/个体工商户主体），当前仅支持线下自提交易。主体确认后可启用本云函数。',
    enabled: false
  };

  /*
  // ===== 启用后示例代码 =====
  const { itemId, amount } = event;
  const wxContext = cloud.getWXContext();
  const outTradeNo = 'LL' + Date.now() + Math.floor(Math.random() * 1000);

  const res = await cloud.cloudPay.unifiedOrder({
    body: '邻里闲置-商品交易',
    outTradeNo,
    spbillCreateIp: '127.0.0.1',
    // subMchId: '你的云开发支付商户号', // 在云开发控制台获取
    totalFee: Number(amount), // 单位：分
    envId: cloud.DYNAMIC_CURRENT_ENV,
    functionName: 'payCallback' // 支付结果回调云函数
  });

  // TODO：在此写入 orders 表，status = 'paid_pending_pickup'，锁定商品
  return { code: 0, payment: res.payment, outTradeNo };
  */
};
