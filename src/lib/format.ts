import type { CountryCode, RelocationEvidence, SponsorshipEvidence } from '../types'
import { getCountry } from '../data/countries'

export const formatDate = (value?: string) => {
  if (!value) return 'Not set'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

export const formatShortDate = (value?: string) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short' }).format(date)
}

export const relativeDate = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 30) return `${Math.floor(days / 7)}w ago`
  return formatShortDate(value)
}

export const countryLabel = (code: CountryCode) => `${getCountry(code).flag} ${getCountry(code).name}`

export const salaryLabel = (job: { salary?: { min?: number; max?: number; currency?: string; period?: string } }) => {
  if (!job.salary || (!job.salary.min && !job.salary.max)) return 'Pay in posting'
  const { min, max, currency, period } = job.salary
  const money = (value: number) => new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 }).format(value)
  const range = min && max && min !== max ? `${money(min)}–${money(max)}` : money(min || max || 0)
  return `${currency ? `${currency} ` : ''}${range}${period ? ` / ${period}` : ''}`
}

export const checkVisaSalaryThreshold = (job: { country: CountryCode; salary?: { min?: number; max?: number; currency?: string; period?: string } }) => {
  if (!job.salary) return null
  const rawNum = job.salary.max || job.salary.min
  if (!rawNum) return null
  const num = typeof rawNum === 'string' ? Number.parseFloat(rawNum) : rawNum
  if (Number.isNaN(num) || num <= 0) return null

  let annual = num
  if (job.salary.period === 'hour' || job.salary.period === 'hourly') annual = num * 37.5 * 52
  if (job.salary.period === 'month' || job.salary.period === 'monthly') annual = num * 12

  const thresholds: Record<string, { limit: number; label: string }> = {
    ae: { limit: 60000, label: 'AED 60,000 UAE tax-free base + housing threshold' },
    ie: { limit: 34000, label: '€34,000 Irish General Permit threshold' },
    uk: { limit: 38700, label: '£38,700 UK Skilled Worker threshold' },
    nz: { limit: 65748, label: 'NZ$31.61/hr (NZ$65.7k) AEWV median wage' },
    au: { limit: 73150, label: 'AU$73,150 Australian TSMIT threshold' },
    ch: { limit: 50000, label: 'CHF 50,000 Swiss Cantonal benchmark' },
    us: { limit: 45000, label: 'US$45,000 US Prevailing Wage / H-2B benchmark' },
  }

  const rule = thresholds[job.country]
  if (!rule) return null

  if (annual >= rule.limit) {
    return { meets: true, text: `Meets ${rule.label}` }
  }
  return { meets: false, text: `Below standard ${rule.label} (ask about concessions/trade rates)` }
}

export const initials = (value: string) => value
  .replace(/[^a-zA-Z0-9 ]/g, ' ')
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part[0]?.toUpperCase())
  .join('') || 'BP'

export const sponsorshipMeta: Record<SponsorshipEvidence, { label: string; short: string; className: string; description: string }> = {
  confirmed: {
    label: 'Sponsorship stated', short: 'Confirmed in posting', className: 'badge-success',
    description: 'The posting explicitly mentions visa or work permit sponsorship. Verify the exact route and cost coverage.',
  },
  'employer-signal': {
    label: 'Employer sponsor signal', short: 'Employer verified', className: 'badge-signal',
    description: 'The employer appears in a relevant accreditation or sponsor register. This specific role still needs confirmation.',
  },
  'not-stated': {
    label: 'Sponsorship not stated', short: 'Needs confirmation', className: 'badge-neutral',
    description: 'The posting does not say whether visa sponsorship is available.',
  },
  ineligible: {
    label: 'Existing work rights required', short: 'Not eligible as posted', className: 'badge-danger',
    description: 'The posting says you must already have the right to work in the country.',
  },
}

export const relocationMeta: Record<RelocationEvidence, { label: string; short: string; className: string }> = {
  confirmed: { label: 'Relocation support stated', short: 'Relocation stated', className: 'badge-success' },
  'not-stated': { label: 'Relocation not stated', short: 'Costs to confirm', className: 'badge-neutral' },
  'not-offered': { label: 'Relocation not offered', short: 'No relocation', className: 'badge-danger' },
}

export const statusLabel: Record<string, string> = {
  research: 'Researching',
  applied: 'Applied',
  screening: 'Screening',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
}

export const daysUntil = (value?: string) => {
  if (!value) return null
  const date = new Date(`${value}T23:59:59`)
  if (Number.isNaN(date.getTime())) return null
  return Math.ceil((date.getTime() - Date.now()) / 86_400_000)
}

export const copyText = async (text: string) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  document.execCommand('copy')
  area.remove()
}
