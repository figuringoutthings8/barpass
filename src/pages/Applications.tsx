import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowUpRight, CalendarClock, CheckCircle2, Download, GripVertical, LayoutGrid, List, MoreHorizontal, Pencil, Plus, Search, Send, Trash2, TrendingUp } from 'lucide-react'
import type { Application, ApplicationStatus, Job } from '../types'
import { countryByCode } from '../data/countries'
import { daysUntil, formatDate, initials, statusLabel } from '../lib/format'
import { useApp } from '../store/AppContext'
import { ApplicationModal } from '../components/ApplicationModal'
import { EmptyState, Modal, PageHeader, StatCard } from '../components/ui'

const columns: ApplicationStatus[] = ['research', 'applied', 'screening', 'interview', 'offer', 'rejected', 'withdrawn']

function EditApplication({ application, onClose }: { application: Application | null; onClose: () => void }) {
  const { updateApplication } = useApp()
  const [form, setForm] = useState<Application | null>(application)
  useEffect(() => { setForm(application) }, [application])
  if (!form) return null
  const patch = (value: Partial<Application>) => setForm({ ...form, ...value })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    updateApplication(form.id, form)
    onClose()
  }
  return <Modal open={Boolean(application)} onClose={onClose} title="Edit application" description="Update the facts as your conversation progresses." wide>
    <form onSubmit={submit}>
      <div className="modal-body form-grid">
        <label className="field"><span>Status</span><select value={form.status} onChange={(event) => patch({ status: event.target.value as ApplicationStatus })}>{columns.map((status) => <option value={status} key={status}>{statusLabel[status]}</option>)}</select></label>
        <label className="field"><span>Applied date</span><input type="date" value={form.appliedDate ?? ''} onChange={(event) => patch({ appliedDate: event.target.value })} /></label>
        <label className="field field-full"><span>Next action</span><input value={form.nextAction ?? ''} onChange={(event) => patch({ nextAction: event.target.value })} /></label>
        <label className="field"><span>Next action date</span><input type="date" value={form.nextActionDate ?? ''} onChange={(event) => patch({ nextActionDate: event.target.value })} /></label>
        <label className="field"><span>Contact name</span><input value={form.contactName ?? ''} onChange={(event) => patch({ contactName: event.target.value })} /></label>
        <label className="field"><span>Contact email</span><input type="email" value={form.contactEmail ?? ''} onChange={(event) => patch({ contactEmail: event.target.value })} /></label>
        <label className="field field-full"><span>Salary / package offered</span><input value={form.salaryOffer ?? ''} onChange={(event) => patch({ salaryOffer: event.target.value })} /></label>
        <label className="field field-full"><span>Relocation terms confirmed</span><textarea rows={3} value={form.relocationTerms ?? ''} onChange={(event) => patch({ relocationTerms: event.target.value })} /></label>
        <label className="field field-full"><span>Notes</span><textarea rows={5} value={form.notes ?? ''} onChange={(event) => patch({ notes: event.target.value })} /></label>
      </div>
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit">Save changes</button></div>
    </form>
  </Modal>
}

