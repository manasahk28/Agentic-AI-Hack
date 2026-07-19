/**
 * Format date to human-readable relative time
 * @param {String|Date} dateString - Date to format
 * @returns {String} Formatted date string
 */
export function formatDate(dateString) {
  if (!dateString) return 'Never'

  const date = new Date(dateString)
  const now = new Date()
  const secondsAgo = Math.floor((now - date) / 1000)

  if (secondsAgo < 60) return 'Just now'

  const minutesAgo = Math.floor(secondsAgo / 60)
  if (minutesAgo < 60) return `${minutesAgo}m ago`

  const hoursAgo = Math.floor(minutesAgo / 60)
  if (hoursAgo < 24) return `${hoursAgo}h ago`

  const daysAgo = Math.floor(hoursAgo / 24)
  if (daysAgo < 30) return `${daysAgo}d ago`

  const monthsAgo = Math.floor(daysAgo / 30)
  if (monthsAgo < 12) return `${monthsAgo}mo ago`

  const yearsAgo = Math.floor(monthsAgo / 12)
  return `${yearsAgo}y ago`
}

/**
 * Format severity number to label and color
 * @param {Number} num - Severity level (1-5)
 * @returns {Object} { label, color }
 */
export function formatSeverity(num) {
  const levels = {
    1: { label: 'Low', color: '#22C55E' },
    2: { label: 'Medium', color: '#84CC16' },
    3: { label: 'High', color: '#EAB308' },
    4: { label: 'Very High', color: '#F97316' },
    5: { label: 'Critical', color: '#EF4444' },
  }

  return levels[num] || levels[1]
}

/**
 * Get hex color for severity level
 * @param {Number} num - Severity level (1-5)
 * @returns {String} Hex color code
 */
export function severityColor(num) {
  const colors = {
    1: '#22C55E',
    2: '#84CC16',
    3: '#EAB308',
    4: '#F97316',
    5: '#EF4444',
  }

  return colors[num] || colors[1]
}

/**
 * Format number to human-readable format
 * @param {Number} num - Number to format
 * @returns {String} Formatted number
 */
export function formatNumber(num) {
  if (!num && num !== 0) return '0'

  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M'
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K'
  }
  return num.toString()
}

/**
 * Format percentage
 * @param {Number} num - Number between 0-1
 * @returns {String} Formatted percentage
 */
export function formatPercent(num) {
  return `${(num * 100).toFixed(0)}%`
}
