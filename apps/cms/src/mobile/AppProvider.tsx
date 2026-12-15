'use client'
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AUTH_EVENT, getMe, idOf, listSites, logout, refreshToken, type Me, type Site } from './api'
import { appLanguages, makeT, type AppLang, type TT } from './strings'

type Theme = 'system' | 'light' | 'dark'
type ToastKind = 'ok' | 'error' | 'info'
type Toast = { id: number; msg: string; kind: ToastKind; action?: { label: string; run: () => void } }
type ConfirmOpts = { title: string; body?: string; ok?: string; danger?: boolean }

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

type Ctx = {
  me: Me | null
  ready: boolean
  sites: Site[]
  site?: Site
  setSiteId: (id: Site['id']) => void
  t: TT
  lang: AppLang
  setLang: (l: AppLang) => void
  theme: Theme
  setTheme: (t: Theme) => void
  online: boolean
  canManageTeam: boolean
  isAdmin: boolean
  toast: (msg: string, kind?: ToastKind, action?: Toast['action']) => void
  confirm: (o: ConfirmOpts) => Promise<boolean>
  signedIn: (me: Me) => Promise<void>
  signOut: () => Promise<void>
  reloadMe: () => Promise<void>
  install: InstallEvent | null
  promptInstall: () => Promise<void>
  standalone: boolean
}

const AppCtx = createContext<Ctx | null>(null)
export const useApp = () => {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp outside AppProvider')
  return c
}

const store = {
  get: (k: string) => (typeof localStorage === 'undefined' ? null : localStorage.getItem(`cms-app:${k}`)),
  set: (k: string, v: string) => localStorage.setItem(`cms-app:${k}`, v),
}

