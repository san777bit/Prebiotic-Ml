import { useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { useI18n } from '../lib/i18n.jsx'

const REPOSITORY = 'https://github.com/san777bit/Prebiotic-Ml'

export function Layout({ children }) {
  const { t, lang, setLang } = useI18n()
  const { user, ready, leave } = useAuth()
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <header className="top">
        <Link to="/" className="brand"><img src="/icon.svg" alt="" width="28" height="28" /> Formose Lab</Link>
        <nav aria-label={t('navigation')}>
          <NavLink to="/network">{t('network')}</NavLink>
          <NavLink to="/experiments">{t('experiments')}</NavLink>
          <NavLink to="/research">{t('research')}</NavLink>
          {user?.role === 'admin' && <NavLink to="/admin">{t('admin')}</NavLink>}
        </nav>
        <div className="account">
          <button type="button" className="text-button" lang={lang === 'ru' ? 'en' : 'ru'}
            onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')}>
            {lang === 'ru' ? 'English' : 'Русский'}
          </button>
          {user && <span className="user-name">{user.name}</span>}
          {user && <button type="button" className="text-button" onClick={leave}>{t('logout')}</button>}
          {ready && !user && <Link to="/login" className="button quiet">{t('login')}</Link>}
        </div>
      </header>
      <main>{children}</main>
      <footer>
        <p>{t('footer')}</p>
        <a href={REPOSITORY}>{t('sourceCode')}</a>
      </footer>
    </>
  )
}
