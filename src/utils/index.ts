import randUserAgentLib from 'rand-user-agent'

/** 随机生成UA */
export function randUserAgent({ browser = 'chrome', os = 'mac os', device = 'desktop' }) {
  const normalizedDevice = device.toLowerCase()
  const normalizedBrowser = browser.toLowerCase()
  const normalizedOs = os.toLowerCase()
  
  // 预定义需要排除的字符串模式，避免在循环中重复创建
  const chromeExclusions = ['Chrome-Lighthouse', 'Gener8', 'HeadlessChrome', 'SMTBot']
  const safariExclusions = ['Applebot']
  
  let UA = randUserAgentLib(normalizedDevice, normalizedBrowser, normalizedOs)
  let attempts = 0
  const maxAttempts = 10 // 防止无限循环

  if (normalizedBrowser === 'chrome') {
    while (attempts < maxAttempts && chromeExclusions.some(exclusion => UA.includes(exclusion))) {
      UA = randUserAgentLib(normalizedDevice, normalizedBrowser, normalizedOs)
      attempts++
    }
  } else if (normalizedBrowser === 'safari') {
    while (attempts < maxAttempts && safariExclusions.some(exclusion => UA.includes(exclusion))) {
      UA = randUserAgentLib(normalizedDevice, normalizedBrowser, normalizedOs)
      attempts++
    }
  }
  
  return UA
}

/**
 * 获取md中的img url
 */
export function getMarkdownImageList(mdStr: string): string[] {
  if (!mdStr) return []
  
  const mdImgReg = /!\[(.*?)\]\((.*?)\)/g
  const matches = mdStr.match(mdImgReg)
  if (!matches) return []
  
  const httpUrlPattern = /^https?:\/\//
  
  return matches
    .map((match) => {
      // 直接提取URL部分，避免重复正则匹配
      const urlMatch = match.match(/!\[.*?\]\((.*?)\)/)
      return urlMatch ? urlMatch[1] : ''
    })
    .filter((url) => url && httpUrlPattern.test(url))
}

export function removeEmojis(dirName: string) {
  return dirName.replace(/[\ud800-\udbff][\udc00-\udfff]/g, '')
}

export function isValidUrl(url: string): boolean {
  if (typeof URL.canParse === 'function') {
    return URL.canParse(url)
  }
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

function pad(num: number) {
  return num.toString().padStart(2, '0')
}

export function formateDate(d: string) {
  const date = new Date(d)
  if (isNaN(date.getTime())) return ''
  // 使用UTC时间避免时区差异
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() + 1
  const day = date.getUTCDate()
  const hour = date.getUTCHours()
  const minute = date.getUTCMinutes()
  const second = date.getUTCSeconds()
  return `${year}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)}:${pad(second)}`
}

export function isValidDate(date: Date) {
  return date instanceof Date && !isNaN(date.getTime())
}

export * from './log'
export * from './ProgressBar'
export * from './errorHandler'
export * from './memoryOptimizer'
