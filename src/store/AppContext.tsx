import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Application, Job, UserProfile } from '../types'
import feedUrl from '../data/jobs.json?url'

type FeedPayload = typeof import('../data/jobs.json')
const emptyStats = { total: 0, sponsorSignals: 0, confirmedSponsorship: 0, confirmedRelocation: 0, discovery: 0 }

export const defaultProfile: UserProfile = {
  fullName: '', email: '', citizenship: '', currentCountry: '', workRights: 'unsure', experienceYears: 0,
  roles: ['Bartender'], languages: ['English'], availability: '', linkedinUrl: '', portfolioUrl: '',
  minimumSalary: '', sponsorshipOnly: true, relocationRequired: true,
}

interface Toast { id: number; message: string; tone: 'success' | 'info' | 'error' }
interface AppContextValue {
  jobs: Job[]
  generatedAt: string
  feedStats: FeedPayload['stats']
  feedWarnings: string[]
  loading: boolean
  feedError: string
  reloadFeed: () => void
  savedIds: string[]
  applications: Application[]
  profile: UserProfile
  toast?: Toast
  isSaved: (id: string) => boolean
  toggleSave: (id: string) => void
  addApplication: (application: Application) => void
  updateApplication: (id: string, patch: Partial<Application>) => void
  removeApplication: (id: string) => void
  updateProfile: (patch: Partial<UserProfile>) => void
  notify: (message: string, tone?: Toast['tone']) => void
  dismissToast: () => void
  exportData: () => void
  importData: (raw: string) => boolean
  resetData: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored ? JSON.parse(stored) as T : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage can be unavailable in private browsing. */ }
  }, [key, value])
  return [value, setValue] as const
}

const makeId = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`

export function AppProvider({ children }: { children: ReactNode }) {
  const [savedIds, setSavedIds] = usePersistentState<string[]>('barpassport:v1:saved', [])
  const [applications, setApplications] = usePersistentState<Application[]>('barpassport:v1:applications', [])
  const [profile, setProfile] = usePersistentState<UserProfile>('barpassport:v1:profile', defaultProfile)
  const [toast, setToast] = useState<Toast>()
  const [feedData, setFeedData] = useState<FeedPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [feedError, setFeedError] = useState('')

  const reloadFeed = useCallback(() => {
    setLoading(true)
    setFeedError('')
    fetch(feedUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Feed request failed (${response.status})`)
        return response.json() as Promise<FeedPayload>
      })
      .then((payload) => setFeedData(payload))
      .catch(() => setFeedError('The job feed could not be loaded. Check your connection and try again.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { reloadFeed() }, [reloadFeed])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(undefined), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    setToast({ id: Date.now(), message, tone })
  }, [])

  const toggleSave = useCallback((id: string) => {
    setSavedIds((current) => {
      const exists = current.includes(id)
      notify(exists ? 'Removed from saved jobs' : 'Job saved to your shortlist', exists ? 'info' : 'success')
      return exists ? current.filter((item) => item !== id) : [id, ...current]
    })
  }, [notify, setSavedIds])

  const addApplication = useCallback((application: Application) => {
    setApplications((current) => [application, ...current])
    notify('Application added to your tracker')
  }, [notify, setApplications])

  const updateApplication = useCallback((id: string, patch: Partial<Application>) => {
    setApplications((current) => current.map((item) => item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item))
    notify('Application updated')
  }, [notify, setApplications])

  const removeApplication = useCallback((id: string) => {
    setApplications((current) => current.filter((item) => item.id !== id))
    notify('Application removed', 'info')
  }, [notify, setApplications])

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((current) => ({ ...current, ...patch }))
  }, [setProfile])

  const exportData = useCallback(() => {
    const payload = { version: 1, exportedAt: new Date().toISOString(), savedIds, applications, profile }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `barpassport-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    notify('Backup downloaded')
  }, [applications, notify, profile, savedIds])

  const importData = useCallback((raw: string) => {
    try {
      const payload = JSON.parse(raw)
      if (payload.version !== 1 || !Array.isArray(payload.savedIds) || !Array.isArray(payload.applications) || typeof payload.profile !== 'object') {
        throw new Error('Invalid backup')
      }
      setSavedIds(payload.savedIds.filter((id: unknown) => typeof id === 'string'))
      setApplications(payload.applications)
      setProfile({ ...defaultProfile, ...payload.profile })
      notify('Backup imported')
      return true
    } catch {
      notify('That file is not a valid BarPassport backup', 'error')
      return false
    }
  }, [notify, setApplications, setProfile, setSavedIds])

  const resetData = useCallback(() => {
    setSavedIds([])
    setApplications([])
    setProfile(defaultProfile)
    notify('Your local data has been reset', 'info')
  }, [notify, setApplications, setProfile, setSavedIds])

  const value = useMemo<AppContextValue>(() => ({
    jobs: (feedData?.jobs ?? []) as unknown as Job[],
    generatedAt: feedData?.generatedAt ?? '',
    feedStats: feedData?.stats ?? emptyStats,
    feedWarnings: feedData?.warnings ?? [],
    loading, feedError, reloadFeed,
    savedIds, applications, profile, toast,
    isSaved: (id: string) => savedIds.includes(id),
    toggleSave, addApplication, updateApplication, removeApplication, updateProfile,
    notify, dismissToast: () => setToast(undefined), exportData, importData, resetData,
  }), [applications, exportData, feedData, feedError, importData, loading, notify, profile, reloadFeed, removeApplication, resetData, savedIds, toast, toggleSave, updateApplication, updateProfile])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}

export const applicationId = makeId
