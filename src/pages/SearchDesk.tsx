import { useMemo, useState } from 'react'
import { ArrowUpRight, Check, Compass, Copy, ExternalLink, Globe2, Search, Sparkles } from 'lucide-react'
import { countries } from '../data/countries'
import type { CountryCode, JobBoard } from '../types'
import { copyText } from '../lib/format'
import { useApp } from '../store/AppContext'
import { PageHeader, SectionHeading } from '../components/ui'

const roles = ['Bartender', 'Cocktail Bartender', 'Mixologist', 'Head Bartender', 'Bar Manager', 'Bar Supervisor']
const phrases = ['visa sponsorship', 'work permit', 'relocation assistance', 'employer paid relocation', 'sponsorship available']

function buildUrl(board: JobBoard, query: string) {
  try {
    const url = new URL(board.url)
    const candidates = ['keywords', 'q', 'term', 'search_string', 'query', 'haku', 'sokord', 'Keywords', 'keyword']
    let set = false
    for (const key of candidates) {
      if (url.searchParams.has(key)) {
        url.searchParams.set(key, query)
        set = true
        break
      }
    }
    if (!set && query) {
      const domain = url.hostname.toLowerCase()
      if (domain.includes('seek')) url.searchParams.set('keywords', query)
      else if (domain.includes('indeed')) url.searchParams.set('q', query)
      else if (domain.includes('reed')) url.searchParams.set('keywords', query)
      else if (domain.includes('irishjobs')) url.searchParams.set('keywords', query)
      else if (domain.includes('jobs.ie')) url.searchParams.set('Keywords', query)
      else if (domain.includes('infojobs')) url.searchParams.set('keyword', query)
      else if (domain.includes('oikotie')) url.searchParams.set('query', query)
      else if (domain.includes('duunitori')) url.searchParams.set('haku', query)
      else if (domain.includes('arbetsformedlingen')) url.searchParams.set('sokord', query)
      else url.searchParams.set('q', query)
    }
    return url.toString()
  } catch { return board.url }
}

export function SearchDesk() {
  const { notify } = useApp()
  const [countryCode, setCountryCode] = useState<CountryCode>('ie')
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['Bartender'])
  const [selectedPhrases, setSelectedPhrases] = useState<string[]>(['visa sponsorship'])
  const [custom, setCustom] = useState('')
  const country = countries.find((item) => item.code === countryCode)!
  const query = useMemo(() => [...selectedRoles, ...selectedPhrases, custom].filter(Boolean).join(' '), [custom, selectedPhrases, selectedRoles])
  const booleanQuery = useMemo(() => `(${selectedRoles.join(' OR ') || 'bartender'}) (${selectedPhrases.join(' OR ') || 'visa sponsorship'})${custom ? ` ${custom}` : ''}`, [custom, selectedPhrases, selectedRoles])
  const toggle = (value: string, list: string[], setter: (value: string[]) => void) => setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value])

  return (
    <div className="page search-desk-page">
      <PageHeader eyebrow="Search desk" title="Search wider. Stay precise." description="Build targeted bartending searches across trusted boards without losing the sponsorship requirement." />
      <div className="country-tabs">{countries.map((item) => <button key={item.code} className={countryCode === item.code ? 'active' : ''} onClick={() => setCountryCode(item.code)}><span>{item.flag}</span>{item.name}{item.priority === 1 && <small>Priority</small>}</button>)}</div>

      <div className="search-desk-layout">
        <section className="panel query-builder">
          <div className="panel-heading"><div><span className="panel-icon"><Sparkles size={18} /></span><h2>Build your search</h2></div><span className="country-pill">{country.flag} {country.name}</span></div>
          <div className="builder-section"><h3>1. Choose roles</h3><div className="chip-picker">{roles.map((role) => <button key={role} className={selectedRoles.includes(role) ? 'selected' : ''} onClick={() => toggle(role, selectedRoles, setSelectedRoles)}>{selectedRoles.includes(role) && <Check size={13} />}{role}</button>)}</div></div>
          <div className="builder-section"><h3>2. Add evidence phrases</h3><div className="chip-picker">{phrases.map((phrase) => <button key={phrase} className={selectedPhrases.includes(phrase) ? 'selected' : ''} onClick={() => toggle(phrase, selectedPhrases, setSelectedPhrases)}>{selectedPhrases.includes(phrase) && <Check size={13} />}{phrase}</button>)}</div></div>
          <div className="builder-section"><h3>3. Add a city, employer or keyword</h3><input value={custom} onChange={(event) => setCustom(event.target.value)} placeholder="e.g. Dublin, London, Queenstown, Sydney, Accor" /></div>
          <div className="query-preview"><span>Your search</span><strong>{query || 'Choose at least one role or phrase'}</strong><button className="icon-button" onClick={async () => { await copyText(query); notify('Search query copied') }} aria-label="Copy search query"><Copy size={16} /></button></div>
          <div className="boolean-tip"><Compass size={17} /><p><strong>For Google or LinkedIn:</strong> try <code>{booleanQuery}</code></p></div>
        </section>

        <section className="board-results">
          <SectionHeading title={`Search ${country.name}`} description={country.marketNote} />
          <div className="board-list">{country.boards.map((board) => <a className="board-card" href={buildUrl(board, query)} target="_blank" rel="noopener noreferrer" key={board.name}><div className="board-icon"><Globe2 size={21} /></div><div><h3>{board.name}</h3><p>{board.description}</p><small>{buildUrl(board, query)}</small></div><ArrowUpRight size={20} /></a>)}</div>
          <div className="search-rhythm"><Search size={20} /><div><h3>A simple weekly rhythm</h3><p>Search twice a week, save strong employers, and send one specific sponsorship question to each. Track every follow-up in Applications.</p></div></div>
        </section>
      </div>
    </div>
  )
}
