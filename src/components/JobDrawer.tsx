import { useEffect, useState } from 'react'
import { ArrowUpRight, BadgeCheck, Bookmark, Building2, CalendarDays, Check, CheckCircle2, Copy, ExternalLink, FileText, Globe2, MapPin, MessageSquareText, Plane, Send, ShieldCheck, WalletCards, X } from 'lucide-react'
import type { Job } from '../types'
import { countryByCode } from '../data/countries'
import { checkVisaSalaryThreshold, copyText, formatDate, initials, salaryLabel } from '../lib/format'
import { useApp } from '../store/AppContext'
import { CountryPill, RelocationBadge, SponsorshipBadge } from './ui'

const recruiterMessage = (job: Job) => `Hi ${job.employer} team,\n\nI'm interested in the ${job.title} role in ${job.city}. Before I apply, could you please confirm:\n\n1. Will you sponsor the required work visa for this exact role, and which visa stream applies?\n2. Does the role have the required job check or nomination support?\n3. Which costs are employer-paid: nomination/visa fees, skills assessment, medicals, police checks, flights, temporary accommodation, housing deposit and relocation?\n4. What is the salary, contract length, work schedule and legal employing entity?\n\nThank you — I'd appreciate written confirmation so I can plan responsibly.`

export function JobDrawer({ job, onClose, onTrack }: { job: Job | null; onClose: () => void; onTrack: (job: Job) => void }) {
  const { isSaved, toggleSave, notify } = useApp()
  const [showFull, setShowFull] = useState(false)

  useEffect(() => {
    setShowFull(false)
  }, [job?.id])

  useEffect(() => {
    if (!job) return
    const handler = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = previous
    }
  }, [job, onClose])

  if (!job) return null
  const country = countryByCode[job.country]
  const saved = isSaved(job.id)
  const salaryCheck = checkVisaSalaryThreshold(job)
  const description = showFull ? job.description : job.description.slice(0, 1500)

  return (
    <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <aside className="job-drawer" role="dialog" aria-modal="true" aria-label={`${job.title} at ${job.employer}`}>
        <div className="drawer-topbar">
          <span className="drawer-label"><FileText size={16} />Job briefing</span>
          <button className="icon-button" onClick={onClose} aria-label="Close job details"><X size={21} /></button>
        </div>
        <div className="drawer-content">
          <div className="drawer-hero">
            <div className="employer-logo employer-logo-large">{initials(job.employer)}</div>
            <div>
              <p className="eyebrow">{job.employer}</p>
              <h2>{job.title}</h2>
              <div className="drawer-location"><MapPin size={15} />{job.city || country.name}{job.region ? `, ${job.region}` : ''}<span className="dot-separator">•</span>{job.employmentType}</div>
            </div>
          </div>
          <div className="job-badges drawer-badges">
            <CountryPill code={job.country} />
            <SponsorshipBadge evidence={job.sponsorship.evidence} />
            <RelocationBadge evidence={job.relocation.evidence} />
          </div>

          <div className="quick-facts">
            <div><WalletCards size={17} /><span>Pay<strong>{salaryLabel(job)}</strong></span></div>
            <div><CalendarDays size={17} /><span>Posted<strong>{formatDate(job.postedAt)}</strong></span></div>
            <div><Building2 size={17} /><span>Employer<strong>{job.employer}</strong></span></div>
            <div><Globe2 size={17} /><span>Language<strong>{job.language || country.language}</strong></span></div>
          </div>

          {salaryCheck && (
            <div className="panel" style={{ padding: '0.85rem 1.1rem', marginTop: '0.5rem', borderRadius: '10px', background: salaryCheck.meets ? 'var(--color-lime-light, #f0fdf4)' : 'var(--color-amber-light, #fffbeb)', border: salaryCheck.meets ? '1px solid #bbf7d0' : '1px solid #fef08a' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: salaryCheck.meets ? '#15803d' : '#b45309', fontWeight: 600, fontSize: '0.9rem' }}>
                <CheckCircle2 size={18} />
                <span>{salaryCheck.text}</span>
              </div>
            </div>
          )}

          <section className="drawer-section evidence-panel">
            <div className="evidence-heading"><ShieldCheck size={20} /><h3>Visa sponsorship evidence</h3></div>
            <p>{job.sponsorship.note}</p>
            <div className="evidence-list">
              {job.sponsorship.details.map((item, index) => (
                <div className="evidence-item" key={`${item.label}-${index}`}>
                  <BadgeCheck size={17} />
                  <div><strong>{item.label}</strong><p>{item.detail}</p>{item.source && <a href={item.source} target="_blank" rel="noopener noreferrer">View evidence <ExternalLink size={12} /></a>}</div>
                </div>
              ))}
            </div>
          </section>

          <section className={`drawer-section relocation-panel ${job.relocation.evidence === 'confirmed' ? 'has-relocation' : ''}`}>
            <div className="evidence-heading"><Plane size={20} /><h3>Relocation & expenses</h3></div>
            <p>{job.relocation.note}</p>
            {job.relocation.details.length > 0 && <div className="evidence-list">{job.relocation.details.map((item, index) => <div className="evidence-item" key={index}><Check size={17} /><div><strong>{item.label}</strong><p>{item.detail}</p></div></div>)}</div>}
            <button className="text-button" onClick={async () => { await copyText(recruiterMessage(job)); notify('Recruiter questions copied') }}><Copy size={15} />Copy sponsorship & expense questions</button>
          </section>

          <section className="drawer-section">
            <h3>About the role</h3>
            <div className="job-description">{description || 'The source posting did not provide a description.'}{job.description.length > 1500 && !showFull && '…'}</div>
            {job.description.length > 1500 && <button className="text-button" onClick={() => setShowFull((value) => !value)}>{showFull ? 'Show less' : 'Read full description'}</button>}
            {job.requirements && <><h3 className="mt-5">Requirements</h3><div className="job-description">{job.requirements}</div></>}
            {job.responsibilities && <><h3 className="mt-5">Responsibilities</h3><div className="job-description">{job.responsibilities}</div></>}
          </section>

          <section className="source-box">
            <div><MessageSquareText size={19} /><div><strong>Source & verification</strong><p>Listed via {job.source.name}. Last checked {formatDate(job.lastCheckedAt)}. Always confirm the legal employer and current vacancy before sending documents or money.</p></div></div>
            <div className="source-links">
              <a href={job.source.listingUrl} target="_blank" rel="noopener noreferrer">Open original listing <ArrowUpRight size={14} /></a>
              <a href={job.source.discoveryUrl} target="_blank" rel="noopener noreferrer">View source feed <ArrowUpRight size={14} /></a>
            </div>
          </section>
        </div>
        <div className="drawer-footer">
          <button className={`button button-secondary ${saved ? 'button-saved' : ''}`} onClick={() => toggleSave(job.id)}><Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved' : 'Save'}</button>
          <button className="button button-secondary" onClick={() => onTrack(job)}><Send size={16} />Track</button>
          <a className="button button-primary" href={job.applyUrl} target="_blank" rel="noopener noreferrer">Apply at source<ArrowUpRight size={17} /></a>
        </div>
      </aside>
    </div>
  )
}
