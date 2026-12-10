import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, BadgeCheck, Calculator, Copy, FileCheck2, Globe2, Landmark, Plane, ShieldCheck, Table } from 'lucide-react'
import { countries } from '../data/countries'
import type { CountryCode } from '../types'
import { copyText } from '../lib/format'
import { useApp } from '../store/AppContext'
import { Notice, PageHeader } from '../components/ui'

type CostStatus = 'unknown' | 'promised' | 'employer-paid' | 'candidate-paid'
const costItems = [
  { id: 'visa', label: 'Visa / permit application fees', icon: FileCheck2 },
  { id: 'nomination', label: 'Employer nomination or labour agreement costs', icon: Landmark },
  { id: 'flights', label: 'Flights to the destination', icon: Plane },
  { id: 'housing', label: 'Temporary accommodation or housing allowance', icon: Globe2 },
  { id: 'deposit', label: 'Housing deposit and agency fees', icon: ShieldCheck },
  { id: 'documents', label: 'Medical, police checks and document legalisation', icon: ShieldCheck },
  { id: 'luggage', label: 'Luggage or relocation shipment', icon: Plane },
  { id: 'insurance', label: 'Health or travel insurance before payroll starts', icon: BadgeCheck },
]

const salaryThresholds: Record<CountryCode, { country: string; flag: string; visa: string; threshold: string; annualLimit: number; note: string; currency: string }> = {
  ae: { country: 'United Arab Emirates', flag: '🇦🇪', visa: 'MOHRE Work Permit & Residence Visa', threshold: 'AED 60,000 / year (Tax-Free + housing & flights)', annualLimit: 60000, note: 'Employer must legally cover 100% of visa, medical, Emirates ID, flight, and housing costs.', currency: 'AED' },
  us: { country: 'United States', flag: '🇺🇸', visa: 'H-2B / H-1B / J-1', threshold: 'US$45,000 / year (Prevailing wage)', annualLimit: 45000, note: 'Employer must submit ETA-9142 labor certification and Form I-129 petition to USCIS.', currency: 'USD' },
  ie: { country: 'Ireland', flag: '🇮🇪', visa: 'General Employment Permit', threshold: '€34,000 / year', annualLimit: 34000, note: 'Applies to Bar Managers and Senior Mixologists filed with DETE.', currency: 'EUR' },
  uk: { country: 'United Kingdom', flag: '🇬🇧', visa: 'Skilled Worker Visa', threshold: '£38,700 / year (or SOC trade rate)', annualLimit: 38700, note: 'Requires Home Office Licensed Sponsor & Certificate of Sponsorship (CoS).', currency: 'GBP' },
  nz: { country: 'New Zealand', flag: '🇳🇿', visa: 'AEWV Work Visa', threshold: 'NZ$31.61 / hour (NZ$65,748/yr)', annualLimit: 65748, note: 'Employer must hold INZ Accreditation + approved Job Check.', currency: 'NZD' },
  au: { country: 'Australia', flag: '🇦🇺', visa: 'Skills in Demand 482 / DAMA', threshold: 'AU$73,150 / year (TSMIT)', annualLimit: 73150, note: 'Regional DAMA agreements offer salary & role concessions for bar supervisors.', currency: 'AUD' },
  ch: { country: 'Switzerland', flag: '🇨🇭', visa: 'Cantonal Permit B/L', threshold: 'CHF 50,000 / year (CHF 4,200/mo)', annualLimit: 50000, note: 'Subject to cantonal quota and local labour priority checks.', currency: 'CHF' },
  es: { country: 'Spain', flag: '🇪🇸', visa: 'Non-EU Work Permit', threshold: '€24,000 / year', annualLimit: 24000, note: 'Collective hospitality agreement terms apply to resort & hotel bars.', currency: 'EUR' },
  nl: { country: 'Netherlands', flag: '🇳🇱', visa: 'GVVA Single Permit', threshold: '€33,600 / year (€2,800/mo)', annualLimit: 33600, note: 'IND recognized sponsor path or standard labor market test.', currency: 'EUR' },
  fi: { country: 'Finland', flag: '🇫🇮', visa: 'Employed Person / Seasonal', threshold: '€16,788 / year (€1,399/mo)', annualLimit: 16788, note: 'TE-Office assessment; Lapland seasonal permits have streamlined rules.', currency: 'EUR' },
  no: { country: 'Norway', flag: '🇳🇴', visa: 'Skilled Worker Permit', threshold: 'NOK 480,900 / year', annualLimit: 480900, note: 'Must match official Norwegian tariff/union pay agreements.', currency: 'NOK' },
  se: { country: 'Sweden', flag: '🇸🇪', visa: 'Swedish Work Permit', threshold: 'SEK 341,760 / year (SEK 28,480/mo)', annualLimit: 341760, note: 'Must meet Swedish collective agreement wage and insurance standards.', currency: 'SEK' },
}

