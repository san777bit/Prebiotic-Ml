import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'

export function NotFoundPage() {
  const { t } = useI18n()
  return (
    <section className="page narrow">
      <h1>{t('notFoundTitle')}</h1>
      <p>{t('notFoundText')}</p>
      <Link className="button" to="/experiments">{t('openExperiments')}</Link>
    </section>
  )
}
