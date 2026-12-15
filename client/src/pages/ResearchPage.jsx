import summary from '../../../results/summary.json'
import { Lines, SignedBars } from '../components/Charts.jsx'
import { CONSTANT, CYCLING } from '../lib/chemistry.js'
import { useI18n } from '../lib/i18n.jsx'
import { research } from '../lib/researchText.js'

// The charts read the file written by scripts/run_cycling.py, so the page cannot drift from the code.
const byPeriod = Object.entries(summary.tau_c_ratio_by_period)
  .map(([period, ratio]) => ({ period: Number(period), ratio }))
const NAMES = {
  ea_aldol: 'Ea aldol', ea_iso: 'Ea isomerization', k_iso: 'k isomerization', k_aldol: 'k aldol',
  ea_cannizzaro: 'Ea Cannizzaro', k_cannizzaro: 'k Cannizzaro', g_cc: 'ΔG C-C bond',
  g_hcho: 'ΔG formaldehyde', g_ket: 'ΔG ketone', ds_assoc: 'ΔS association', ds_iso: 'ΔS isomerization',
}

export function ResearchPage() {
  const { t, lang } = useI18n()
  const text = research[lang]
  const drivers = Object.entries(summary.ensemble.spearman_log_ratio)
    .map(([key, value]) => ({ name: NAMES[key], value })) // already sorted by strength

  const charts = {
    findings: (
      <div className="charts">
        <Lines title={t('chartPeriod')} note={t('chartPeriodNote')} rows={byPeriod} x="period" xName={t('periodAxis')}
          logX ticks={byPeriod.map((r) => r.period)} yDomain={[0, 1.2]}
          series={[{ key: 'ratio', name: t('ratioShort'), color: CYCLING }]} level={{ y: 1, label: t('noEffect') }} />
        <SignedBars title={t('chartDrivers')} note={t('chartDriversNote', { n: summary.ensemble.n })}
          rows={drivers} xName={t('correlation')} colors={[CYCLING, CONSTANT]} />
      </div>
    ),
  }
  return (
    <article className="page research">
      <h1>{text.title}</h1>
      <p className="lead">{text.lead}</p>
      {text.sections.map(({ id, title, paragraphs = [], list }) => (
        <section key={id}>
          <h2>{title}</h2>
          {paragraphs.map((p) => <p key={p}>{p}</p>)}
          {list && <ul>{list.map((item) => <li key={item}>{item}</li>)}</ul>}
          {charts[id]}
        </section>
      ))}
      <section>
        <h2>{text.sourcesTitle}</h2>
        <ul>
          {research.sources.map(({ url, name, use }) => (
            <li key={url}><a href={url}>{name}</a>. {use[lang === 'ru' ? 1 : 0]}</li>
          ))}
        </ul>
      </section>
    </article>
  )
}
