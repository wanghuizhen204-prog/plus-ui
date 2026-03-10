{
  path: '/binance',
  component: Layout,
  hidden: false,
  permissions: ['binance:kline:list'],
  children: [
    {
      path: 'kline',
      component: () => import('@/views/binance/kline/index.vue'),
      name: 'BinanceKline',
      meta: { title: '币安K线图', icon: 'chart', affix: false }
    }
  ]
}