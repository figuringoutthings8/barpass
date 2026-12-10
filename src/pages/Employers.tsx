import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, BadgeCheck, Building2, Compass, ExternalLink, Globe2, RotateCcw, Search, ShieldCheck } from 'lucide-react'
import { employers } from '../data/employers'
import { countries } from '../data/countries'
import { useApp } from '../store/AppContext'
import { EmptyState, PageHeader, StatCard } from '../components/ui'

export function Employers() {
  const { jobs } = useApp()
  const [search, setSearch] = useState('')
  const [country, setCountry] = useState('all')
  const [signal, setSignal] = useState('all')
  const filtered = useMemo(() => employers.filter((employer) => {
    if (country !== 'all' && employer.country !== country) return false
    if (signal !== 'all' && employer.signal !== signal) return false
    const query = search.trim().toLowerCase()
    return !query || `${employer.name} ${employer.detail} ${employer.sectors.join(' ')}`.toLowerCase().includes(query)
  }).sort((a, b) => Number(Boolean(b.priority)) - Number(Boolean(a.priority)) || a.name.localeCompare(b.name)), [country, search, signal])
  const registerBacked = employers.filter((employer) => employer.signal !== 'watchlist').length
  const watchlist = employers.filter((employer) => employer.signal === 'watchlist').length

  const clearFilters = () => {
    setSearch('')
    setCountry('all')
    setSignal('all')
  }

  return (
    <div className="page employers-page">
      <PageHeader eyebrow="Employer radar" title="Know who can sponsor." description="Register-backed employers first, then a researched watchlist across every target market." />
      <section className="stats-grid">
        <StatCard label="Register-backed employers" value={registerBacked} hint="UK, IE, NZ and AU public evidence" icon={<BadgeCheck size={19} />} tone="green" />
        <StatCard label="Watchlist employers" value={watchlist} hint="Sponsorship still to confirm" icon={<Compass size={19} />} tone="orange" />
        <StatCard label="Markets covered" value={countries.length} hint="Official career routes" icon={<Globe2 size={19} />} tone="blue" />
        <StatCard label="Employer feed links" value={employers.filter((employer) => employer.jobsUrl).length} hint="Direct career destinations" icon={<Building2 size={19} />} tone="lime" />
      </section>
      <div className="employer-toolbar">
        <label className="input-with-icon"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search employer, sector or market…" /></label>
        <select value={country} onChange={(event) => setCountry(event.target.value)}><option value="all">All markets</option>{countries.map((item) => <option value={item.code} key={item.code}>{item.flag} {item.name}</option>)}</select>
        <select value={signal} onChange={(event) => setSignal(event.target.value)}><option value="all">All evidence levels</option><option value="accredited">Accredited employer</option><option value="approved-sponsor">Approved sponsor</option><option value="labour-agreement">Labour agreement</option><option value="watchlist">Watchlist</option></select>
      </div>
      <div className="employer-grid">
        {filtered.map((employer) => {
          const countryInfo = countries.find((item) => item.code === employer.country)!
          const jobCount = jobs.filter((job) => job.active && job.employer.toLowerCase().includes(employer.name.toLowerCase().split('/')[0].trim())).length
          const verified = employer.signal !== 'watchlist'
          return <article className="employer-card" key={employer.id}>
            <div className="employer-card-top"><div className="employer-logo">{employer.name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('')}</div><span className={`evidence-chip ${verified ? 'verified' : 'watchlist'}`}>{verified ? <BadgeCheck size={14} /> : <Compass size={14} />}{employer.signalLabel}</span></div>
            <div className="employer-country">{countryInfo.flag} {countryInfo.name}{employer.priority && <span>Priority market</span>}</div>
            <h2>{employer.name}</h2><p>{employer.detail}</p>
            <div className="sector-tags">{employer.sectors.map((sector) => <span key={sector}>{sector}</span>)}</div>
            <div className="employer-card-footer"><span>{jobCount > 0 ? `${jobCount} matching ${jobCount === 1 ? 'role' : 'roles'}` : `Checked ${employer.verifiedAt}`}</span><div><a href={employer.jobsUrl ?? employer.careerUrl} target="_blank" rel="noopener noreferrer">Careers<ArrowUpRight size={14} /></a>{jobCount > 0 && <Link to={`/jobs?q=${encodeURIComponent(employer.name.split('/')[0].trim())}`}>View roles<ArrowUpRight size={14} /></Link>}</div></div>
            {employer.sourceUrl && <a className="employer-source" href={employer.sourceUrl} target="_blank" rel="noopener noreferrer"><ShieldCheck size={13} />Public register evidence<ExternalLink size={11} /></a>}
          </article>
        })}
      </div>
      {filtered.length === 0 && <EmptyState title="No employers match" description="Try another market or evidence level." action={<button className="button button-primary" onClick={clearFilters}><RotateCcw size={16} />Reset filters</button>} />}
    </div>
  )
}
