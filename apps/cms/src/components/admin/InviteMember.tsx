'use client'
import { useAuth, useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import { useT } from '../../i18n/client'
import { Icon } from './icons'

type Site = { id: string | number; name: string }
type Role = 'editor' | 'owner' | 'admin'

/**
 * "Invite someone" card above the Team list: name, email, what they can do, which websites.
 * No passwords: the person gets an email to choose their own.
 */
export function InviteMember() {
  const t = useT()
  const router = useRouter()
  const { user } = useAuth<{ role?: Role }>()
  const isAdmin = user?.role === 'admin'
  const [open, setOpen] = useState(false)
  const [sites, setSites] = useState<Site[]>([])
  const [emailOn, setEmailOn] = useState(true)
  const [form, setForm] = useState({ name: '', email: '', role: 'editor' as Role, sites: [] as (string | number)[] })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    if (!open) return
    fetch('/api/sites?limit=200&depth=0&sort=name', { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => {
        const list: Site[] = (j.docs ?? []).map((s: Site) => ({ id: s.id, name: s.name }))
        setSites(list)
        // with a single website there is nothing to choose
        if (list.length === 1) setForm((f) => ({ ...f, sites: [list[0].id] }))
      })
      .catch(() => {})
    fetch('/api/email-status', { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => setEmailOn(!!j.email))
      .catch(() => {})
  }, [open])

  if (user?.role !== 'admin' && user?.role !== 'owner') return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setDone(null)
    try {
      const res = await fetch('/api/invite', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      })
      const j = await res.json()
      if (!res.ok) throw new Error(j.error ?? res.statusText)
      setDone({ ok: true, text: j.emailed ? t('invite.sent', { email: form.email }) : t('invite.created', { email: form.email, password: j.password }) })
      setForm((f) => ({ ...f, name: '', email: '' }))
      router.refresh()
    } catch (err) {
      setDone({ ok: false, text: t('invite.failed', { msg: (err as Error).message }) })
    } finally {
      setBusy(false)
    }
  }

  const roles: { value: Role; label: string }[] = [
    { value: 'editor', label: t('invite.roleEditor') },
    { value: 'owner', label: t('invite.roleOwner') },
    ...(isAdmin ? [{ value: 'admin' as Role, label: t('invite.roleAdmin') }] : []),
  ]

  return (
    <div className="cms-invite">
      {!open ? (
        <button type="button" className="cms-btn cms-btn--primary" onClick={() => setOpen(true)}>
          <Icon name="plus" size={15} /> {t('invite.title')}
        </button>
      ) : (
        <form className="cms-invite__card" onSubmit={submit}>
          <div className="cms-invite__head">
            <div>
              <h3>{t('invite.title')}</h3>
              <p className="cms-muted">{emailOn ? t('invite.hint') : t('invite.hintNoEmail')}</p>
            </div>
            <button type="button" className="cms-invite__close" onClick={() => setOpen(false)} aria-label={t('common.close')}>
              <Icon name="close" size={16} />
            </button>
          </div>
          <div className="cms-invite__grid">
            <label>
              <span>{t('invite.name')}</span>
              <input className="cms-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="off" />
            </label>
            <label>
              <span>{t('invite.email')}</span>
              <input className="cms-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="off" />
            </label>
          </div>
          <fieldset>
            <legend>{t('invite.role')}</legend>
            <div className="cms-invite__choices">
              {roles.map((r) => (
                <label key={r.value} className={`cms-choice${form.role === r.value ? ' is-on' : ''}`}>
                  <input type="radio" name="role" checked={form.role === r.value} onChange={() => setForm({ ...form, role: r.value })} />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {form.role !== 'admin' && sites.length > 1 && (
            <fieldset>
              <legend>{t('invite.sites')}</legend>
              <div className="cms-invite__choices">
                {sites.map((s) => {
                  const on = form.sites.some((x) => String(x) === String(s.id))
                  return (
                    <label key={s.id} className={`cms-choice${on ? ' is-on' : ''}`}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setForm({ ...form, sites: on ? form.sites.filter((x) => String(x) !== String(s.id)) : [...form.sites, s.id] })}
                      />
                      <span>{s.name}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          )}
          <div className="cms-invite__foot">
            <button type="submit" className="cms-btn cms-btn--primary" disabled={busy}>
              {busy ? t('invite.sending') : t('invite.send')}
            </button>
            {done && <p className={done.ok ? 'cms-invite__ok' : 'cms-invite__err'}>{done.text}</p>}
          </div>
        </form>
      )}
    </div>
  )
}

/** Sidebar button on a team member: email them a new "choose your password" link. */
export function ResendInvite() {
  const t = useT()
  const { id } = useDocumentInfo()
  const { user } = useAuth<{ id: string | number; role?: Role }>()
  const [state, setState] = useState<'idle' | 'busy' | 'done' | string>('idle')
  if (!id || String(id) === String(user?.id) || (user?.role !== 'admin' && user?.role !== 'owner')) return null
  const send = async () => {
    setState('busy')
    const res = await fetch('/api/resend-invite', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    const j = await res.json().catch(() => ({}))
    setState(res.ok ? 'done' : t('invite.failed', { msg: j.error ?? res.statusText }))
  }
  return (
    <div style={{ marginBottom: 24 }}>
      <button type="button" className="cms-btn" style={{ width: '100%' }} onClick={send} disabled={state === 'busy'}>
        <Icon name="mail" size={15} /> {t('invite.resend')}
      </button>
      {state === 'done' && <p className="cms-invite__ok">{t('invite.resent')}</p>}
      {state !== 'idle' && state !== 'busy' && state !== 'done' && <p className="cms-invite__err">{state}</p>}
    </div>
  )
}
