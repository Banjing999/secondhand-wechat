// LBS 工具：geohash 编码（前端发布时把经纬度转成网格字符串存库，避免存精确坐标）

const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';

/**
 * 经纬度 -> geohash 字符串
 * @param {number} lat 纬度
 * @param {number} lon 经度
 * @param {number} precision 精度，7 约等于 150m 网格
 */
function encodeGeohash(lat, lon, precision = 7) {
  let latMin = -90, latMax = 90;
  let lonMin = -180, lonMax = 180;
  let geohash = '';
  let bit = 0, ch = 0;
  let even = true;

  while (geohash.length < precision) {
    if (even) {
      const mid = (lonMin + lonMax) / 2;
      if (lon >= mid) { ch |= (1 << (4 - bit)); lonMin = mid; }
      else { lonMax = mid; }
    } else {
      const mid = (latMin + latMax) / 2;
      if (lat >= mid) { ch |= (1 << (4 - bit)); latMin = mid; }
      else { latMax = mid; }
    }
    even = !even;
    bit++;
    if (bit === 5) {
      geohash += BASE32[ch];
      bit = 0;
      ch = 0;
    }
  }
  return geohash;
}

module.exports = { encodeGeohash };
