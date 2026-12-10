import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, Bookmark, CheckCircle2, CircleAlert, Info, SearchX, X } from 'lucide-react'
import { countryByCode } from '../data/countries'
import { relocationMeta, sponsorshipMeta } from '../lib/format'
import type { CountryCode, RelocationEvidence, SponsorshipEvidence } from '../types'

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}

export function CountryPill({ code, showFlag = true }: { code: CountryCode; showFlag?: boolean }) {
  const country = countryByCode[code]
  return <span className="country-pill">{showFlag && <span aria-hidden="true">{country.flag}</span>}{country.name}</span>
}

export function SponsorshipBadge({ evidence, compact = false }: { evidence: SponsorshipEvidence; compact?: boolean }) {
  const meta = sponsorshipMeta[evidence]
  return <span className={`badge ${meta.className}`} title={meta.description}>{compact ? meta.short : meta.label}</span>
}

export function RelocationBadge({ evidence, compact = false }: { evidence: RelocationEvidence; compact?: boolean }) {
  const meta = relocationMeta[evidence]
  return <span className={`badge ${meta.className}`}>{compact ? meta.short : meta.label}</span>
}

export function SaveButton({ saved, onClick, label = true }: { saved: boolean; onClick: () => void; label?: boolean }) {
  return (
    <button className={`save-button ${saved ? 'is-saved' : ''}`} onClick={onClick} aria-label={saved ? 'Remove from saved jobs' : 'Save job'} title={saved ? 'Remove from saved jobs' : 'Save job'}>
      <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
      {label && <span>{saved ? 'Saved' : 'Save'}</span>}
    </button>
  )
}

export function EmptyState({ title, description, action, icon }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon ?? <SearchX size={28} />}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function StatCard({ label, value, hint, icon, tone = 'green' }: { label: string; value: ReactNode; hint?: string; icon: ReactNode; tone?: 'green' | 'orange' | 'lime' | 'blue' }) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  )
}

export function Notice({ children, tone = 'info', title }: { children: ReactNode; tone?: 'info' | 'warning' | 'success'; title?: string }) {
  const Icon = tone === 'warning' ? CircleAlert : tone === 'success' ? CheckCircle2 : Info
  return (
    <div className={`notice notice-${tone}`}>
      <Icon size={19} />
      <div>{title && <strong>{title}</strong>}<div>{children}</div></div>
    </div>
  )
}

export function Modal({ open, onClose, title, description, children, wide = false }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const handler = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = previous
    }
  }, [onClose, open])

  if (!open) return null
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
          <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        {children}
      </section>
    </div>, document.body,
  )
}

export function ExternalLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={15} /></a>
}

export function SectionHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>
}
