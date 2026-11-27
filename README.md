# 邻里闲置 · 二手交易小程序

一个面向 **3 公里近距离** 的二手闲置交易微信小程序，让闲置物品在邻里之间高效流转。单人项目（OPC），采用 **微信原生小程序 + 云开发**（云函数 / 云数据库 / 云存储）。

> 交易模式：当前为 **线下自提**（买卖双方当面验货交付），平台不担保资金。微信担保支付（Mode B）已预留接口，待主体资质就绪后可启用。

## 功能清单

### 买家侧
- 首页：定位后展示附近 3km 内的商品瀑布流，支持关键词搜索、下拉刷新、上拉加载
- 商品详情：图文、价格、距离、模糊位置、卖家信息、收藏
- 预约自提：向卖家发起线下自提预约
- 我买到的 / 我卖出的：订单状态流转（待确认 → 待自提 → 已完成 / 已取消）
- 交易完成后买家可评价卖家
- 消息：订单动态聚合（IM 实时聊天为后续规划）
- 我的收藏

### 卖家侧
- 发布闲置：选图（自动压缩）、标题描述、分类、成色、价格、位置
- 我的发布：上架 / 下架 / 删除
- 确认 / 拒绝预约，确认完成交易（双方信用分各 +1）

### 个人中心
- 自定义头像（`chooseAvatar`）和昵称（`input type="nickname"`）
- 我的收益：累计收益、本月收益、成交笔数、收益明细
- 信用分展示
- 设置：清缓存、关于、用户协议 / 隐私政策

## 技术栈

- **前端**：微信原生小程序（WXML / WXSS / JS），无第三方 UI 框架
- **后端**：微信云开发
  - 云函数：`wx-server-sdk ~2.6.3`
  - 云数据库：集合见下
  - 云存储：商品图、头像
- **位置**：`wx.getLocation` 取经纬度，云函数端算距离；精确坐标仅存服务端，前端只拿距离 + 模糊位置（隐私保护）

## 目录结构

```
二手商品回收/
├── miniprogram/              # 小程序前端
│   ├── app.js / app.json / app.wxss
│   ├── config/index.js       # 云环境 ID 等配置
│   ├── pages/                # 13 个页面
│   │   ├── index/            # 首页（附近商品列表）
│   │   ├── publish/          # 发布闲置
│   │   ├── detail/           # 商品详情
│   │   ├── message/          # 订单动态
│   │   ├── mine/             # 我的
│   │   ├── profile/          # 编辑资料（头像/昵称）
│   │   ├── earnings/         # 我的收益
│   │   ├── orders/           # 订单列表（买/卖）
│   │   ├── review/           # 评价
│   │   ├── my-publish/       # 我的发布
│   │   ├── my-favorites/     # 我的收藏
│   │   ├── setting/          # 设置
│   │   └── agreement/        # 用户协议 / 隐私政策
│   ├── components/item-card/ # 商品卡片组件
│   └── utils/                # auth / util / lbs
├── cloudfunctions/           # 云函数（见下表）
├── project.config.json       # 小程序项目配置（含 appid）
└── .gitignore
```

## 云函数

| 云函数 | 作用 |
| --- | --- |
| `login` | 获取 openid，建/查 users 记录 |
| `initDB` | 初始化数据库集合 |
| `getItems` | 附近商品列表（距离排序、分页、搜索） |
| `getItem` | 商品详情（实时查卖家信息，脱敏坐标） |
| `publishItem` | 发布商品（含内容安全审核） |
| `updateUserProfile` | 同步昵称/头像到 users 表 |
| `getMyItems` | 我发布的商品 |
| `manageItem` | 上架 / 下架 / 删除 |
| `getFavorites` | 我的收藏 / 是否已收藏 |
| `toggleFavorite` | 收藏 / 取消收藏 |
| `createOrder` | 买家下单（预约自提） |
| `getOrders` | 按买家/卖家拉订单列表 |
| `manageOrder` | 确认 / 拒绝 / 取消 / 完成（含信用分 +1） |
| `submitReview` | 提交评价 |
| `getEarnings` | 卖家收益统计与明细 |
| `payOrder` | 微信担保支付（**预留，未启用**） |

## 数据库集合

`users` / `items` / `orders` / `conversations` / `messages` / `reviews` / `favorites` / `reports`

> 关键字段：items 存 `latitude`/`longitude` 但列表与详情接口返回前会删除，前端不可见精确坐标。

## 本地开发

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)，导入本项目
2. 在 `miniprogram/config/index.js` 中填入你的云开发环境 ID（`envId`）
3. 开通云开发，右键 `cloudfunctions/initDB` → 上传并部署，初始化集合
4. 逐个上传部署其余云函数（右键 → 上传并部署：云端安装依赖）
5. 编译预览

## 订单状态机

```
pending_confirm（待确认）
  ├─ 卖家确认 → pending_pickup（待自提），商品 status→reserved（首页下架）
  │     └─ 任一方完成 → completed，商品 status→sold，双方信用分各+1，买方可评价
  └─ 买家取消 / 卖家拒绝 → cancelled，商品恢复 on_sale
```

## 上线前待办

- [ ] 填写 mp 后台《用户隐私保护指引》
- [ ] 选择二手交易类目（个人主体可能受限）
- [ ] 体验版全流程自测
- [ ] C 批：IM 实时聊天（腾讯云 IM TIM），替换「聊一聊」与消息 tab
- [ ] Mode B 微信担保支付：需营业执照 / 个体工商户主体后启用 `payOrder`

## 说明

头像、商品图均通过 `wx.cloud.uploadFile` 上传云存储拿 fileID 再入库，不存临时路径（临时路径会失效）。
