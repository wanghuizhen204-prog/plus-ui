import request from '@/utils/request'

// 获取历史K线数据
export function getKlineHistory(params) {
  return request({
    url: '/binance/kline/history',
    method: 'get',
    params: params
  })
}

// 获取最新一根K线
export function getLatestKline(symbol, interval) {
  return request({
    url: '/binance/kline/latest',
    method: 'get',
    params: { symbol, interval }
  })
}

// 获取支持的周期列表
export function getIntervals() {
  return request({
    url: '/binance/kline/intervals',
    method: 'get'
  })
}