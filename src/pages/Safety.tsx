import { useMemo, useState } from 'react'
import { AlertTriangle, BadgeCheck, Building2, Check, CircleAlert, Copy, ExternalLink, Globe2, LockKeyhole, Mail, MessageCircleWarning, Search, ShieldCheck, WalletCards, X } from 'lucide-react'
import { copyText } from '../lib/format'
import { useApp } from '../store/AppContext'
import { Notice, PageHeader, SectionHeading } from '../components/ui'

const flags = [
  { id: 'fee', label: 'They ask me to pay for a visa, job, booking or documents', weight: 35, critical: true },
  { id: 'bank', label: 'They want my bank login, card details or a payment', weight: 35, critical: true },
  { id: 'pressure', label: 'They pressure me to act immediately or keep it secret', weight: 25, critical: true },
  { id: 'whatsapp', label: 'The whole process happens on WhatsApp or personal email', weight: 15, critical: false },
  { id: 'vague', label: 'The employer or legal contracting entity is vague', weight: 15, critical: false },
  { id: 'pay', label: 'The pay is unusually high for no experience or limited duties', weight: 12, critical: false },
  { id: 'mismatch', label: 'The company name does not match the venue or job ad', weight: 18, critical: false },
  { id: 'documents', label: 'They want passport or bank documents before a real interview', weight: 18, critical: false },
]
const verificationSteps = [
  { title: 'Find the official employer website', detail: 'Search the legal company name independently. Do not rely only on the link in the message.' },
  { title: 'Check the public register', detail: 'NZ: accredited employer list. AU: sponsor register and labour agreements. Europe: official company registers.' },
  { title: 'Match the legal entity', detail: 'The contract, visa nomination and career listing should name the same employer or a clearly explained host employer.' },
  { title: 'Verify the vacancy', detail: 'Find the role on the employer’s official career site or a major board with the same reference and location.' },
  { title: 'Interview through official channels', detail: 'Use a company email, scheduled video call and a named interviewer you can verify.' },
  { title: 'Get costs in writing', detail: 'Ask for a contract clause covering sponsorship, fees, flights, housing and any repayment terms.' },
]