function initialLang(): AppLang {
  const saved = store.get('lang') as AppLang | null
  if (saved && appLanguages.includes(saved)) return saved
  const cookie = document.cookie.match(/(?:^|; )payload-lng=([^;]+)/)?.[1] as AppLang | undefined
  if (cookie && appLanguages.includes(cookie)) return cookie
  const nav = navigator.language.slice(0, 2) as AppLang
  return appLanguages.includes(nav) ? nav : 'en'
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null)
  const [ready, setReady] = useState(false)
  const [sites, setSites] = useState<Site[]>([])
  const [siteId, setSiteIdState] = useState<Site['id'] | undefined>()
  const [lang, setLangState] = useState<AppLang>('en')
  const [theme, setThemeState] = useState<Theme>('system')
  const [online, setOnline] = useState(true)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [dialog, setDialog] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null)
  const [install, setInstall] = useState<InstallEvent | null>(null)
  const [standalone, setStandalone] = useState(false)
  const expRef = useRef<number>(0)

  const t = useMemo(() => makeT(lang), [lang])

  const toast = useCallback((msg: string, kind: ToastKind = 'ok', action?: Toast['action']) => {
    const id = Date.now() + Math.random()
    setToasts((l) => [...l.slice(-2), { id, msg, kind, action }])
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), kind === 'error' || action ? 6000 : 3200)
    if (kind === 'ok') navigator.vibrate?.(12)
  }, [])

  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setDialog({ ...o, resolve })), [])

  const loadSites = useCallback(async (user: Me) => {
    const list = await listSites().catch(() => [] as Site[])
    // admins see every site; others only theirs (the API already enforces this)
    const mine = user.role === 'admin' ? list : list.filter((s) => (user.sites ?? []).some((x) => String(idOf(x)) === String(s.id)))
    setSites(mine)
    const saved = store.get('site')
    setSiteIdState(mine.find((s) => String(s.id) === saved)?.id ?? mine[0]?.id)
  }, [])

  const reloadMe = useCallback(async () => {
    const r = await getMe().catch(() => ({ user: null, exp: 0 }))
    setMe(r.user)
    expRef.current = r.exp ?? 0
    if (r.user) await loadSites(r.user)
  }, [loadSites])

  // ---------- boot
  useEffect(() => {
    setLangState(initialLang())
    setThemeState((store.get('theme') as Theme) || 'system')
    setOnline(navigator.onLine)
    setStandalone(window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true)
    reloadMe().finally(() => setReady(true))

    const on = () => setOnline(true)
    const off = () => setOnline(false)
    const onAuth = () => setMe(null)
    const onInstall = (e: Event) => {
      e.preventDefault()
      setInstall(e as InstallEvent)
    }
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    window.addEventListener(AUTH_EVENT, onAuth)
    window.addEventListener('beforeinstallprompt', onInstall)
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {})
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
      window.removeEventListener(AUTH_EVENT, onAuth)
      window.removeEventListener('beforeinstallprompt', onInstall)
    }
  }, [reloadMe])

  // ---------- keep the session alive while the app is in use (sessions last 12 h)
  useEffect(() => {
    if (!me) return
    const tick = () => {
      const left = expRef.current * 1000 - Date.now()
      if (expRef.current && left < 60 * 60 * 1000 && document.visibilityState === 'visible' && navigator.onLine)
        refreshToken()
          .then((r) => (expRef.current = r.exp))
          .catch(() => {})
    }
    const iv = setInterval(tick, 5 * 60 * 1000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(iv)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [me])

  // ---------- appearance
  useEffect(() => {
    const root = document.documentElement
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
      root.dataset.theme = dark ? 'dark' : 'light'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#141210' : '#f6f5f2')
    }
    apply()
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((l: AppLang) => {
    setLangState(l)
    store.set('lang', l)
    // the full dashboard follows the same choice
    document.cookie = `payload-lng=${l}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
  }, [])

  const setTheme = useCallback((th: Theme) => {
    setThemeState(th)
    store.set('theme', th)
  }, [])

  const setSiteId = useCallback((id: Site['id']) => {
    setSiteIdState(id)
    store.set('site', String(id))
  }, [])

  const signedIn = useCallback(
    async (user: Me) => {
      setMe(user)
      await reloadMe()
    },
    [reloadMe],
  )

  const signOut = useCallback(async () => {
    await logout()
    setMe(null)
    setSites([])
  }, [])

  const promptInstall = useCallback(async () => {
    if (!install) return
    await install.prompt()
    await install.userChoice.catch(() => null)
    setInstall(null)
  }, [install])

  const value: Ctx = {
    me,
    ready,
    sites,
    site: sites.find((s) => String(s.id) === String(siteId)),
    setSiteId,
    t,
    lang,
    setLang,
    theme,
    setTheme,
    online,
    canManageTeam: me?.role === 'admin' || me?.role === 'owner',
    isAdmin: me?.role === 'admin',
    toast,
    confirm,
    signedIn,
    signOut,
    reloadMe,
    install,
    promptInstall,
    standalone,
  }

  return (
    <AppCtx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((x) => (
          <div key={x.id} className={`toast toast--${x.kind}`}>
            <span>{x.msg}</span>
            {x.action && (
              <button
                onClick={() => {
                  x.action!.run()
                  setToasts((l) => l.filter((y) => y.id !== x.id))
                }}
              >
                {x.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
      {dialog && (
        <div className="dialog-backdrop" onClick={() => (dialog.resolve(false), setDialog(null))}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="dlg-title">{dialog.title}</h2>
            {dialog.body && <p>{dialog.body}</p>}
            <div className="dialog-actions">
              <button className="btn btn--ghost" onClick={() => (dialog.resolve(false), setDialog(null))}>
                {t('c.cancel')}
              </button>
              <button
                autoFocus
                className={`btn ${dialog.danger ? 'btn--danger' : 'btn--primary'}`}
                onClick={() => (dialog.resolve(true), setDialog(null))}
              >
                {dialog.ok ?? t('c.yes')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppCtx.Provider>
  )
}
