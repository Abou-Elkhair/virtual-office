export type Lang = 'ar' | 'en'
export type UsersMode = 'solo' | 'team' | 'team_clients'
export type PersonKind = 'employee' | 'persona' | 'ai'
export type PersonRole = 'owner' | 'member' | 'client'
export type Availability = 'available' | 'busy' | 'away'
export type TaskStatus = 'new' | 'in_progress' | 'in_review' | 'done'
export type LeadStage = 'new' | 'contacted' | 'proposal' | 'won' | 'lost'
export type Goal = 'delivery' | 'team' | 'sales' | 'clients'
export type ViewMode = '3d' | '2d'

export interface Zone {
  x: number
  z: number
  w: number
  d: number
}

export interface Department {
  id: string
  name: string
  color: string
  isDemo: boolean
}

export interface Deliverable {
  what: string
  to: string
}

export interface Person {
  id: string
  name: string
  title: string
  departmentIds: string[]
  responsibilities: string[]
  deliverables: Deliverable[]
  kind: PersonKind
  role: PersonRole
  availability: Availability
  color: string
  email: string
  projectId?: string
  notes: string
  isDemo: boolean
  updatedAt: string
}

export interface Handoff {
  id: string
  at: string
  fromPersonId: string
  fromDepartmentId: string
  toPersonId: string
  toDepartmentId: string
  delivered: string
  nextStep: string
}

export interface TaskUpdate {
  at: string
  text: string
  byPersonId?: string
}

export interface Task {
  id: string
  title: string
  projectId: string
  assigneeId: string
  departmentId: string
  dueDate: string
  status: TaskStatus
  requiredOutput: string
  needsOwnerDecision: boolean
  handoffs: Handoff[]
  updates: TaskUpdate[]
  isDemo: boolean
  createdAt: string
  updatedAt: string
}

export interface Project {
  id: string
  name: string
  isDemo: boolean
}

export interface Lead {
  id: string
  name: string
  company: string
  stage: LeadStage
  lastContact: string
  nextAction: string
  nextActionDate: string
  isDemo: boolean
}

export interface BusinessProfile {
  companyName: string
  field: string
  usersMode: UsersMode
  goals: Goal[]
  language: Lang
  primaryColor: string
  accentColor: string
  logoText: string
}

export interface ViewAs {
  role: PersonRole
  personId?: string
  projectId?: string
}

export interface AppState {
  version: number
  profile: BusinessProfile
  departments: Department[]
  people: Person[]
  projects: Project[]
  tasks: Task[]
  leads: Lead[]
  viewAs: ViewAs
  viewMode: ViewMode
}
