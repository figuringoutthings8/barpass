import { useEffect, useRef, useState } from 'react'
import { Check, Database, Download, HardDrive, LockKeyhole, RefreshCw, Save, ShieldCheck, Trash2, Upload, UserRound } from 'lucide-react'
import { countries } from '../data/countries'
import type { UserProfile } from '../types'
import { useApp } from '../store/AppContext'
import { Notice, PageHeader, SectionHeading } from '../components/ui'

const roleOptions = ['Bartender', 'Cocktail Bartender / Mixologist', 'Head Bartender', 'Bar Manager / Supervisor', 'Bar Staff']

export function Settings() {
  const { profile, updateProfile, exportData, importData, resetData, generatedAt, feedStats, feedWarnings, notify } = useApp()
  const [draft, setDraft] = useState<UserProfile>(profile)
  const [languageText, setLanguageText] = useState(profile.languages.join(', '))
  const fileRef = useRef<HTMLInputElement>(null)
  useEffect(() => { setDraft(profile); setLanguageText(profile.languages.join(', ')) }, [profile])
  const patch = (value: Partial<UserProfile>) => setDraft((current) => ({ ...current, ...value }))
  const normalizedDraft = { ...draft, languages: languageText.split(',').map((item) => item.trim()).filter(Boolean) }
  const dirty = JSON.stringify(normalizedDraft) !== JSON.stringify(profile)
  const save = () => { updateProfile(normalizedDraft); notify('Profile saved on this device') }

  return (
    <div className="page settings-page">
      <PageHeader eyebrow="Settings" title="Make BarPassport yours." description="Your profile and application data stay in this browser. Nothing is sent to a server." actions={<button className="button button-primary" onClick={save} disabled={!dirty}><Save size={16} />{dirty ? 'Save profile' : 'Saved'}</button>} />
      <div className="settings-layout">
        <section className="panel profile-form-panel">
          <div className="panel-heading"><div><span className="panel-icon"><UserRound size={18} /></span><h2>Profile & preferences</h2></div>{dirty && <span className="unsaved-dot">Unsaved changes</span>}</div>
          <div className="form-grid">
            <label className="field"><span>Full name</span><input value={draft.fullName} onChange={(event) => patch({ fullName: event.target.value })} placeholder="Your name" /></label>
            <label className="field"><span>Email</span><input type="email" value={draft.email} onChange={(event) => patch({ email: event.target.value })} placeholder="you@example.com" /></label>
            <label className="field"><span>Citizenship(s)</span><input value={draft.citizenship} onChange={(event) => patch({ citizenship: event.target.value })} placeholder="e.g. India, United Kingdom" /></label>
            <label className="field"><span>Current country</span><input value={draft.currentCountry} onChange={(event) => patch({ currentCountry: event.target.value })} placeholder="Where you live now" /></label>
            <label className="field"><span>Existing work rights</span><select value={draft.workRights} onChange={(event) => patch({ workRights: event.target.value as UserProfile['workRights'] })}><option value="unsure">Not sure</option><option value="none">No target-country rights</option><option value="eu-efta">EU / EFTA citizenship</option><option value="uk">UK citizenship</option><option value="other">Other rights</option></select></label>
            <label className="field"><span>Hospitality experience</span><div className="input-suffix"><input type="number" min="0" max="50" value={draft.experienceYears} onChange={(event) => patch({ experienceYears: Number(event.target.value) })} /><span>years</span></div></label>
            <label className="field field-full"><span>Target roles</span><div className="chip-picker">{roleOptions.map((role) => <button type="button" key={role} className={draft.roles.includes(role) ? 'selected' : ''} onClick={() => patch({ roles: draft.roles.includes(role) ? draft.roles.filter((item) => item !== role) : [...draft.roles, role] })}>{draft.roles.includes(role) && <Check size={13} />}{role}</button>)}</div></label>
            <label className="field field-full"><span>Languages</span><input value={languageText} onChange={(event) => setLanguageText(event.target.value)} placeholder="English, Spanish, French…" /></label>
            <label className="field"><span>Availability</span><input value={draft.availability} onChange={(event) => patch({ availability: event.target.value })} placeholder="e.g. From March 2027" /></label>
            <label className="field"><span>Minimum salary expectation</span><input value={draft.minimumSalary} onChange={(event) => patch({ minimumSalary: event.target.value })} placeholder="e.g. EUR 28/hour + tips" /></label>
            <label className="field field-full"><span>LinkedIn</span><input value={draft.linkedinUrl} onChange={(event) => patch({ linkedinUrl: event.target.value })} placeholder="https://linkedin.com/in/…" /></label>
            <label className="field field-full"><span>Portfolio or CV link</span><input value={draft.portfolioUrl} onChange={(event) => patch({ portfolioUrl: event.target.value })} placeholder="https://…" /></label>
          </div>
          <div className="preference-toggles"><label className="switch-field"><input type="checkbox" checked={draft.sponsorshipOnly} onChange={(event) => patch({ sponsorshipOnly: event.target.checked })} /><span className="switch" /><span><strong>Sponsorship only</strong><small>Prioritise roles with employer register evidence.</small></span></label><label className="switch-field"><input type="checkbox" checked={draft.relocationRequired} onChange={(event) => patch({ relocationRequired: event.target.checked })} /><span className="switch" /><span><strong>Employer-paid relocation required</strong><small>Show cost coverage prompts throughout the app.</small></span></label></div>
          <div className="form-actions"><button className="button button-primary" onClick={save} disabled={!dirty}><Save size={16} />Save profile</button></div>
        </section>

        <aside className="settings-aside">
          <section className="panel data-panel"><div className="panel-heading"><div><span className="panel-icon"><HardDrive size={18} /></span><h2>Your data</h2></div><LockKeyhole size={17} /></div><p className="panel-intro">Saved jobs, applications and preferences are stored locally in this browser.</p><div className="data-actions"><button className="button button-secondary button-full" onClick={exportData}><Download size={16} />Download backup</button><button className="button button-secondary button-full" onClick={() => fileRef.current?.click()}><Upload size={16} />Import backup</button><input ref={fileRef} type="file" accept="application/json" hidden onChange={async (event) => { const file = event.target.files?.[0]; if (file) importData(await file.text()); event.target.value = '' }} /><button className="button button-danger-ghost button-full" onClick={() => { if (window.confirm('Reset all saved jobs, applications and profile settings on this device? This cannot be undone.')) resetData() }}><Trash2 size={16} />Reset local data</button></div></section>
          <section className="panel feed-panel"><div className="panel-heading"><div><span className="panel-icon"><RefreshCw size={18} /></span><h2>Feed status</h2></div><span className="live-dot" /></div><div className="feed-detail"><span>Last generated</span><strong>{new Date(generatedAt).toLocaleString('en-AU')}</strong></div><div className="feed-detail"><span>Active listings</span><strong>{feedStats.total}</strong></div><div className="feed-detail"><span>Sponsor signals</span><strong>{feedStats.sponsorSignals}</strong></div><div className="feed-detail"><span>Official discovery roles</span><strong>{feedStats.discovery}</strong></div>{feedWarnings.length > 0 && <Notice tone="warning" title="Some sources need attention">{feedWarnings.join(' ')}</Notice>}<p className="fine-print">Public feeds can change or expire. Always verify the live posting before applying.</p></section>
          <section className="panel privacy-panel"><ShieldCheck size={23} /><div><h3>Privacy by default</h3><p>No account, no tracking pixels and no CV upload. Your personal data never leaves this device unless you export it.</p></div></section>
        </aside>
      </div>
    </div>
  )
}
