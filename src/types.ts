export type CountryCode = 'nz' | 'au' | 'ch' | 'es' | 'nl' | 'fi' | 'no' | 'se' | 'ie' | 'uk' | 'us' | 'ae'
export type RoleCategory = 'Bartender' | 'Cocktail Bartender / Mixologist' | 'Head Bartender' | 'Bar Manager / Supervisor' | 'Bar Staff'
export type SponsorshipEvidence = 'confirmed' | 'employer-signal' | 'not-stated' | 'ineligible'
export type RelocationEvidence = 'confirmed' | 'not-stated' | 'not-offered'
export type ApplicationStatus = 'research' | 'applied' | 'screening' | 'interview' | 'offer' | 'rejected' | 'withdrawn'

export interface EvidenceItem {
  label: string
  detail: string
  source?: string
}

export interface Job {
  id: string
  title: string
  employer: string
  workplace?: string
  country: CountryCode
  city: string
  region?: string
  roleCategory: RoleCategory
  employmentType: string
  description: string
  requirements?: string
  responsibilities?: string
  salary?: {
    min?: number
    max?: number
    currency?: string
    period?: string
  }
  postedAt: string
  lastCheckedAt: string
  sponsorship: {
    evidence: SponsorshipEvidence
    details: EvidenceItem[]
    note: string
  }
  relocation: {
    evidence: RelocationEvidence
    details: EvidenceItem[]
    note: string
  }
  source: {
    name: string
    listingUrl: string
    discoveryUrl: string
    kind: 'register-backed' | 'official-ats' | 'secondary'
  }
  applyUrl: string
  tags: string[]
  score: number
  active: boolean
  language?: string
  experienceLevel?: string
}

export interface Employer {
  id: string
  name: string
  country: CountryCode
  signal: 'accredited' | 'approved-sponsor' | 'labour-agreement' | 'watchlist'
  signalLabel: string
  detail: string
  careerUrl: string
  jobsUrl?: string
  sectors: string[]
  verifiedAt: string
  sourceUrl?: string
  priority?: boolean
}

export interface Application {
  id: string
  jobId?: string
  jobTitle: string
  employer: string
  country: CountryCode
  status: ApplicationStatus
  appliedDate?: string
  nextAction?: string
  nextActionDate?: string
  notes?: string
  contactName?: string
  contactEmail?: string
  salaryOffer?: string
  relocationTerms?: string
  url?: string
  createdAt: string
  updatedAt: string
}

export interface UserProfile {
  fullName: string
  email: string
  citizenship: string
  currentCountry: string
  workRights: 'none' | 'eu-efta' | 'uk' | 'other' | 'unsure'
  experienceYears: number
  roles: string[]
  languages: string[]
  availability: string
  linkedinUrl: string
  portfolioUrl: string
  minimumSalary: string
  sponsorshipOnly: boolean
  relocationRequired: boolean
}

export interface JobBoard {
  name: string
  url: string
  description: string
}

export interface Country {
  code: CountryCode
  name: string
  flag: string
  priority: 1 | 2 | 3
  currency: string
  language: string
  marketNote: string
  boards: JobBoard[]
  visaTitle: string
  visaSummary: string
  visaSteps: string[]
  visaCaveat: string
  officialUrl: string
}
