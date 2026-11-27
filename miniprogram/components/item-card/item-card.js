// 商品卡片组件
const util = require('../../utils/util.js');

Component({
  properties: {
    item: { type: Object, value: {} }
  },
  data: {
    priceText: '',
    distanceText: '',
    cover: ''
  },
  observers: {
    'item': function (item) {
      if (!item) return;
      this.setData({
        priceText: util.formatPrice(item.price),
        distanceText: util.formatDistance(item.distance),
        cover: (item.images && item.images[0]) || ''
      });
    }
  },
  methods: {
    onTap() {
      const id = this.data.item._id;
      if (id) {
        wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
      }
    }
  }
});
