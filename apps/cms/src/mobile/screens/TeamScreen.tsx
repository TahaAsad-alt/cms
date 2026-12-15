'use client'
import { useSearchParams } from 'next/navigation'
import React, { useCallback, useEffect, useState } from 'react'
import { deleteUser, idOf, invite, listMembers, resendInvite, updateUser, type Member, type Role } from '../api'
import { useApp } from '../AppProvider'
import { Avatar, Chip, Empty, Field, Icon, Sheet, Shell, Spinner, TopBar } from '../ui'

export function TeamScreen() {
  return (
    <Shell>
      <Team />
    </Shell>
  )
}

const roleTone = { admin: 'blue', owner: 'green', editor: 'neutral' } as const

function Team() {
  const { me, sites, t, toast, confirm, canManageTeam, isAdmin } = useApp()
  const sp = useSearchParams()
  const [members, setMembers] = useState<Member[] | null>(null)
  const [inviting, setInviting] = useState(sp.get('invite') === '1')
  const [open, setOpen] = useState<Member | null>(null)

  const load = useCallback(() => {
    listMembers()
      .then(setMembers)
      .catch(() => setMembers([]))
  }, [])
  useEffect(load, [load])

  if (!canManageTeam) return <Empty icon="lock" title={t('t.onlyOwners')} />

  const roleName = (r: Role) => t(r === 'admin' ? 't.roleAdmin' : r === 'owner' ? 't.roleOwner' : 't.roleEditor')
  const siteNames = (m: Member) =>
    m.role === 'admin'
      ? t('t.allSites')
      : (m.sites ?? [])
          .map((s) => sites.find((x) => String(x.id) === String(idOf(s)))?.name)
          .filter(Boolean)
          .join(', ') || '—'

  return (
    <>
      <TopBar
        title={t('t.title')}
        right={
          <button className="btn btn--primary btn--small" onClick={() => setInviting(true)}>
            <Icon name="plus" size={16} /> {t('t.invite')}
          </button>
        }
      />
      <div className="page">
        {!members ? (
          <Spinner />
        ) : (
          <div className="list list--card">
            {members.map((m) => {
              const self = String(m.id) === String(me?.id)
              return (
                <button key={String(m.id)} className="row" onClick={() => !self && setOpen(m)} disabled={self}>
                  <Avatar name={m.name || m.email} />
                  <span className="row-main">
                    <b>
                      {m.name || m.email}
                      {self && <span className="muted"> · {t('c.you')}</span>}
                    </b>
                    <small>{m.name ? m.email : siteNames(m)}</small>
                    {m.name && <small>{siteNames(m)}</small>}
                  </span>
                  <Chip tone={roleTone[m.role]}>{roleName(m.role)}</Chip>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <InviteSheet
        open={inviting}
        onClose={() => setInviting(false)}
        onDone={() => {
          setInviting(false)
          load()
        }}
        canAdmin={isAdmin}
      />

      <MemberSheet
        member={open}
        onClose={() => setOpen(null)}
        canAdmin={isAdmin}
        onSaved={(m) => {
          setMembers((list) => list?.map((x) => (x.id === m.id ? m : x)) ?? null)
          setOpen(m)
          toast(t('t.updated'))
        }}
        onRemoved={async (m) => {
          if (!(await confirm({ title: t('t.removeConfirm', { name: m.name || m.email }), danger: true, ok: t('t.removeMember') }))) return
          try {
            await deleteUser(m.id)
            setMembers((list) => list?.filter((x) => x.id !== m.id) ?? null)
            setOpen(null)
            toast(t('t.removed'))
          } catch (e) {
            toast(t('c.error', { msg: (e as Error).message }), 'error')
          }
        }}
        onResend={async (m) => {
          try {
            await resendInvite(m.id)
            toast(t('t.resent'))
          } catch (e) {
            toast(t('c.error', { msg: (e as Error).message }), 'error')
          }
        }}
      />
    </>
  )
}

function RolePicker({ value, onChange, canAdmin }: { value: Role; onChange: (r: Role) => void; canAdmin: boolean }) {
  const { t } = useApp()
  const roles: { r: Role; name: string; hint: string }[] = [
    { r: 'editor', name: t('t.roleEditor'), hint: t('t.roleEditorHint') },
    { r: 'owner', name: t('t.roleOwner'), hint: t('t.roleOwnerHint') },
    ...(canAdmin ? [{ r: 'admin' as Role, name: t('t.roleAdmin'), hint: t('t.roleAdminHint') }] : []),
  ]
  return (
    <fieldset className="choice">
      <legend className="field-label">{t('t.role')}</legend>
      {roles.map((x) => (
        <label key={x.r} className={`choice-row${value === x.r ? ' on' : ''}`}>
          <input type="radio" name="role" checked={value === x.r} onChange={() => onChange(x.r)} />
          <span>
            <b>{x.name}</b>
            <small>{x.hint}</small>
          </span>
        </label>
      ))}
    </fieldset>
  )
}

function SitesPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { sites, t } = useApp()
  return (
    <fieldset className="choice">
      <legend className="field-label">{t('t.sites')}</legend>
      {sites.map((s) => {
        const on = value.includes(String(s.id))
        return (
          <label key={String(s.id)} className={`choice-row${on ? ' on' : ''}`}>
            <input type="checkbox" checked={on} onChange={() => onChange(on ? value.filter((x) => x !== String(s.id)) : [...value, String(s.id)])} />
            <span>
              <b>{s.name}</b>
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}

function InviteSheet({ open, onClose, onDone, canAdmin }: { open: boolean; onClose: () => void; onDone: () => void; canAdmin: boolean }) {
  const { site, t, toast } = useApp()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('editor')
  const [siteIds, setSiteIds] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setName('')
      setEmail('')
      setRole('editor')
      setSiteIds(site ? [String(site.id)] : [])
      setError(null)
    }
  }, [open, site])

  const send = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError(t('t.badEmail'))
    if (role !== 'admin' && !siteIds.length) return setError(t('t.pickSite'))
    setBusy(true)
    setError(null)
    try {
      const r = await invite({ name: name.trim(), email: email.trim(), role, sites: role === 'admin' ? [] : siteIds })
      toast(r.emailed ? t('t.sent', { email: email.trim() }) : t('t.sentPassword', { password: r.password ?? '' }), r.emailed ? 'ok' : 'info')
      onDone()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('t.inviteTitle')}
      tall
      footer={
        <button className="btn btn--primary btn--block" onClick={send} disabled={busy || !email}>
          <Icon name="mail" size={17} /> {busy ? t('t.sending') : t('t.send')}
        </button>
      }
    >
      <Field label={t('t.name')}>
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </Field>
      <Field label={t('t.email')} error={error}>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" autoCapitalize="off" inputMode="email" />
      </Field>
      <RolePicker value={role} onChange={setRole} canAdmin={canAdmin} />
      {role !== 'admin' && <SitesPicker value={siteIds} onChange={setSiteIds} />}
    </Sheet>
  )
}

function MemberSheet({
  member,
  onClose,
  canAdmin,
  onSaved,
  onRemoved,
  onResend,
}: {
  member: Member | null
  onClose: () => void
  canAdmin: boolean
  onSaved: (m: Member) => void
  onRemoved: (m: Member) => void
  onResend: (m: Member) => void
}) {
  const { t, toast } = useApp()
  const [role, setRole] = useState<Role>('editor')
  const [siteIds, setSiteIds] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (member) {
      setRole(member.role)
      setSiteIds((member.sites ?? []).map((s) => String(idOf(s))))
    }
  }, [member])

  if (!member) return null
  const dirty = role !== member.role || siteIds.slice().sort().join() !== (member.sites ?? []).map((s) => String(idOf(s))).sort().join()
  // owners can't change admins
  const locked = member.role === 'admin' && !canAdmin

  const save = async () => {
    setBusy(true)
    try {
      onSaved(await updateUser(member.id, { role, sites: siteIds.map((x) => Number(x) || x) }))
    } catch (e) {
      toast(t('c.error', { msg: (e as Error).message }), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={member.name || member.email}
      tall
      footer={
        dirty && !locked ? (
          <button className="btn btn--primary btn--block" onClick={save} disabled={busy}>
            {t('c.save')}
          </button>
        ) : undefined
      }
    >
      <div className="member-head">
        <Avatar name={member.name || member.email} size={52} />
        <div>
          <b>{member.name || member.email}</b>
          <a href={`mailto:${member.email}`}>{member.email}</a>
        </div>
      </div>
      {!locked && (
        <>
          <RolePicker value={role} onChange={setRole} canAdmin={canAdmin} />
          {role !== 'admin' && <SitesPicker value={siteIds} onChange={setSiteIds} />}
        </>
      )}
      <div className="list">
        <button className="row" onClick={() => onResend(member)}>
          <span className="row-icon">
            <Icon name="mail" size={18} />
          </span>
          <span className="row-main">
            <b>{t('t.resend')}</b>
          </span>
        </button>
        {!locked && (
          <button className="row row--danger" onClick={() => onRemoved(member)}>
            <span className="row-icon">
              <Icon name="trash" size={18} />
            </span>
            <span className="row-main">
              <b>{t('t.removeMember')}</b>
            </span>
          </button>
        )}
      </div>
    </Sheet>
  )
}
