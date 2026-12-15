import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ErrorMessage } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useI18n } from '../lib/i18n.jsx'

/** One page for both forms. action: 'login' or 'register'. */
export function AuthPage({ action }) {
  const { t } = useI18n()
  const { user, enter } = useAuth()
  const location = useLocation()
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const isNew = action === 'register'

  if (user) return <Navigate to={location.state?.from ?? '/networks?scope=mine'} replace />

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await enter(action, Object.fromEntries(new FormData(event.currentTarget)))
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }
  const problem = (field) => error?.details.find((d) => d.field === field)?.message

  const field = (name, type, autoComplete) => (
    <label className="field">
      {t(name)}
      <input name={name} type={type} autoComplete={autoComplete} required aria-invalid={Boolean(problem(name))} />
      {problem(name) && <span className="field-error">{t(problem(name))}</span>}
    </label>
  )
  return (
    <section className="page narrow">
      <h1>{t(isNew ? 'register' : 'login')}</h1>
      <form onSubmit={submit} className="stack">
        {isNew && field('name', 'text', 'name')}
        {field('email', 'email', 'email')}
        {field('password', 'password', isNew ? 'new-password' : 'current-password')}
        {isNew && <p className="hint">{t('passwordHint')}</p>}
        <ErrorMessage error={error} />
        <button className="button" disabled={busy}>{t(isNew ? 'register' : 'login')}</button>
      </form>
      <p>
        {t(isNew ? 'haveAccount' : 'noAccount')}{' '}
        <Link to={isNew ? '/login' : '/register'} state={location.state}>{t(isNew ? 'login' : 'register')}</Link>
      </p>
    </section>
  )
}
