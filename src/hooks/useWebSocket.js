import { ref } from 'vue'

/**
 * WebSocket 连接工具
 * @param {string} url - WebSocket URL
 * @param {Function} onMessage - 消息处理函数
 * @param {Function} onOpen - 连接成功回调
 * @param {Function} onClose - 连接关闭回调
 * @param {Function} onError - 连接错误回调
 * @returns {Object} WebSocket 连接对象
 */
export function useWebSocket(url, onMessage, onOpen, onClose, onError) {
  const ws = ref(null)
  const isConnected = ref(false)
  const connectionStatus = ref('未连接')

  function connect() {
    if (ws.value && ws.value.readyState === WebSocket.OPEN) {
      return
    }

    try {
      ws.value = new WebSocket(url)
      
      ws.value.onopen = () => {
        isConnected.value = true
        connectionStatus.value = '已连接'
        if (onOpen) onOpen()
      }
      
      ws.value.onmessage = (event) => {
        if (onMessage) onMessage(event)
      }
      
      ws.value.onclose = () => {
        isConnected.value = false
        connectionStatus.value = '已断开'
        if (onClose) onClose()
      }
      
      ws.value.onerror = (error) => {
        connectionStatus.value = '连接错误'
        if (onError) onError(error)
      }
    } catch (err) {
      connectionStatus.value = '连接失败'
      if (onError) onError(err)
    }
  }

  function disconnect() {
    if (ws.value) {
      ws.value.close()
      ws.value = null
    }
  }

  function send(data) {
    if (ws.value && ws.value.readyState === WebSocket.OPEN) {
      ws.value.send(JSON.stringify(data))
    }
  }

  return {
    ws,
    isConnected,
    connectionStatus,
    connect,
    disconnect,
    send
  }
}