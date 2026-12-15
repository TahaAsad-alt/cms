'use client'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import { updateUser } from '../api'
import { useApp } from '../AppProvider'
import { appLanguageNames, appLanguages } from '../strings'
import { Avatar, Chip, Field, Icon, Segmented, Shell, TopBar } from '../ui'

export const APP_VERSION = '1.0.0'

export function AccountScreen() {
  return (
    <Shell>
      <Account />
    </Shell>
  )
}

function Account() {
  const { me, t, lang, setLang, theme, setTheme, toast, confirm, signOut, reloadMe, install, promptInstall, standalone } = useApp()
  const router = useRouter()
  const [name, setName] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [pwError, setPwError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ios, setIos] = useState(false)

  useEffect(() => {
    setName(me?.name ?? '')
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent))
  }, [me])

  if (!me) return null
  const roleName = t(me.role === 'admin' ? 't.roleAdmin' : me.role === 'owner' ? 't.roleOwner' : 't.roleEditor')

  const saveName = async () => {
    if (name.trim() === (me.name ?? '')) return
    try {
      await updateUser(me.id, { name: name.trim() })
      await reloadMe()
      toast(t('c.saved'))
    } catch (e) {
      toast(t('c.error', { msg: (e as Error).message }), 'error')
    }
  }

  const changePassword = async () => {
    if (pw.length < 8) return setPwError(t('a.passwordShort'))
    if (pw !== pw2) return setPwError(t('a.passwordMismatch'))
    setBusy(true)
    setPwError(null)
    try {
      await updateUser(me.id, { password: pw })
      setPw('')
      setPw2('')
      toast(t('a.passwordChanged'))
    } catch (e) {
      setPwError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const out = async () => {
    if (!(await confirm({ title: t('a.signOutConfirm'), ok: t('a.signOut') }))) return
    await signOut()
    router.replace('/app/login')
  }

  return (
    <>
      <TopBar title={t('a.title')} />
      <div className="page">
        <section className="card profile">
          <Avatar name={me.name || me.email} size={56} />
          <div>
            <b>{me.name || me.email}</b>
            <small>{me.email}</small>
            <Chip tone={me.role === 'admin' ? 'blue' : me.role === 'owner' ? 'green' : 'neutral'}>{roleName}</Chip>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">{t('a.profile')}</h2>
          <Field label={t('a.name')}>
            <input value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
          </Field>
        </section>

        <section className="card">
          <h2 className="card-title">{t('a.language')}</h2>
          <Segmented label={t('a.language')} value={lang} onChange={setLang} options={appLanguages.map((l) => ({ value: l, label: appLanguageNames[l] }))} />
          <h2 className="card-title">{t('a.appearance')}</h2>
          <Segmented
            label={t('a.appearance')}
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'system', label: t('a.system') },
              { value: 'light', label: t('a.light') },
              { value: 'dark', label: t('a.dark'), icon: 'moon' },
            ]}
          />
        </section>

        <section className="card">
          <h2 className="card-title">{t('a.password')}</h2>
          <Field label={t('a.newPassword')}>
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          </Field>
          <Field label={t('a.confirmPassword')} error={pwError}>
            <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
          </Field>
          <button className="btn" onClick={changePassword} disabled={busy || !pw}>
            <Icon name="lock" size={16} /> {t('a.password')}
          </button>
        </section>

        <section className="card">
          <h2 className="card-title">{t('a.install')}</h2>
          {standalone ? (
            <p className="muted">
              <Icon name="check" size={16} /> {t('a.installed')}
            </p>
          ) : install ? (
            <button className="btn btn--primary" onClick={promptInstall}>
              <Icon name="download" size={17} /> {t('a.install')}
            </button>
          ) : (
            <p className="muted">{ios ? t('a.installIos') : t('a.installAndroid')}</p>
          )}
        </section>

        <div className="list list--card">
          <a className="row" href="/admin">
            <span className="row-icon">
              <Icon name="desktop" size={18} />
            </span>
            <span className="row-main">
              <b>{t('a.dashboard')}</b>
              <small>{t('a.dashboardHint')}</small>
            </span>
            <Icon name="chevronRight" size={16} />
          </a>
          <button className="row row--danger" onClick={out}>
            <span className="row-icon">
              <Icon name="logout" size={18} />
            </span>
            <span className="row-main">
              <b>{t('a.signOut')}</b>
            </span>
          </button>
        </div>
        <p className="muted small center">{t('a.version', { v: APP_VERSION })}</p>
      </div>
    </>
  )
}
