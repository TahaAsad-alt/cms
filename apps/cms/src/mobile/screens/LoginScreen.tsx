'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import { forgotPassword, login } from '../api'
import { useApp } from '../AppProvider'
import { appLanguageNames, appLanguages } from '../strings'
import { BrandMark, Field, Spinner } from '../ui'

export function LoginScreen() {
  const { me, ready, t, lang, setLang, signedIn } = useApp()
  const router = useRouter()
  const sp = useSearchParams()
  const next = sp.get('next')?.startsWith('/app') ? sp.get('next')! : '/app'
  const [mode, setMode] = useState<'login' | 'forgot' | 'sent'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [brand, setBrand] = useState('')

  useEffect(() => {
    if (ready && me) router.replace(next)
  }, [ready, me, router, next])
  useEffect(() => setBrand(document.querySelector('meta[name="application-name"]')?.getAttribute('content') ?? ''), [])

  if (!ready) return <Spinner />

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (mode === 'forgot') {
        await forgotPassword(email.trim())
        setMode('sent')
      } else {
        const r = await login(email.trim(), password)
        await signedIn(r.user)
        router.replace(next)
      }
    } catch (err) {
      const msg = (err as Error).message.toLowerCase()
      setError(mode === 'forgot' ? t('c.error', { msg: (err as Error).message }) : msg.includes('locked') ? t('login.locked') : t('login.wrong'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <div className="login-box">
        <BrandMark size={56} />
        <h1>{mode === 'login' ? brand || t('login.title') : t('login.forgotTitle')}</h1>
        <p className="muted">{mode === 'login' ? t('login.subtitle') : mode === 'forgot' ? t('login.forgotHint') : t('login.sent')}</p>

        {mode !== 'sent' && (
          <form onSubmit={submit} noValidate>
            <Field label={t('login.email')}>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" inputMode="email" autoCapitalize="off" required />
            </Field>
            {mode === 'login' && (
              <Field label={t('login.password')}>
                <div className="pw">
                  <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                  <button type="button" onClick={() => setShow(!show)}>
                    {show ? t('login.hide') : t('login.show')}
                  </button>
                </div>
              </Field>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="btn btn--primary btn--block btn--lg" disabled={busy || !email || (mode === 'login' && !password)}>
              {mode === 'login' ? (busy ? t('login.busy') : t('login.submit')) : t('login.sendLink')}
            </button>
          </form>
        )}

        <button className="link-btn" onClick={() => (setMode(mode === 'login' ? 'forgot' : 'login'), setError(null))}>
          {mode === 'login' ? t('login.forgot') : t('login.backToSignIn')}
        </button>

        <div className="login-langs" role="group" aria-label="Language">
          {appLanguages.map((l) => (
            <button key={l} className={l === lang ? 'on' : ''} onClick={() => setLang(l)}>
              {appLanguageNames[l]}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
