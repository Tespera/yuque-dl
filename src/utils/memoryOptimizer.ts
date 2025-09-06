/**
 * 内存优化工具
 */

/**
 * 分批处理数组，避免一次性处理大量数据导致内存溢出
 */
export async function processBatch<T, R>(
  items: T[],
  batchSize: number,
  processor: (batch: T[]) => Promise<R[]>,
  onProgress?: (processed: number, total: number) => void
): Promise<R[]> {
  const results: R[] = []
  const total = items.length
  
  for (let i = 0; i < total; i += batchSize) {
    const batch = items.slice(i, i + batchSize)
    const batchResults = await processor(batch)
    results.push(...batchResults)
    
    if (onProgress) {
      onProgress(Math.min(i + batchSize, total), total)
    }
    
    // 强制垃圾回收（如果可用）
    if (global.gc && i % (batchSize * 5) === 0) {
      global.gc()
    }
  }
  
  return results
}

/**
 * 流式处理大文件，避免将整个文件加载到内存
 */
export async function processStream<T>(
  stream: NodeJS.ReadableStream,
  processor: (chunk: Buffer) => T[],
  onProgress?: (processed: number) => void
): Promise<T[]> {
  const results: T[] = []
  let processedBytes = 0
  
  return new Promise((resolve, reject) => {
    stream.on('data', (chunk: Buffer) => {
      try {
        const chunkResults = processor(chunk)
        results.push(...chunkResults)
        processedBytes += chunk.length
        
        if (onProgress) {
          onProgress(processedBytes)
        }
      } catch (error) {
        reject(error)
      }
    })
    
    stream.on('end', () => {
      resolve(results)
    })
    
    stream.on('error', reject)
  })
}

/**
 * 内存使用监控
 */
export class MemoryMonitor {
  private initialMemory: NodeJS.MemoryUsage
  private maxMemory: NodeJS.MemoryUsage
  private checkInterval?: NodeJS.Timeout
  
  constructor() {
    this.initialMemory = process.memoryUsage()
    this.maxMemory = { ...this.initialMemory }
  }
  
  start(intervalMs = 1000) {
    this.checkInterval = setInterval(() => {
      const current = process.memoryUsage()
      
      // 更新最大内存使用
      if (current.heapUsed > this.maxMemory.heapUsed) {
        this.maxMemory = { ...current }
      }
    }, intervalMs)
  }
  
  stop() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval)
      this.checkInterval = undefined
    }
  }
  
  getStats() {
    const current = process.memoryUsage()
    return {
      initial: this.initialMemory,
      current,
      max: this.maxMemory,
      heapUsedIncrease: current.heapUsed - this.initialMemory.heapUsed,
      heapUsedIncreaseMB: Math.round((current.heapUsed - this.initialMemory.heapUsed) / 1024 / 1024 * 100) / 100
    }
  }
  
  logStats() {
    const stats = this.getStats()
    console.log(`内存使用情况:
    初始: ${Math.round(stats.initial.heapUsed / 1024 / 1024)}MB
    当前: ${Math.round(stats.current.heapUsed / 1024 / 1024)}MB
    最大: ${Math.round(stats.max.heapUsed / 1024 / 1024)}MB
    增长: ${stats.heapUsedIncreaseMB}MB`)
  }
}

/**
 * 清理未使用的引用，帮助垃圾回收
 */
export function cleanupReferences(obj: Record<string, unknown>) {
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      delete obj[key]
    }
  }
}

/**
 * 限制并发数量，避免内存过度使用
 */
export async function limitConcurrency<T, R>(
  tasks: T[],
  concurrency: number,
  processor: (task: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = []
  const executing: Promise<void>[] = []
  
  for (const task of tasks) {
    const promise = processor(task).then(result => {
      results.push(result)
    })
    
    executing.push(promise)
    
    if (executing.length >= concurrency) {
      await Promise.race(executing)
      executing.splice(executing.findIndex(p => p === promise), 1)
    }
  }
  
  await Promise.all(executing)
  return results
}