export function Safety() {
  const { notify } = useApp()
  const [employer, setEmployer] = useState('')
  const [jobUrl, setJobUrl] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [official, setOfficial] = useState(false)
  const [written, setWritten] = useState(false)
  const [checked, setChecked] = useState<string[]>([])
  const score = useMemo(() => {
    let value = flags.filter((flag) => selected.includes(flag.id)).reduce((sum, flag) => sum + flag.weight, 0)
    if (official) value -= 12
    if (written) value -= 15
    return Math.max(0, Math.min(100, value))
  }, [official, selected, written])
  const critical = flags.some((flag) => flag.critical && selected.includes(flag.id))
  const verdict = critical || score >= 50 ? { label: 'High risk — stop and verify', tone: 'danger', description: 'Do not pay, send sensitive documents or book non-refundable travel. Verify independently and walk away if the employer cannot prove who it is.' } : score >= 20 ? { label: 'Proceed carefully', tone: 'warning', description: 'There are warning signs. Complete the verification checklist and ask for written evidence before sharing documents.' } : { label: 'No major flags selected', tone: 'success', description: 'This is not a safety guarantee. Still verify the employer, role, visa route and expense terms independently.' }
  const toggle = (id: string) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const toggleCheck = (title: string) => setChecked((current) => current.includes(title) ? current.filter((item) => item !== title) : [...current, title])
  const email = `Hello,\n\nBefore proceeding with the ${employer || '[employer]'} opportunity, please send:\n• the legal employing entity and registration number;\n• the official careers link or job reference;\n• written confirmation of visa sponsorship for this exact role;\n• a breakdown of employer-paid visa, relocation and housing costs;\n• the proposed contract and any repayment clauses.\n\nI do not pay recruitment or visa processing fees to agents.\n\nThank you.`

  return (
    <div className="page safety-page">
      <PageHeader eyebrow="Safety centre" title="Protect the move." description="Spot the patterns, verify the employer and keep your documents and money safe." />
      <div className="safety-hero"><div className="safety-hero-icon"><ShieldCheck size={38} /></div><div><h2>Your rule: verify first, pay nothing.</h2><p>Legitimate employers do not need you to fund a job offer. Keep every sponsorship and relocation promise in writing.</p></div><div className="safety-hero-stat"><strong>0</strong><span>recruitment fees</span></div></div>

      <div className="safety-layout">
        <section className="panel scam-checker">
          <div className="panel-heading"><div><span className="panel-icon panel-icon-orange"><Search size={18} /></span><h2>Quick risk checker</h2></div><span className="private-label"><LockKeyhole size={13} />Stays on your device</span></div>
          <p className="panel-intro">This tool highlights patterns. It cannot certify an employer as legitimate.</p>
          <div className="form-grid">
            <label className="field"><span>Employer or venue name</span><input value={employer} onChange={(event) => setEmployer(event.target.value)} placeholder="Name shown in the advert" /></label>
            <label className="field"><span>Job URL</span><input value={jobUrl} onChange={(event) => setJobUrl(event.target.value)} placeholder="https://…" /></label>
          </div>
          <h3 className="checker-subheading">Select anything that applies</h3>
          <div className="flag-list">{flags.map((flag) => <label key={flag.id} className={selected.includes(flag.id) ? 'selected' : ''}><input type="checkbox" checked={selected.includes(flag.id)} onChange={() => toggle(flag.id)} /><span className="custom-check">{selected.includes(flag.id) && <Check size={13} />}</span><span>{flag.label}</span>{flag.critical && <small>High risk</small>}</label>)}</div>
          <div className="positive-checks"><label><input type="checkbox" checked={official} onChange={(event) => setOfficial(event.target.checked)} /><span className="custom-check">{official && <Check size={13} />}</span>I found the role on the employer’s official site</label><label><input type="checkbox" checked={written} onChange={(event) => setWritten(event.target.checked)} /><span className="custom-check">{written && <Check size={13} />}</span>Sponsorship and costs are confirmed in writing</label></div>
          <div className={`risk-result risk-${verdict.tone}`}><div className="risk-score">{score}<span>/100</span></div><div><h3>{verdict.label}</h3><p>{verdict.description}</p></div></div>
          <button className="button button-secondary button-full" onClick={async () => { await copyText(email); notify('Verification email copied') }}><Mail size={16} />Copy verification email</button>
        </section>

        <aside className="safety-aside">
          <section className="panel red-flags-panel"><div className="panel-heading"><div><span className="panel-icon"><AlertTriangle size={18} /></span><h2>Patterns to avoid</h2></div></div><div className="red-flag-examples"><div><Building2 size={19} /><p><strong>Employer mismatch</strong>A venue listing that names an unrelated construction or trading company.</p></div><div><WalletCards size={19} /><p><strong>Upfront payment</strong>Requests for “visa processing”, “booking”, “medical” or “document” payments to an individual.</p></div><div><MessageCircleWarning size={19} /><p><strong>Too good to be true</strong>High pay, no experience and immediate overseas placement with vague duties.</p></div><div><Globe2 size={19} /><p><strong>Copied listings</strong>The same advert across unrelated domains with different company names.</p></div></div></section>
          <section className="panel verification-panel"><div className="panel-heading"><div><span className="panel-icon"><BadgeCheck size={18} /></span><h2>Employer verification</h2></div><span className="verification-count">{checked.length}/{verificationSteps.length}</span></div><div className="verification-list">{verificationSteps.map((step) => <label className={checked.includes(step.title) ? 'checked' : ''} key={step.title}><input type="checkbox" checked={checked.includes(step.title)} onChange={() => toggleCheck(step.title)} /><span className="custom-check">{checked.includes(step.title) && <Check size={13} />}</span><span><strong>{step.title}</strong><small>{step.detail}</small></span></label>)}</div></section>
        </aside>
      </div>
      <Notice tone="warning" title="Never send these to an unverified employer">Passport scans, bank statements, card details, passwords, one-time codes or money. A real offer can wait while you verify it.</Notice>
    </div>
  )
}
