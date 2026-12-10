import { Link } from 'react-router-dom'
import { Bookmark, Download, Search } from 'lucide-react'
import { useApp } from '../store/AppContext'
import type { Job } from '../types'
import { JobCard } from '../components/JobCard'
import { EmptyState, PageHeader } from '../components/ui'
import { countryLabel, salaryLabel } from '../lib/format'

export function Saved({ onOpenJob, onTrack }: { onOpenJob: (job: Job) => void; onTrack: (job: Job) => void }) {
  const { jobs, savedIds, toggleSave, notify } = useApp()
  const savedJobs = savedIds.map((id) => jobs.find((job) => job.id === id)).filter((job): job is Job => Boolean(job))

  const exportCsv = () => {
    const rows = [['Title', 'Employer', 'Country', 'Location', 'Pay', 'Sponsorship evidence', 'Relocation evidence', 'URL'], ...savedJobs.map((job) => [job.title, job.employer, countryLabel(job.country), job.city, salaryLabel(job), job.sponsorship.evidence, job.relocation.evidence, job.source.listingUrl])]
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a'); link.href = url; link.download = 'barpassport-saved-jobs.csv'; link.click(); URL.revokeObjectURL(url)
    notify('Shortlist exported')
  }

  return (
    <div className="page saved-page">
      <PageHeader eyebrow="Your shortlist" title="Saved for a closer look." description="Keep the strongest leads together, then move them into your application tracker." actions={savedJobs.length > 0 ? <button className="button button-secondary" onClick={exportCsv}><Download size={16} />Export shortlist</button> : undefined} />
      {savedJobs.length > 0 ? <>
        <div className="saved-summary"><span><Bookmark size={17} /><strong>{savedJobs.length}</strong> saved {savedJobs.length === 1 ? 'role' : 'roles'}</span><span>{new Set(savedJobs.map((job) => job.country)).size} markets</span><span>{savedJobs.filter((job) => job.sponsorship.evidence === 'confirmed' || job.sponsorship.evidence === 'employer-signal').length} sponsor signals</span></div>
        <div className="job-list saved-list">{savedJobs.map((job) => <JobCard key={job.id} job={job} saved onSave={() => toggleSave(job.id)} onOpen={() => onOpenJob(job)} />)}</div>
      </> : <EmptyState icon={<Bookmark size={29} />} title="Your shortlist is empty" description="Save any role from the opportunity feed. It will stay here on this device for your next visit." action={<Link className="button button-primary" to="/jobs"><Search size={16} />Explore opportunities</Link>} />}
    </div>
  )
}
