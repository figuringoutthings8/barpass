import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, Send } from 'lucide-react'
import { countries } from '../data/countries'
import type { Application, ApplicationStatus, CountryCode, Job } from '../types'
import { applicationId, useApp } from '../store/AppContext'
import { Modal } from './ui'

export function ApplicationModal({ open, onClose, job }: { open: boolean; onClose: () => void; job?: Job | null }) {
  const { addApplication, applications } = useApp()
  const navigate = useNavigate()
  const existing = job ? applications.find((item) => item.jobId === job.id) : undefined
  const [title, setTitle] = useState('')
  const [employer, setEmployer] = useState('')
  const [country, setCountry] = useState<CountryCode>('nz')
  const [status, setStatus] = useState<ApplicationStatus>('research')
  const [appliedDate, setAppliedDate] = useState('')
  const [nextAction, setNextAction] = useState('')
  const [nextActionDate, setNextActionDate] = useState('')
  const [notes, setNotes] = useState('')
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [salaryOffer, setSalaryOffer] = useState('')
  const [relocationTerms, setRelocationTerms] = useState('')

  useEffect(() => {
    if (!open) return
    setTitle(job?.title ?? '')
    setEmployer(job?.employer ?? '')
    setCountry(job?.country ?? 'nz')
    setStatus('research')
    setAppliedDate('')
    setNextAction('Confirm sponsorship and relocation in writing')
    setNextActionDate('')
    setNotes(job ? `Source: ${job.source.listingUrl}\nSponsorship evidence: ${job.sponsorship.evidence}\nRelocation evidence: ${job.relocation.evidence}` : '')
    setContactName('')
    setContactEmail('')
    setSalaryOffer('')
    setRelocationTerms('')
  }, [job, open])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim() || !employer.trim()) return
    const now = new Date().toISOString()
    const application: Application = {
      id: applicationId(), jobId: job?.id, jobTitle: title.trim(), employer: employer.trim(), country,
      status, appliedDate: appliedDate || undefined, nextAction: nextAction.trim() || undefined,
      nextActionDate: nextActionDate || undefined, notes: notes.trim() || undefined,
      contactName: contactName.trim() || undefined, contactEmail: contactEmail.trim() || undefined,
      salaryOffer: salaryOffer.trim() || undefined, relocationTerms: relocationTerms.trim() || undefined,
      url: job?.source.listingUrl, createdAt: now, updatedAt: now,
    }
    addApplication(application)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Application already tracked' : 'Track an application'} description="Keep the facts, follow-ups and expense promises in one place." wide>
      {existing ? (
        <div className="modal-body"><div className="notice notice-info"><CalendarDays size={19} /><div>This role is already in your application tracker with status <strong>{existing.status}</strong>.</div></div><div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Close</button><button className="button button-primary" onClick={() => { onClose(); navigate('/applications'); }}>Go to Applications tracker</button></div></div>
      ) : (
        <form onSubmit={submit}>
          <div className="modal-body form-grid">
            <label className="field field-full"><span>Role title *</span><input value={title} onChange={(event) => setTitle(event.target.value)} required placeholder="Bartender" /></label>
            <label className="field"><span>Employer *</span><input value={employer} onChange={(event) => setEmployer(event.target.value)} required placeholder="Legal employer name" /></label>
            <label className="field"><span>Country</span><select value={country} onChange={(event) => setCountry(event.target.value as CountryCode)}>{countries.map((item) => <option key={item.code} value={item.code}>{item.flag} {item.name}</option>)}</select></label>
            <label className="field"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value as ApplicationStatus)}><option value="research">Researching</option><option value="applied">Applied</option><option value="screening">Screening</option><option value="interview">Interview</option><option value="offer">Offer</option><option value="rejected">Rejected</option><option value="withdrawn">Withdrawn</option></select></label>
            <label className="field"><span>Applied date</span><input type="date" value={appliedDate} onChange={(event) => setAppliedDate(event.target.value)} /></label>
            <label className="field field-full"><span>Next action</span><input value={nextAction} onChange={(event) => setNextAction(event.target.value)} placeholder="Email recruiter, confirm visa route, prepare interview…" /></label>
            <label className="field"><span>Next action date</span><input type="date" value={nextActionDate} onChange={(event) => setNextActionDate(event.target.value)} /></label>
            <label className="field"><span>Contact name</span><input value={contactName} onChange={(event) => setContactName(event.target.value)} placeholder="Recruiter or hiring manager" /></label>
            <label className="field"><span>Contact email</span><input type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} placeholder="name@company.com" /></label>
            <label className="field field-full"><span>Salary / package offered</span><input value={salaryOffer} onChange={(event) => setSalaryOffer(event.target.value)} placeholder="Currency, hourly or annual pay, benefits" /></label>
            <label className="field field-full"><span>Relocation terms confirmed</span><textarea value={relocationTerms} onChange={(event) => setRelocationTerms(event.target.value)} rows={3} placeholder="Visa, flights, accommodation, deposits, reimbursements, repayment clauses…" /></label>
            <label className="field field-full"><span>Notes</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} placeholder="Evidence, interview notes, questions, links…" /></label>
          </div>
          <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit"><Send size={16} />Add to tracker</button></div>
        </form>
      )}
    </Modal>
  )
}
