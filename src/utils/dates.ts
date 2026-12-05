// Expiry dates are stored as "YYYY-MM-DD" strings so they never shift with time zones.

export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export function formatDate(iso: string): string {
  return fromISODate(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  })
}

// Whole days from today until the expiry date (negative = already expired)
export function daysUntil(iso: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = fromISODate(iso)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export type ExpiryStatus = "expired" | "soon" | "ok"

export function getExpiryStatus(iso: string): ExpiryStatus {
  const days = daysUntil(iso)
  if (days < 0) return "expired"
  if (days <= 30) return "soon"
  return "ok"
}

export function describeExpiry(iso: string): string {
  const days = daysUntil(iso)
  if (days < 0) {
    const n = Math.abs(days)
    return `Expired ${n} day${n === 1 ? "" : "s"} ago`
  }
  if (days === 0) return "Expires today"
  if (days === 1) return "Expires tomorrow"
  return `Expires in ${days} days`
}