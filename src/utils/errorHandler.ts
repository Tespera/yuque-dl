/**
 * 统一错误处理工具
 */

export interface ErrorContext {
  operation: string
  details?: Record<string, unknown>
}

/**
 * 标准化错误信息
 */
export function normalizeErrorMessage(error: unknown, context?: ErrorContext): string {
  const baseMessage = error instanceof Error ? error.message : String(error)
  
  if (!baseMessage) {
    return context ? `${context.operation}时发生未知错误` : '发生未知错误'
  }
  
  if (context) {
    return `${context.operation}失败: ${baseMessage}`
  }
  
  return baseMessage
}

/**
 * 检查是否为网络错误
 */
export function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  
  const networkErrorPatterns = [
    'getaddrinfo ENOTFOUND',
    'read ECONNRESET',
    'Client network socket disconnected before secure TLS connection was established',
    'ECONNREFUSED',
    'ETIMEDOUT'
  ]
  
  return networkErrorPatterns.some(pattern => 
    error.message.includes(pattern)
  )
}

/**
 * 检查是否为HTTP错误
 */
export function isHttpError(error: unknown): boolean {
  return error && 
    typeof error === 'object' && 
    'response' in error && 
    error.response && 
    typeof error.response === 'object' && 
    'status' in error.response
}

/**
 * 获取HTTP错误信息
 */
export function getHttpErrorMessage(error: unknown): string | null {
  if (!isHttpError(error)) return null
  
  const httpError = error as { response: { status: number; statusText?: string } }
  const status = httpError.response.status
  const statusText = httpError.response.statusText || ''
  
  switch (status) {
    case 401:
      return '认证失败，请检查token是否正确'
    case 403:
      return '访问被拒绝，请检查是否有权限访问该资源'
    case 404:
      return '资源不存在或已被删除'
    case 429:
      return '请求过于频繁，请稍后重试'
    case 500:
      return '服务器内部错误'
    default:
      if (status >= 500) {
        return `服务器错误 (${status}): ${statusText}`
      }
      return `HTTP错误 (${status}): ${statusText}`
  }
}

/**
 * 处理网络错误
 */
export function handleNetworkError(error: unknown, context?: ErrorContext): string {
  const baseMessage = normalizeErrorMessage(error, context)
  
  if (isNetworkError(error)) {
    return `${baseMessage}\n请检查网络连接(是否正常联网/是否开启了代理软件)`
  }
  
  return baseMessage
}

/**
 * 处理HTTP错误
 */
export function handleHttpError(error: unknown, context?: ErrorContext): string {
  const baseMessage = normalizeErrorMessage(error, context)
  
  if (isHttpError(error)) {
    const httpMessage = getHttpErrorMessage(error)
    if (httpMessage) {
      return httpMessage
    }
  }
  
  return baseMessage
}