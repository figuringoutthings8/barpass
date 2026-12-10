import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowUpDown, BadgeCheck, BookmarkCheck, Compass, Filter, RotateCcw, Search, ShieldCheck, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { countries } from '../data/countries'
import { useApp } from '../store/AppContext'
import type { CountryCode, Job, RoleCategory } from '../types'
import { JobCard } from '../components/JobCard'
import { EmptyState, Notice, PageHeader } from '../components/ui'

type MatchMode = 'signals' | 'strict' | 'discovery' | 'all'
const roleOptions: RoleCategory[] = ['Bartender', 'Cocktail Bartender / Mixologist', 'Head Bartender', 'Bar Manager / Supervisor', 'Bar Staff']
const modeCopy: Record<MatchMode, { title: string; description: string }> = {
  signals: { title: 'Sponsor signals', description: 'Employer register-backed. Confirm the exact role and expenses.' },
  strict: { title: 'Fully confirmed', description: 'Posting states both sponsorship and relocation support.' },
  discovery: { title: 'Discovery', description: 'Official roles where sponsorship still needs to be requested.' },
  all: { title: 'All leads', description: 'Every active lead, including postings that require existing work rights.' },
}

export function Jobs({ onOpenJob, onTrack }: { onOpenJob: (job: Job) => void; onTrack: (job: Job) => void }) {
  const { jobs, savedIds, toggleSave, profile } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const [mode, setMode] = useState<MatchMode>('signals')
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [country, setCountry] = useState(searchParams.get('country') ?? 'all')
  const [role, setRole] = useState('all')
  const [employment, setEmployment] = useState('all')
  const [relocationOnly, setRelocationOnly] = useState(false)
  const [sort, setSort] = useState('recommended')
  const [mobileFilters, setMobileFilters] = useState(false)

  const active = useMemo(() => jobs.filter((job) => job.active), [jobs])
  const counts = useMemo(() => ({
    signals: active.filter((job) => ['confirmed', 'employer-signal'].includes(job.sponsorship.evidence)).length,
    strict: active.filter((job) => job.sponsorship.evidence === 'confirmed' && job.relocation.evidence === 'confirmed').length,
    discovery: active.filter((job) => job.sponsorship.evidence === 'not-stated').length,
    all: active.length,
  }), [active])

  useEffect(() => {
    const nextCountry = searchParams.get('country') ?? 'all'
    setCountry(nextCountry)
    const nextSearch = searchParams.get('q') ?? ''
    setSearch(nextSearch)
    const nextMode = searchParams.get('mode') as MatchMode | null
    if (nextMode) {
      setMode(nextMode)
    } else if (nextSearch || nextCountry !== 'all') {
      setMode('all')
    }
  }, [searchParams])

  const results = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = active.filter((job) => {
      const sponsor = job.sponsorship.evidence
      if (mode === 'signals' && !['confirmed', 'employer-signal'].includes(sponsor)) return false
      if (mode === 'strict' && (sponsor !== 'confirmed' || job.relocation.evidence !== 'confirmed')) return false
      if (mode === 'discovery' && sponsor !== 'not-stated') return false
      if (country !== 'all' && job.country !== country) return false
      if (role !== 'all' && job.roleCategory !== role) return false
      if (employment !== 'all' && job.employmentType.toLowerCase() !== employment.toLowerCase()) return false
      if (relocationOnly && job.relocation.evidence !== 'confirmed') return false
      if (query) {
        const haystack = `${job.title} ${job.employer} ${job.workplace ?? ''} ${job.city} ${job.region ?? ''} ${job.description.slice(0, 2500)} ${job.tags.join(' ')}`.toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })
    return filtered.sort((a, b) => {
      if (sort === 'newest') return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
      if (sort === 'employer') return a.employer.localeCompare(b.employer)
      if (sort === 'country') return a.country.localeCompare(b.country) || b.score - a.score
      return b.score - a.score
    })
  }, [active, country, employment, mode, relocationOnly, role, search, sort])

  const hasFilters = Boolean(search || country !== 'all' || role !== 'all' || employment !== 'all' || relocationOnly)
  const clearFilters = () => {
    setSearch(''); setCountry('all'); setRole('all'); setEmployment('all'); setRelocationOnly(false); setSort('recommended'); setSearchParams({})
  }

  const setCountryFilter = (value: string) => {
    setCountry(value)
    const next = new URLSearchParams(searchParams)
    if (value === 'all') next.delete('country'); else next.set('country', value)
    
    // Auto-adjust mode if current mode has 0 jobs for this country
    if (value !== 'all') {
      const countInCurrentMode = active.filter((job) => {
        if (mode === 'signals' && !['confirmed', 'employer-signal'].includes(job.sponsorship.evidence)) return false
        if (mode === 'strict' && (job.sponsorship.evidence !== 'confirmed' || job.relocation.evidence !== 'confirmed')) return false
        if (mode === 'discovery' && job.sponsorship.evidence !== 'not-stated') return false
        return job.country === value
      }).length
      if (countInCurrentMode === 0) {
        setMode('all')
      }
    }
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="page jobs-page">
      <PageHeader eyebrow="Opportunity feed" title="Find your next bartending role." description="Every lead carries its evidence. Filter hard, apply with confidence." actions={<button className="button button-secondary mobile-filter-button" onClick={() => setMobileFilters((value) => !value)}><SlidersHorizontal size={17} />Filters</button>} />

      <div className="feed-status"><span className="live-dot" /><span>Live curated feed</span><span className="dot-separator">•</span><span>{active.length} active bartending listings</span><span className="dot-separator">•</span><span>Updated daily</span></div>

      <div className="country-tabs" style={{ marginBottom: '1rem' }}>
        <button className={country === 'all' ? 'active' : ''} onClick={() => setCountryFilter('all')}>🌍 All Markets</button>
        {countries.map((item) => (
          <button key={item.code} className={country === item.code ? 'active' : ''} onClick={() => setCountryFilter(item.code)}>
            <span>{item.flag}</span>{item.name}
          </button>
        ))}
      </div>

      <div className="mode-tabs" role="tablist" aria-label="Evidence mode">
        {(Object.keys(modeCopy) as MatchMode[]).map((item) => <button key={item} role="tab" aria-selected={mode === item} className={mode === item ? 'active' : ''} onClick={() => setMode(item)}>{item === 'signals' && <BadgeCheck size={16} />}{item === 'strict' && <ShieldCheck size={16} />}{item === 'discovery' && <Compass size={16} />}{item === 'all' && <Filter size={16} />}<span>{modeCopy[item].title}</span><small>{counts[item]}</small></button>)}
      </div>
      <div className="mode-description"><Sparkles size={15} /><span>{modeCopy[mode].description}</span></div>

      <div className="jobs-layout">
        <aside className={`filters-panel ${mobileFilters ? 'filters-open' : ''}`}>
          <div className="filters-heading"><h2><SlidersHorizontal size={17} />Filters</h2>{hasFilters && <button className="text-button" onClick={clearFilters}><RotateCcw size={14} />Reset</button>}</div>
          <label className="field search-field"><span>Search</span><div className="input-with-icon"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Role, employer, city…" /></div></label>
          <label className="field"><span>Country</span><select value={country} onChange={(event) => setCountryFilter(event.target.value)}><option value="all">All markets</option>{countries.map((item) => <option key={item.code} value={item.code}>{item.flag} {item.name}{item.priority === 1 ? ' · Priority' : ''}</option>)}</select></label>
          <label className="field"><span>Role type</span><select value={role} onChange={(event) => setRole(event.target.value)}><option value="all">All bartending roles</option>{roleOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="field"><span>Employment</span><select value={employment} onChange={(event) => setEmployment(event.target.value)}><option value="all">Any contract</option><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Casual</option><option>Permanent</option><option>Not stated</option></select></label>
          <label className="switch-field"><input type="checkbox" checked={relocationOnly} onChange={(event) => setRelocationOnly(event.target.checked)} /><span className="switch" /><span><strong>Relocation stated</strong><small>Only show explicit relocation support</small></span></label>
          <div className="filter-note"><ShieldCheck size={18} /><p>{profile.relocationRequired ? 'Your profile requires employer-paid relocation. Any “not stated” result still needs written confirmation.' : 'Relocation support is not currently required by your profile. Keep checking the cost evidence.'}</p></div>
        </aside>

        <section className="results-panel">
          <div className="results-toolbar"><div><strong>{results.length}</strong> {results.length === 1 ? 'opportunity' : 'opportunities'}<span className="results-subtitle"> · {modeCopy[mode].title}</span></div><label className="sort-control"><ArrowUpDown size={15} /><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommended">Recommended</option><option value="newest">Newest first</option><option value="employer">Employer A–Z</option><option value="country">Country</option></select></label></div>
          {hasFilters && <div className="active-filters">{country !== 'all' && <button onClick={() => setCountryFilter('all')}>{countries.find((item) => item.code === country)?.flag} {countries.find((item) => item.code === country)?.name}<X size={12} /></button>}{role !== 'all' && <button onClick={() => setRole('all')}>{role}<X size={12} /></button>}{employment !== 'all' && <button onClick={() => setEmployment('all')}>{employment}<X size={12} /></button>}{relocationOnly && <button onClick={() => setRelocationOnly(false)}>Relocation stated<X size={12} /></button>}{search && <button onClick={() => setSearch('')}>“{search}”<X size={12} /></button>}</div>}

          {mode === 'strict' && counts.strict === 0 && <Notice tone="warning" title="No posting currently clears your strict filter">That is a useful result. BarPassport will not turn an employer accreditation into a promise of sponsorship or paid relocation. Explore sponsor signals and ask for written confirmation.</Notice>}

          <div className="job-list">
            {results.map((job) => <JobCard key={job.id} job={job} saved={savedIds.includes(job.id)} onSave={() => toggleSave(job.id)} onOpen={() => onOpenJob(job)} />)}
          </div>
          {results.length === 0 && <EmptyState title="No roles match this view" description={mode === 'strict' ? 'No posting currently states both sponsorship and relocation. Try sponsor signals to find employers worth contacting.' : 'Try another market, broaden the role type or reset your filters.'} action={<button className="button button-primary" onClick={() => { clearFilters(); setMode('all') }}><RotateCcw size={16} />Show all active opportunities</button>} icon={<BookmarkCheck size={28} />} />}
          {results.length > 0 && <div className="feed-end"><ShieldCheck size={17} /><span>You’re up to date. The feed refreshes daily through GitHub Actions.</span></div>}
        </section>
      </div>
    </div>
  )
}
