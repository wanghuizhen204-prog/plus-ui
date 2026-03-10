<template>
  <div class="binance-kline-container">
    <div class="kline-header">
      <h2>币安实时K线图</h2>
      <div class="controls">
        <el-select v-model="symbol" @change="changeSymbol" placeholder="选择交易对">
          <el-option label="BTC/USDT" value="BTCUSDT" />
          <el-option label="ETH/USDT" value="ETHUSDT" />
          <el-option label="CHZ/USDT" value="CHZUSDT" />
        </el-select>
        
        <el-select v-model="interval" @change="changeInterval" placeholder="选择周期">
          <el-option label="1分钟" value="1m" />
          <el-option label="5分钟" value="5m" />
          <el-option label="15分钟" value="15m" />
          <el-option label="1小时" value="1h" />
          <el-option label="4小时" value="4h" />
          <el-option label="1天" value="1d" />
        </el-select>
        
        <el-button @click="connectWebSocket" type="primary">连接实时数据</el-button>
        <el-button @click="disconnectWebSocket" type="danger">断开连接</el-button>
      </div>
    </div>
    
    <div class="kline-chart" ref="chartContainer">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="error" class="error">{{ error }}</div>
      <div v-else class="chart-content">
        <div class="price-info">
          <span class="current-price">当前价格: {{ currentPrice }}</span>
          <span class="price-change" :class="{ up: priceChange > 0, down: priceChange < 0 }">
            {{ priceChange > 0 ? '+' : '' }}{{ priceChange }}%
          </span>
        </div>
        
        <div class="kline-data">
          <table class="kline-table">
            <thead>
              <tr>
                <th>时间</th>
                <th>开盘价</th>
                <th>最高价</th>
                <th>最低价</th>
                <th>收盘价</th>
                <th>成交量</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(kline, index) in klineList" :key="index">
                <td>{{ formatTime(kline.openTime) }}</td>
                <td>{{ kline.open }}</td>
                <td>{{ kline.high }}</td>
                <td>{{ kline.low }}</td>
                <td>{{ kline.close }}</td>
                <td>{{ formatVolume(kline.volume) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
    
    <div class="websocket-status" :class="{ connected: isConnected, disconnected: !isConnected }">
      WebSocket: {{ connectionStatus }}
    </div>
  </div>
</template>

<script setup name="BinanceKline">
import { ref, onMounted, onUnmounted } from 'vue'
import { getKlineHistory, getLatestKline } from '@/api/binance'
import { useWebSocket } from '@/hooks/useWebSocket'
import { ElMessage } from 'element-plus'

// 数据状态
const symbol = ref('CHZUSDT')
const interval = ref('15m')
const klineList = ref([])
const currentPrice = ref('0.0000')
const priceChange = ref(0)
const loading = ref(false)
const error = ref('')
const isConnected = ref(false)
const connectionStatus = ref('未连接')

// WebSocket 连接
const { ws, isConnected, connectionStatus, connect, disconnect } = useWebSocket(
  'ws://localhost:8088/binance-ws',
  handleWebSocketMessage,
  handleWebSocketOpen,
  handleWebSocketClose,
  handleWebSocketError
)

// 生命周期
onMounted(() => {
  loadHistory()
  connectWebSocket()
})

onUnmounted(() => {
  disconnectWebSocket()
})

// 方法
async function loadHistory() {
  loading.value = true
  error.value = ''
  try {
    const response = await getKlineHistory({
      symbol: symbol.value,
      interval: interval.value,
      limit: 50
    })
    klineList.value = response.rows
    if (klineList.value.length > 0) {
      currentPrice.value = klineList.value[0].close
      priceChange.value = 0 // 可以计算变化率
    }
  } catch (err) {
    error.value = '加载数据失败: ' + err.message
    ElMessage.error(error.value)
  } finally {
    loading.value = false
  }
}

async function changeSymbol() {
  loadHistory()
  if (isConnected.value) {
    disconnectWebSocket()
    setTimeout(connectWebSocket, 100)
  }
}

async function changeInterval() {
  loadHistory()
}

function connectWebSocket() {
  connect()
}

function disconnectWebSocket() {
  disconnect()
}

function handleWebSocketMessage(event) {
  const data = JSON.parse(event.data)
  if (data.symbol === symbol.value && data.interval === interval.value) {
    // 将新数据插入到列表顶部
    klineList.value.unshift(data)
    if (klineList.value.length > 50) {
      klineList.value.pop()
    }
    currentPrice.value = data.close
    priceChange.value = 0 // 可以计算变化率
  }
}

function handleWebSocketOpen() {
  ElMessage.success('WebSocket 连接成功')
  // 订阅实时数据
  ws.value?.send(JSON.stringify({
    symbol: symbol.value,
    interval: interval.value
  }))
}

function handleWebSocketClose() {
  ElMessage.warning('WebSocket 连接已断开')
}

function handleWebSocketError(error) {
  ElMessage.error('WebSocket 连接错误: ' + error.message)
}

function formatTime(time) {
  if (!time) return ''
  return new Date(time).toLocaleString()
}

function formatVolume(volume) {
  if (!volume) return '0'
  return Number(volume).toLocaleString()
}
</script>

<style scoped>
.binance-kline-container {
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 15px;
  margin: 20px;
  color: white;
}

.kline-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 2px solid rgba(255, 255, 255, 0.2);
}

.kline-header h2 {
  margin: 0;
  font-size: 24px;
  font-weight: bold;
}

.controls {
  display: flex;
  gap: 10px;
  align-items: center;
}

.kline-chart {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 20px;
  backdrop-filter: blur(10px);
}

.loading {
  text-align: center;
  padding: 40px;
  color: rgba(255, 255, 255, 0.7);
}

.error {
  text-align: center;
  padding: 40px;
  color: #ff6b6b;
}

.price-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 15px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
}

.current-price {
  font-size: 20px;
  font-weight: bold;
}

.price-change {
  font-size: 16px;
  font-weight: bold;
}

.price-change.up {
  color: #51cf66;
}

.price-change.down {
  color: #ff6b6b;
}

.kline-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  overflow: hidden;
}

.kline-table th,
.kline-table td {
  padding: 12px;
  text-align: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.kline-table th {
  background: rgba(255, 255, 255, 0.1);
  font-weight: bold;
  color: rgba(255, 255, 255, 0.9);
}

.kline-table tr:hover {
  background: rgba(255, 255, 255, 0.05);
}

.websocket-status {
  padding: 10px 15px;
  border-radius: 6px;
  text-align: center;
  font-weight: bold;
  margin-top: 20px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.websocket-status.connected {
  background: rgba(81, 207, 102, 0.2);
  color: #51cf66;
  border-color: rgba(81, 207, 102, 0.3);
}

.websocket-status.disconnected {
  background: rgba(255, 107, 107, 0.2);
  color: #ff6b6b;
  border-color: rgba(255, 107, 107, 0.3);
}
</style>