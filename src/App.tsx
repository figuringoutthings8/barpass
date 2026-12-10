import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Bell, BookOpen, Bookmark, BriefcaseBusiness, Building2, CheckCircle2, CircleAlert, Compass, Globe2, LayoutDashboard, Martini, Menu, Search, Send, Settings as SettingsIcon, ShieldCheck, X } from 'lucide-react'
import type { Job } from './types'
import { useApp } from './store/AppContext'
import { ApplicationModal } from './components/ApplicationModal'
import { JobDrawer } from './components/JobDrawer'
import { initials, relativeDate } from './lib/format'

const navigation = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, section: 'Workspace' },
  { to: '/jobs', label: 'Opportunities', icon: BriefcaseBusiness, section: 'Workspace' },
  { to: '/saved', label: 'Saved jobs', icon: Bookmark, section: 'Workspace' },
  { to: '/applications', label: 'Applications', icon: Send, section: 'Workspace' },
  { to: '/employers', label: 'Employer radar', icon: Building2, section: 'Research' },
  { to: '/search', label: 'Search desk', icon: Search, section: 'Research' },
  { to: '/visa', label: 'Visa & relocation', icon: BookOpen, section: 'Prepare' },
  { to: '/safety', label: 'Safety centre', icon: ShieldCheck, section: 'Prepare' },
  { to: '/settings', label: 'Settings', icon: SettingsIcon, section: 'Prepare' },
]

const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })))
const Jobs = lazy(() => import('./pages/Jobs').then((module) => ({ default: module.Jobs })))
const Saved = lazy(() => import('./pages/Saved').then((module) => ({ default: module.Saved })))
const Applications = lazy(() => import('./pages/Applications').then((module) => ({ default: module.Applications })))
const Employers = lazy(() => import('./pages/Employers').then((module) => ({ default: module.Employers })))
const SearchDesk = lazy(() => import('./pages/SearchDesk').then((module) => ({ default: module.SearchDesk })))
const Visa = lazy(() => import('./pages/Visa').then((module) => ({ default: module.Visa })))
const Safety = lazy(() => import('./pages/Safety').then((module) => ({ default: module.Safety })))
const Settings = lazy(() => import('./pages/Settings').then((module) => ({ default: module.Settings })))

const pageTitles: Record<string, string> = { '/': 'Overview', '/jobs': 'Opportunities', '/saved': 'Saved jobs', '/applications': 'Applications', '/employers': 'Employer radar', '/search': 'Search desk', '/visa': 'Visa & relocation', '/safety': 'Safety centre', '/settings': 'Settings' }

function AppShell() {
  const { profile, generatedAt, toast, dismissToast, loading, feedError, reloadFeed } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [trackJob, setTrackJob] = useState<Job | null>(null)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const title = pageTitles[location.pathname] ?? 'Workspace'

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); setMobileMenu(false) }, [location.pathname])
  const submitSearch = (event: FormEvent) => { event.preventDefault(); if (globalSearch.trim()) navigate(`/jobs?q=${encodeURIComponent(globalSearch.trim())}`); else navigate('/jobs') }

  if (loading) return <div className="app-splash"><span className="brand-mark"><Martini size={28} /></span><h1>BarPassport</h1><span className="loading-spinner" /><p>Loading your next opportunity…</p></div>
  if (feedError) return <div className="app-splash"><span className="brand-mark"><Martini size={28} /></span><h1>BarPassport</h1><p>{feedError}</p><button className="button button-primary" onClick={reloadFeed}>Try again</button></div>

  return (
    <div className="app-shell">
      {mobileMenu && <div className="sidebar-scrim" onClick={() => setMobileMenu(false)} />}
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <Link className="brand" to="/"><span className="brand-mark"><Martini size={23} /></span><span><strong>BarPassport</strong><small>Hospitality, without borders</small></span></Link>
        <div className="workspace-pill"><span className="live-dot" />Personal workspace</div>
        <nav className="sidebar-nav">
          {['Workspace', 'Research', 'Prepare'].map((section) => <div className="nav-section" key={section}><p>{section}</p>{navigation.filter((item) => item.section === section).map((item) => { const Icon = item.icon; return <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => isActive ? 'active' : ''}><Icon size={18} /><span>{item.label}</span>{item.to === '/saved' && <span className="nav-badge">★</span>}</NavLink> })}</div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><Compass size={20} /><div><strong>Move with evidence</strong><p>Employer signal ≠ role sponsorship. Confirm both in writing.</p></div></div>
          <Link className="sidebar-profile" to="/settings"><span className="avatar">{initials(profile.fullName || 'You')}</span><span><strong>{profile.fullName || 'Your profile'}</strong><small>{profile.citizenship || 'Add citizenship'}</small></span><SettingsIcon size={16} /></Link>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button menu-button" onClick={() => setMobileMenu(true)} aria-label="Open menu"><Menu size={21} /></button><div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{title}</strong></div></div>
          <form className="global-search" onSubmit={submitSearch}><Search size={16} /><input value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search roles, employers, cities…" aria-label="Global search" /><kbd>↵</kbd></form>
          <div className="topbar-right"><span className="feed-freshness"><span className="live-dot" />Updated {relativeDate(generatedAt).toLowerCase()}</span><Link className="icon-button notification-button" to="/safety" aria-label="Safety centre"><Bell size={19} /><span /></Link><Link className="avatar avatar-small" to="/settings">{initials(profile.fullName || 'You')}</Link></div>
        </header>

        <main className="content">
          <Suspense fallback={<div className="page loading-page"><span className="loading-spinner" /><p>Opening your workspace…</p></div>}><Routes>
            <Route path="/" element={<Dashboard onOpenJob={setSelectedJob} onTrack={setTrackJob} />} />
            <Route path="/jobs" element={<Jobs onOpenJob={setSelectedJob} onTrack={setTrackJob} />} />
            <Route path="/saved" element={<Saved onOpenJob={setSelectedJob} onTrack={setTrackJob} />} />
            <Route path="/applications" element={<Applications onOpenJob={setSelectedJob} />} />
            <Route path="/employers" element={<Employers />} />
            <Route path="/search" element={<SearchDesk />} />
            <Route path="/visa" element={<Visa />} />
            <Route path="/safety" element={<Safety />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<div className="page"><h1>Page not found</h1><Link className="button button-primary" to="/">Back to overview</Link></div>} />
          </Routes></Suspense>
        </main>
        <footer className="app-footer"><span><Globe2 size={14} />Built for your next country.</span><span>Research tool, not legal advice. Verify every offer independently.</span></footer>
      </div>

      <JobDrawer job={selectedJob} onClose={() => setSelectedJob(null)} onTrack={(job) => setTrackJob(job)} />
      <ApplicationModal open={Boolean(trackJob)} job={trackJob} onClose={() => setTrackJob(null)} />
      {toast && <div className={`toast toast-${toast.tone}`} role="status">{toast.tone === 'error' ? <CircleAlert size={18} /> : <CheckCircle2 size={18} />}<span>{toast.message}</span><button onClick={dismissToast} aria-label="Dismiss notification"><X size={15} /></button></div>}
    </div>
  )
}

export default function App() { return <AppShell /> }
