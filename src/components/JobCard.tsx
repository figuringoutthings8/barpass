import { ArrowUpRight, Bookmark, BriefcaseBusiness, CheckCircle2, Clock3, MapPin, Plane } from 'lucide-react'
import type { Job } from '../types'
import { countryByCode } from '../data/countries'
import { checkVisaSalaryThreshold, initials, relativeDate, salaryLabel } from '../lib/format'
import { CountryPill, RelocationBadge, SponsorshipBadge } from './ui'

export function JobCard({ job, saved, onSave, onOpen, compact = false }: { job: Job; saved: boolean; onSave: () => void; onOpen: () => void; compact?: boolean }) {
  const country = countryByCode[job.country]
  const salaryCheck = checkVisaSalaryThreshold(job)
  return (
    <article className={`job-card ${compact ? 'job-card-compact' : ''}`}>
      <button className="job-card-main" onClick={onOpen} aria-label={`View ${job.title} at ${job.employer}`}>
        <div className="job-card-top">
          <div className="employer-logo" style={{ '--logo-tone': country.priority === 1 ? 'green' : 'sand' } as React.CSSProperties}>{initials(job.employer)}</div>
          <div className="job-card-title">
            <div className="job-kicker"><span>{job.employer}</span><span className="dot-separator">•</span><span>{relativeDate(job.postedAt)}</span></div>
            <h3>{job.title}</h3>
            <div className="job-location"><MapPin size={14} />{job.city || country.name}<span className="dot-separator">•</span>{job.employmentType}</div>
          </div>
          <ArrowUpRight className="job-open-icon" size={20} />
        </div>
        <div className="job-badges">
          <CountryPill code={job.country} />
          <SponsorshipBadge evidence={job.sponsorship.evidence} compact />
          <RelocationBadge evidence={job.relocation.evidence} compact />
        </div>
        <div className="job-card-footer">
          <span><BriefcaseBusiness size={15} />{salaryLabel(job)}</span>
          {salaryCheck && <span className={salaryCheck.meets ? 'text-green' : ''} style={{ fontWeight: 600 }}><CheckCircle2 size={14} />{salaryCheck.text}</span>}
          {job.relocation.evidence === 'confirmed' && <span className="text-green"><Plane size={15} />Relocation stated</span>}
        </div>
      </button>
      <button className={`job-save-icon ${saved ? 'is-saved' : ''}`} onClick={onSave} aria-label={saved ? 'Remove from saved jobs' : 'Save job'} title={saved ? 'Remove from saved jobs' : 'Save job'}>
        <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
      </button>
    </article>
  )
}
