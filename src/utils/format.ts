export function stripHtml(html: string): string {
  if (!html.includes('<')) return html

  const doc = new DOMParser().parseFromString(html, 'text/html')
  return doc.body.textContent ?? ''
}

export function truncate(text: string, maxLength: number): string {
  const trimmed = text.trim()
  if (trimmed.length <= maxLength) return trimmed
  return `${trimmed.slice(0, maxLength)}…`
}

export function formatRelativeShort(dateString: string): string {
  const date = new Date(dateString)
  const diffMs = Date.now() - date.getTime()
  const diffSeconds = Math.max(0, Math.round(diffMs / 1000))

  if (diffSeconds < 60) return 'now'

  const diffMinutes = Math.round(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes}m`

  const diffHours = Math.round(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h`

  const diffDays = Math.round(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d`

  const diffWeeks = Math.round(diffDays / 7)
  if (diffDays < 30) return `${diffWeeks}w`

  const diffMonths = Math.round(diffDays / 30)
  if (diffDays < 365) return `${diffMonths}mo`

  const diffYears = Math.round(diffDays / 365)
  return `${diffYears}y`
}

export function formatRelativeLong(dateString: string): string {
  const date = new Date(dateString)
  const diffMs = Date.now() - date.getTime()
  const diffSeconds = Math.max(0, Math.round(diffMs / 1000))

  if (diffSeconds < 60) return 'Edited just now'

  const diffMinutes = Math.round(diffSeconds / 60)
  if (diffMinutes < 60) return `Edited ${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`

  const diffHours = Math.round(diffMinutes / 60)
  if (diffHours < 24) return `Edited ${diffHours} hour${diffHours === 1 ? '' : 's'} ago`

  const diffDays = Math.round(diffHours / 24)
  if (diffDays < 7) return `Edited ${diffDays} day${diffDays === 1 ? '' : 's'} ago`

  const diffWeeks = Math.round(diffDays / 7)
  if (diffDays < 30) return `Edited ${diffWeeks} week${diffWeeks === 1 ? '' : 's'} ago`

  return `Edited on ${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
}