export function Applications({ onOpenJob }: { onOpenJob: (job: Job) => void }) {
  const { applications, updateApplication, removeApplication, jobs, notify } = useApp()
  const [view, setView] = useState<'list' | 'board'>('list')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState<Application | null>(null)
  const [draggedId, setDraggedId] = useState<string | null>(null)

  const filtered = useMemo(() => applications.filter((application) => {
    if (statusFilter !== 'all' && application.status !== statusFilter) return false
    const query = search.trim().toLowerCase()
    return !query || `${application.jobTitle} ${application.employer} ${application.notes ?? ''}`.toLowerCase().includes(query)
  }).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()), [applications, search, statusFilter])

  const overdue = applications.filter((application) => application.nextActionDate && daysUntil(application.nextActionDate) !== null && (daysUntil(application.nextActionDate) ?? 0) < 0 && !['rejected', 'withdrawn', 'offer'].includes(application.status)).length
  const exportCsv = () => {
    const rows = [['Role', 'Employer', 'Country', 'Status', 'Applied', 'Next action', 'Due', 'Contact', 'Salary', 'Relocation terms', 'URL'], ...applications.map((application) => [application.jobTitle, application.employer, application.country, statusLabel[application.status], application.appliedDate ?? '', application.nextAction ?? '', application.nextActionDate ?? '', application.contactEmail ?? '', application.salaryOffer ?? '', application.relocationTerms ?? '', application.url ?? ''])]
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); const url = URL.createObjectURL(blob)
    const link = document.createElement('a'); link.href = url; link.download = 'barpassport-applications.csv'; link.click(); URL.revokeObjectURL(url); notify('Applications exported')
  }

  const remove = (application: Application) => {
    if (window.confirm(`Remove ${application.jobTitle} at ${application.employer} from your tracker?`)) removeApplication(application.id)
  }

  return (
    <div className="page applications-page">
      <PageHeader eyebrow="Application tracker" title="Every move, in one place." description="Follow-ups, interview stages, offers and the expense promises that matter." actions={<div className="button-group"><button className="button button-secondary" onClick={exportCsv} disabled={applications.length === 0}><Download size={16} />Export</button><button className="button button-primary" onClick={() => setAddOpen(true)}><Plus size={17} />Add application</button></div>} />
      <section className="stats-grid">
        <StatCard label="Active applications" value={applications.filter((application) => !['rejected', 'withdrawn', 'offer'].includes(application.status)).length} hint="In progress" icon={<Send size={19} />} tone="green" />
        <StatCard label="Interviews" value={applications.filter((application) => application.status === 'interview').length} hint="Conversations underway" icon={<CalendarClock size={19} />} tone="orange" />
        <StatCard label="Offers" value={applications.filter((application) => application.status === 'offer').length} hint="Verify sponsorship and costs" icon={<CheckCircle2 size={19} />} tone="blue" />
        <StatCard label="Overdue follow-ups" value={overdue} hint={overdue ? 'Needs your attention' : 'You are on track'} icon={<TrendingUp size={19} />} tone="lime" />
      </section>

      {applications.length > 0 && <div className="applications-toolbar">
        <label className="input-with-icon applications-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search applications…" /></label>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{columns.map((status) => <option value={status} key={status}>{statusLabel[status]}</option>)}</select>
        <div className="view-toggle"><button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')} aria-label="List view"><List size={17} /></button><button className={view === 'board' ? 'active' : ''} onClick={() => setView('board')} aria-label="Board view"><LayoutGrid size={17} /></button></div>
      </div>}

      {applications.length === 0 ? <EmptyState icon={<Send size={29} />} title="Your tracker is ready" description="Add a role manually or use the Track button on any job. Keep your next action and sponsorship questions visible." action={<button className="button button-primary" onClick={() => setAddOpen(true)}><Plus size={16} />Add your first application</button>} /> : view === 'list' ? (
        <div className="application-list">
          {filtered.map((application) => {
            const days = daysUntil(application.nextActionDate)
            const country = countryByCode[application.country]
            const job = application.jobId ? jobs.find((item) => item.id === application.jobId) : undefined
            return <article className="application-card" key={application.id}>
              <div className="employer-logo">{initials(application.employer)}</div>
              <div className="application-main">
                <div className="application-kicker"><span>{application.employer}</span><span className="dot-separator">•</span><span>{country.flag} {country.name}</span></div>
                <h3>{application.jobTitle}</h3>
                <div className="application-meta"><span className={`status-badge status-${application.status}`}>{statusLabel[application.status]}</span>{application.appliedDate && <span>Applied {formatDate(application.appliedDate)}</span>}{application.nextActionDate && <span className={days !== null && days < 0 ? 'text-danger' : ''}>Due {formatDate(application.nextActionDate)}</span>}</div>
                {application.nextAction && <div className="application-next"><CalendarClock size={15} /><span><strong>Next:</strong> {application.nextAction}</span>{days !== null && <small className={days < 0 ? 'due-overdue' : ''}>{days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Today' : `${days}d left`}</small>}</div>}
                {application.relocationTerms && <div className="application-terms"><CheckCircle2 size={15} /><span>{application.relocationTerms}</span></div>}
              </div>
              <div className="application-actions">
                {application.url && <a className="icon-button" href={application.url} target="_blank" rel="noopener noreferrer" aria-label="Open job source"><ArrowUpRight size={17} /></a>}
                {job && <button className="icon-button" onClick={() => onOpenJob(job)} aria-label="View job briefing"><MoreHorizontal size={18} /></button>}
                <button className="icon-button" onClick={() => setEditing(application)} aria-label="Edit application"><Pencil size={16} /></button>
                <button className="icon-button danger-icon" onClick={() => remove(application)} aria-label="Remove application"><Trash2 size={16} /></button>
              </div>
            </article>
          })}
          {filtered.length === 0 && <EmptyState title="No applications match" description="Try a different search or status filter." />}
        </div>
      ) : (
        <div className="kanban-board">
          {columns.map((status) => {
            const items = filtered.filter((application) => application.status === status)
            return <section className="kanban-column" key={status} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedId) { updateApplication(draggedId, { status }); setDraggedId(null) } }}>
              <div className="kanban-heading"><span className={`status-dot status-${status}`} /><h2>{statusLabel[status]}</h2><small>{items.length}</small></div>
              <div className="kanban-cards">{items.map((application) => <article key={application.id} className="kanban-card" draggable onDragStart={() => setDraggedId(application.id)} onDragEnd={() => setDraggedId(null)}>
                <div className="kanban-card-top"><span>{application.employer}</span><GripVertical size={15} /></div><h3>{application.jobTitle}</h3><p>{countryByCode[application.country].flag} {countryByCode[application.country].name}</p>
                {application.nextAction && <div className="kanban-next"><CalendarClock size={13} />{application.nextAction}</div>}
                <div className="kanban-card-actions"><button onClick={() => setEditing(application)}><Pencil size={13} />Edit</button>{application.url && <a href={application.url} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={13} />Open</a>}</div>
              </article>)}{items.length === 0 && <div className="kanban-empty">Drop a role here</div>}</div>
            </section>
          })}
        </div>
      )}
      <ApplicationModal open={addOpen} onClose={() => setAddOpen(false)} />
      <EditApplication application={editing} onClose={() => setEditing(null)} />
    </div>
  )
}
