import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { makeSeed } from './seed'
import { translate } from './i18n'
import type { AppState, Lang } from './types'

const STORAGE_KEY = 'virtual-office.state.v1'

export function defaultViewMode(): '3d' | '2d' {
  if (typeof window === 'undefined') return '3d'
  const nav = navigator as Navigator & { deviceMemory?: number }
  const small = window.innerWidth < 860
  const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2
  const touchOnly = window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1100
  return small || lowMemory || touchOnly ? '2d' : '3d'
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed && parsed.version === 1 && parsed.profile && Array.isArray(parsed.people)) {
        return {
          ...parsed,
          departments: parsed.departments ?? [],
          projects: parsed.projects ?? [],
          tasks: parsed.tasks ?? [],
          leads: parsed.leads ?? [],
          viewAs: parsed.viewAs ?? { role: 'owner' },
          viewMode: parsed.viewMode === '2d' ? '2d' : parsed.viewMode === '3d' ? '3d' : defaultViewMode(),
        }
      }
    }
  } catch (err) {
    console.warn('Could not read saved state, starting from demo data.', err)
  }
  return makeSeed(defaultViewMode())
}

interface StoreValue {
  state: AppState
  update: (recipe: (s: AppState) => AppState) => void
  t: (key: string, vars?: Record<string, string | number>) => string
  lang: Lang
  savedAt: string | null
  resetAll: () => void
  deleteDemo: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const first = useRef(true)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      setSavedAt(new Date().toISOString())
    } catch (err) {
      console.warn('Could not save state.', err)
    }
  }, [state])

  const update = useCallback((recipe: (s: AppState) => AppState) => {
    setState((prev) => recipe(prev))
  }, [])

  const resetAll = useCallback(() => {
    setState(makeSeed(defaultViewMode()))
  }, [])

  const deleteDemo = useCallback(() => {
    setState((prev) => {
      const demoDeptIds = new Set(prev.departments.filter((d) => d.isDemo).map((d) => d.id))
      const demoPersonIds = new Set(prev.people.filter((p) => p.isDemo).map((p) => p.id))
      const demoProjectIds = new Set(prev.projects.filter((p) => p.isDemo).map((p) => p.id))
      const departments = prev.departments.filter((d) => !d.isDemo)
      const people = prev.people
        .filter((p) => !p.isDemo)
        .map((p) => ({ ...p, departmentIds: p.departmentIds.filter((id) => !demoDeptIds.has(id)) }))
      const projects = prev.projects.filter((p) => !p.isDemo)
      const tasks = prev.tasks
        .filter((t) => !t.isDemo)
        .map((t) => ({
          ...t,
          projectId: demoProjectIds.has(t.projectId) ? '' : t.projectId,
          assigneeId: demoPersonIds.has(t.assigneeId) ? '' : t.assigneeId,
          departmentId: demoDeptIds.has(t.departmentId) ? '' : t.departmentId,
        }))
      return {
        ...prev,
        departments,
        people,
        projects,
        tasks,
        leads: prev.leads.filter((l) => !l.isDemo),
        viewAs: { role: 'owner' },
      }
    })
  }, [])

  const lang = state.profile.language
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  )

  const value = useMemo<StoreValue>(
    () => ({ state, update, t, lang, savedAt, resetAll, deleteDemo }),
    [state, update, t, lang, savedAt, resetAll, deleteDemo],
  )

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
  }, [])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