const message = (countryName: string) => `Hi,\n\nI'm very interested in opportunities in ${countryName}. My requirement is a role with employer-supported work authorisation and employer-paid relocation expenses.\n\nCould you please confirm whether this exact role includes:\n• the required visa/work permit sponsorship and nomination;\n• payment of visa, nomination, medical and police-check costs;\n• flights, temporary accommodation and help with the housing deposit;\n• any relocation allowance or repayment clause.\n\nI would appreciate written confirmation before proceeding.\n\nThank you.`

export function Visa() {
  const { notify, profile } = useApp()
  const [countryCode, setCountryCode] = useState<CountryCode>('ae')
  const country = countries.find((item) => item.code === countryCode)!
  const storageKey = `barpassport:v1:costs:${countryCode}`
  const [costs, setCosts] = useState<Record<string, CostStatus>>({})

  // Calculator State
  const [calcCountry, setCalcCountry] = useState<CountryCode>('ae')
  const [calcPeriod, setCalcPeriod] = useState<'year' | 'month' | 'hour'>('year')
  const [calcAmount, setCalcAmount] = useState<string>('72000')

  useEffect(() => {
    try { setCosts(JSON.parse(localStorage.getItem(storageKey) || '{}')) } catch { setCosts({}) }
  }, [storageKey])

  const paidCount = costItems.filter((item) => costs[item.id] === 'employer-paid').length
  const promisedCount = costItems.filter((item) => costs[item.id] === 'promised').length
  const progress = Math.round((paidCount / costItems.length) * 100)
  const setCostStatus = (id: string, value: CostStatus) => setCosts((current) => {
    const next = { ...current, [id]: value }
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* no-op */ }
    return next
  })
  const statusOptions: { value: CostStatus; label: string }[] = [{ value: 'unknown', label: 'Unknown' }, { value: 'promised', label: 'Promised verbally' }, { value: 'employer-paid', label: 'Employer-paid' }, { value: 'candidate-paid', label: 'I pay' }]
  const knownCount = useMemo(() => costItems.filter((item) => costs[item.id] && costs[item.id] !== 'unknown').length, [costs])

  // Calculation Result
  const calcResult = useMemo(() => {
    const val = Number.parseFloat(calcAmount)
    if (Number.isNaN(val) || val <= 0) return null
    let annual = val
    if (calcPeriod === 'hour') annual = val * 37.5 * 52
    if (calcPeriod === 'month') annual = val * 12
    const target = salaryThresholds[calcCountry]
    const meets = annual >= target.annualLimit
    return {
      annual: Math.round(annual),
      target,
      meets,
    }
  }, [calcAmount, calcCountry, calcPeriod])

  return (
    <div className="page visa-page">
      <PageHeader eyebrow="Visa & relocation desk" title="Understand the route before you move." description="Official guidance, salary threshold calculator, practical checklists and written questions for every target market." />
      <div className="country-tabs visa-country-tabs">{countries.map((item) => <button key={item.code} className={countryCode === item.code ? 'active' : ''} onClick={() => setCountryCode(item.code)}><span>{item.flag}</span>{item.name}</button>)}</div>

      <div className="visa-layout">
        <section className="visa-guide panel">
          <div className="visa-guide-header"><div className="country-flag-xl">{country.flag}</div><div><p className="eyebrow">{country.name} · {country.currency}</p><h2>{country.visaTitle}</h2></div></div>
          <p className="visa-summary">{country.visaSummary}</p>
          <div className="visa-steps">{country.visaSteps.map((step, index) => <div key={step}><span>{index + 1}</span><p>{step}</p></div>)}</div>
          <Notice tone="warning" title="Check the current rules">{country.visaCaveat}</Notice>
          <div className="official-links"><a className="button button-primary" href={country.officialUrl} target="_blank" rel="noopener noreferrer">Official government guidance<ArrowUpRight size={16} /></a><button className="button button-secondary" onClick={async () => { await copyText(message(country.name)); notify('Recruiter message copied') }}><Copy size={16} />Copy recruiter message</button></div>
          <p className="fine-print">BarPassport provides research and organisation tools, not legal advice. Immigration rules change; verify the current position with the relevant authority.</p>
        </section>

        <aside className="cost-panel panel">
          <div className="panel-heading"><div><span className="panel-icon panel-icon-orange"><Globe2 size={18} /></span><h2>Employer-paid checklist</h2></div><span className="cost-progress-label">{progress}%</span></div>
          <p className="panel-intro">Only mark “Employer-paid” when it is confirmed in writing.</p>
          <div className="progress-track cost-progress"><span style={{ width: `${progress}%` }} /></div>
          <div className="cost-summary"><span><strong>{paidCount}</strong> employer-paid</span><span><strong>{promisedCount}</strong> verbal promises</span><span><strong>{knownCount}/{costItems.length}</strong> discussed</span></div>
          <div className="cost-list">{costItems.map((item) => { const Icon = item.icon; const value = costs[item.id] ?? 'unknown'; return <div className={`cost-item cost-${value}`} key={item.id}><div className="cost-item-label"><Icon size={17} /><span>{item.label}</span></div><select aria-label={`Payment status for ${item.label}`} value={value} onChange={(event) => setCostStatus(item.id, event.target.value as CostStatus)}>{statusOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></div> })}</div>
          {profile.relocationRequired && <Notice tone={progress === 100 ? 'success' : 'info'} title={progress === 100 ? 'Checklist complete' : 'Your requirement is employer-paid relocation'}>{progress === 100 ? 'You have recorded written employer-paid coverage for every category. Confirm there are no repayment clauses.' : 'A verbal promise is a useful start, but request a contract clause or written breakdown.'}</Notice>}
        </aside>
      </div>

      {/* INTERACTIVE SALARY CALCULATOR */}
      <section className="dashboard-section" style={{ marginTop: '2.5rem' }}>
        <div className="panel" style={{ padding: '1.75rem' }}>
          <div className="panel-heading"><div><span className="panel-icon"><Calculator size={18} /></span><h2>Interactive Visa Salary Threshold Evaluator</h2></div></div>
          <p className="panel-intro" style={{ marginBottom: '1.5rem' }}>Enter any job offer or target salary to test if it legally meets work permit approval thresholds.</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
            <label className="field">
              <span>Target Country</span>
              <select value={calcCountry} onChange={(e) => setCalcCountry(e.target.value as CountryCode)}>
                {countries.map((item) => (
                  <option key={item.code} value={item.code}>{item.flag} {item.name}</option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Pay Period</span>
              <select value={calcPeriod} onChange={(e) => setCalcPeriod(e.target.value as any)}>
                <option value="year">Annual Salary</option>
                <option value="month">Monthly Salary</option>
                <option value="hour">Hourly Rate</option>
              </select>
            </label>

            <label className="field">
              <span>Offered Amount ({salaryThresholds[calcCountry].currency})</span>
              <input type="number" min="0" value={calcAmount} onChange={(e) => setCalcAmount(e.target.value)} placeholder="e.g. 72000" />
            </label>
          </div>

          {calcResult && (
            <div className={`notice notice-${calcResult.meets ? 'success' : 'warning'}`} style={{ padding: '1.25rem' }}>
              <BadgeCheck size={24} />
              <div>
                <strong style={{ fontSize: '1.1rem' }}>
                  {calcResult.meets ? `✅ Meets ${calcResult.target.country} ${calcResult.target.visa} threshold!` : `⚠️ Below standard ${calcResult.target.country} ${calcResult.target.visa} threshold`}
                </strong>
                <p style={{ marginTop: '0.5rem', marginBottom: '0.25rem' }}>
                  Your annualized offer: <strong>{calcResult.target.currency} {calcResult.annual.toLocaleString()}</strong> / year. Required threshold: <strong>{calcResult.target.threshold}</strong>.
                </p>
                <p style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                  {calcResult.target.note}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* STATIC THRESHOLD MATRIX TABLE */}
      <section className="dashboard-section threshold-section" style={{ marginTop: '2.5rem' }}>
        <div className="panel" style={{ padding: '1.5rem' }}>
          <div className="panel-heading"><div><span className="panel-icon"><Table size={18} /></span><h2>Visa Salary Threshold Reference (12 Target Markets)</h2></div></div>
          <p className="panel-intro" style={{ marginBottom: '1.25rem' }}>Non-EU and international candidates must meet legal minimum salary thresholds for work permit approval.</p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color, #e2e8f0)', color: 'var(--text-secondary, #64748b)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Country</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Visa Route</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Minimum Salary Threshold</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Key Permit Rule</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(salaryThresholds).map(([code, row]) => (
                  <tr key={code} style={{ borderBottom: '1px solid var(--border-color, #f1f5f9)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>{row.flag} {row.country}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>{row.visa}</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-lime-dark, #15803d)', fontWeight: 600 }}>{row.threshold}</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted, #64748b)' }}>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
