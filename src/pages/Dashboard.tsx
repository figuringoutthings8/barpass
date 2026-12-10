import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BadgeCheck, Bookmark, BriefcaseBusiness, CalendarClock, Check, ChevronRight, Compass, Globe2, MapPin, Martini, Plane, Search, Send, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react'
import { countries, priorityCountries } from '../data/countries'
import { daysUntil, formatShortDate, relativeDate, salaryLabel } from '../lib/format'
import { useApp } from '../store/AppContext'
import { JobCard } from '../components/JobCard'
import { EmptyState, PageHeader, SectionHeading, SponsorshipBadge, StatCard } from '../components/ui'
import type { Job } from '../types'

export function Dashboard({ onOpenJob, onTrack }: { onOpenJob: (job: Job) => void; onTrack: (job: Job) => void }) {
  const { jobs, savedIds, applications, profile, generatedAt, feedStats, toggleSave } = useApp()
  const active = jobs.filter((job) => job.active && job.sponsorship.evidence !== 'ineligible')
  const sponsorLeads = active.filter((job) => job.sponsorship.evidence === 'employer-signal' || job.sponsorship.evidence === 'confirmed')
  const recommendations = [...sponsorLeads].sort((a, b) => b.score - a.score).slice(0, 4)
  const nextActions = applications.filter((application) => application.nextAction && application.nextActionDate && !['rejected', 'withdrawn', 'offer'].includes(application.status)).sort((a, b) => (a.nextActionDate || '').localeCompare(b.nextActionDate || '')).slice(0, 4)
  const interviews = applications.filter((application) => application.status === 'interview').length
  const profileFields = [profile.fullName, profile.citizenship, profile.currentCountry, profile.experienceYears > 0, profile.languages.length > 0, profile.availability]
  const profileProgress = Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100)

  return (
    <div className="page dashboard-page">
      <PageHeader eyebrow="Your career command centre" title="Good morning, mover." description="A clearer route from your current bar to your next country." actions={<Link className="button button-primary" to="/jobs"><Search size={17} />Find opportunities</Link>} />

      <section className="dashboard-hero">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="live-dot" />Feed refreshed {relativeDate(generatedAt).toLowerCase()}</div>
          <h2>Your next shift<br />starts <span>abroad.</span></h2>
          <p>Sponsor-backed bartending leads, verified employer evidence and your visa applications in one calm workspace.</p>
          <div className="hero-actions"><Link className="button button-lime" to="/jobs">Explore {sponsorLeads.length} leads<ArrowRight size={17} /></Link><Link className="button button-ghost-light" to="/visa">Check visa routes<ArrowUpRight size={16} /></Link></div>
          <div className="hero-trust"><ShieldCheck size={16} /><span>Scam-pattern screening built in</span><span className="dot-separator">•</span><span>Evidence first</span></div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
          <div className="globe-core"><Globe2 size={86} strokeWidth={1.1} /></div>
          <div className="floating-card floating-card-one"><span className="floating-flag">🇮🇪 🇬🇧</span><div><small>Top markets</small><strong>Ireland & UK</strong></div><BadgeCheck size={18} /></div>
          <div className="floating-card floating-card-two"><span className="floating-flag">🇳🇿 🇦🇺</span><div><small>Top markets</small><strong>NZ & Australia</strong></div><BadgeCheck size={18} /></div>
          <div className="floating-card floating-card-three"><Plane size={19} /><div><small>Your route</small><strong>Sponsor → visa → shift</strong></div></div>
          <div className="hero-spark spark-one">✦</div><div className="hero-spark spark-two">✦</div>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard label="Sponsor signals" value={feedStats.sponsorSignals} hint="Employer register-backed leads" icon={<BadgeCheck size={20} />} tone="green" />
        <StatCard label="Saved roles" value={savedIds.length} hint="Ready for closer review" icon={<Bookmark size={20} />} tone="orange" />
        <StatCard label="Applications" value={applications.length} hint={`${interviews} at interview stage`} icon={<Send size={20} />} tone="blue" />
        <StatCard label="Profile readiness" value={`${profileProgress}%`} hint={profileProgress < 100 ? 'Complete your profile to sharpen matches' : 'Profile essentials complete'} icon={<TrendingUp size={20} />} tone="lime" />
      </section>

      <section className="dashboard-section">
        <SectionHeading title="Your priority markets" description="Ireland, the UK, New Zealand, Australia and Switzerland come first." action={<Link className="text-link" to="/employers">Employer radar<ArrowRight size={15} /></Link>} />
        <div className="priority-grid">
          {priorityCountries.map((country) => {
            const count = sponsorLeads.filter((job) => job.country === country.code).length
            const discoveryCount = active.filter((job) => job.country === country.code && job.sponsorship.evidence === 'not-stated').length
            const progressMap: Record<string, number> = { ie: 88, uk: 92, nz: 86, au: 78, ch: 64 }
            const progress = progressMap[country.code] ?? 70
            return (
              <Link to={`/jobs?country=${country.code}`} className={`priority-card priority-${country.code}`} key={country.code}>
                <div className="priority-top"><span className="country-flag-large">{country.flag}</span><span className="priority-rank">Priority {country.priority}</span></div>
                <h3>{country.name}</h3>
                <p>{country.marketNote}</p>
                <div className="priority-stats"><span><strong>{count}</strong> sponsor signals</span><span><strong>{discoveryCount}</strong> discovery roles</span></div>
                <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
                <div className="priority-bottom"><span>{count > 0 ? 'Employer evidence available' : 'Build your employer shortlist'}</span><ChevronRight size={17} /></div>
              </Link>
            )
          })}
        </div>
      </section>

      <div className="dashboard-columns">
        <section className="dashboard-main">
          <SectionHeading title="Fresh leads for you" description="Ranked by market priority, role fit and sponsorship evidence." action={<Link className="text-link" to="/jobs">View all<ArrowRight size={15} /></Link>} />
          <div className="job-list">
            {recommendations.map((job) => <JobCard key={job.id} job={job} saved={savedIds.includes(job.id)} onSave={() => toggleSave(job.id)} onOpen={() => onOpenJob(job)} />)}
          </div>
          {recommendations.length === 0 && <EmptyState title="No sponsor signals yet" description="Try widening your filters or explore the employer radar." action={<Link className="button button-primary" to="/employers">Open employer radar</Link>} />}
        </section>

        <aside className="dashboard-aside">
          <section className="panel next-actions-panel">
            <div className="panel-heading"><div><span className="panel-icon"><CalendarClock size={18} /></span><h2>Next actions</h2></div><Link to="/applications" className="icon-link" aria-label="Open applications"><ArrowUpRight size={18} /></Link></div>
            {nextActions.length > 0 ? <div className="next-action-list">{nextActions.map((application) => {
              const days = daysUntil(application.nextActionDate)
              return <Link to="/applications" className="next-action" key={application.id}><div><strong>{application.nextAction}</strong><span>{application.employer} · {application.jobTitle}</span></div><span className={`due-pill ${days !== null && days < 0 ? 'overdue' : ''}`}>{days === null ? 'Soon' : days < 0 ? `${Math.abs(days)}d late` : days === 0 ? 'Today' : `${days}d`}</span></Link>
            })}</div> : <div className="panel-empty"><CalendarClock size={25} /><p>No follow-ups scheduled. Track a role to add your next action.</p><Link className="text-link" to="/jobs">Find a role<ArrowRight size={14} /></Link></div>}
          </section>

          <section className="panel promise-panel">
            <div className="panel-heading"><div><span className="panel-icon panel-icon-orange"><ShieldCheck size={18} /></span><h2>Your non-negotiables</h2></div></div>
            <p className="panel-intro">Get all four in writing before you accept.</p>
            <div className="checklist">
              {['Visa sponsorship for this exact bar role', 'Employer-paid visa and relocation costs', 'Legal employer and contract details', 'No fees paid to a recruiter or agent'].map((item) => <div key={item}><span><Check size={13} /></span>{item}</div>)}
            </div>
            <Link className="button button-secondary button-full" to="/safety"><ShieldCheck size={16} />Run a safety check</Link>
          </section>

          <section className="panel profile-nudge">
            <div className="profile-nudge-icon"><Martini size={22} /></div>
            <div><h3>{profileProgress < 100 ? 'Finish your bar profile' : 'Your profile is ready'}</h3><p>{profileProgress < 100 ? 'Add citizenship, experience and availability so your shortlist is more useful.' : 'Keep your availability and cocktail portfolio link up to date.'}</p><Link className="text-link" to="/settings">{profileProgress < 100 ? 'Complete profile' : 'Edit profile'}<ArrowRight size={14} /></Link></div>
          </section>
        </aside>
      </div>

      <section className="market-strip">
        <div><Compass size={21} /><span><strong>Also on your radar</strong>Spain, Netherlands, Finland, Norway and Sweden</span></div>
        <Link to="/search">Build market searches<ArrowRight size={16} /></Link>
      </section>
    </div>
  )
}
