import { useState } from 'react'
import { CONSTANT, CYCLING, LENGTHS } from '../lib/chemistry.js'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'
import { Lines, SugarsOverTime } from './Charts.jsx'
import { NetworkGraph } from './NetworkGraph.jsx'
import { Fate } from './ui.jsx'

/** Everything that one finished run shows: verdict, charts and the final state of the network. */
export function Results({ params, result }) {
  const { t, number } = useI18n()
  const reactors = [
    { key: 'constant', name: t('constantT'), color: CONSTANT },
    { key: 'cycling', name: t('cyclingT'), color: CYCLING },
  ]
  const here = t('yourReactor')
  const growth = result.growth_vs_tau.map((r) => ({
    tau: r.tau, constant: r.constant * 1000, cycling: r.fast_cycling * 1000,
  }))

  return (
    <>
      <div className="verdict">
        {reactors.map(({ key, name, color }) => (
          <div key={key} style={{ borderColor: color }}>
            <h2>{name}</h2>
            <p className="verdict-fate"><Fate alive={result[`sustained_${key}`]} /></p>
            <p>{result[`tau_c_${key}`] == null ? t('neverSurvives')
              : t('threshold', { tau: number(result[`tau_c_${key}`], 0), chosen: number(params.tau_min) })}</p>
          </div>
        ))}
      </div>
      <Conclusion params={params} result={result} />

      <div className="charts">
        {reactors.map(({ key, name }) => (
          <SugarsOverTime key={key} title={t('sugars', { reactor: name.toLowerCase() })}
            course={result[key]} yMax={sharedMax(result)} />
        ))}
      </div>
      <FinalNetwork result={result} reactors={reactors} />
      <div className="charts">
        <Lines title={t('growthTitle')} note={t('growthNote')} rows={growth} x="tau" xName={t('tauAxis')} logX
          ticks={logTicks(growth[0].tau, growth.at(-1).tau)} series={reactors} yDomain={growthDomain(growth)}
          level={{ y: 0, label: t('zeroGrowth') }} mark={{ x: params.tau_min, label: here }} />
        <Lines title={t('temperatureTitle')} note={t('temperatureNote')} logY digits={0} ticks={[30, 40, 50, 60, 70, 80, 90, 100]}
          rows={result.tau_c_vs_temperature.filter((r) => r.tau_c != null)} x="t_c" xName={t('temperatureAxis')}
          series={[{ key: 'tau_c', name: t('tauCAxis'), color: CONSTANT }]} mark={{ x: params.t_mean_c, label: here }} />
        <Lines title={t('amplitudeTitle')} note={t('amplitudeNote')} rows={result.ratio_vs_amplitude}
          x="amplitude" xName={t('amplitudeAxis')} yDomain={[0, 'auto']} ticks={[0, 5, 10, 15, 20, 25, 30]}
          series={[{ key: 'ratio', name: t('ratioShort'), color: CYCLING }]} level={{ y: 1, label: t('noEffect') }} />
      </div>
      <p className="hint">{t(result.method === 'floquet' ? 'methodFloquet' : 'methodFast')}</p>
    </>
  )
}

function Conclusion({ params, result: { ratio, equivalent_heating_k: heating } }) {
  const { t, number } = useI18n()
  if (params.amplitude_k === 0) return <p className="conclusion">{t('noCycling')}</p>
  if (ratio == null) return <p className="conclusion">{t('noRatio')}</p>
  const percent = number(Math.abs(1 - ratio) * 100, 0)
  const effect = percent === '0' ? 'cyclingNeutral' : ratio < 1 ? 'cyclingHelps' : 'cyclingHurts'
  return (
    <p className="conclusion">
      {t(effect, { percent })} {heating != null && t('sameAsHeating', { k: number(heating, 1) })}
    </p>
  )
}

/** In mmol/L. The same y scale in both time charts, otherwise they cannot be compared by eye. */
function sharedMax({ constant, cycling }) {
  const totals = [constant, cycling].flatMap((course) =>
    course.t.map((_, i) => LENGTHS.reduce((sum, n) => sum + course.carbon_by_length[n][i] * 1000, 0)))
  const steps = [1, 2, 5, 10].map((s) => s * 10 ** Math.floor(Math.log10(Math.max(...totals, 0.1))))
  return steps.find((s) => s >= Math.max(...totals))
}

/** 1, 2, 5, 10, 20, 50... inside the range. */
function logTicks(min, max) {
  const ticks = []
  for (let power = 1; power <= max; power *= 10) ticks.push(power, 2 * power, 5 * power)
  return ticks.filter((v) => v >= min && v <= max)
}

/** Washout at very short residence times is so fast that it would flatten the interesting part. */
function growthDomain(rows) {
  const top = Math.max(...rows.map((r) => Math.max(r.constant, r.cycling)))
  const span = Math.max(Math.abs(top), 0.5)
  return [Number((top - 4 * span).toPrecision(1)), Number((top + 0.5 * span).toPrecision(2))]
}

function FinalNetwork({ result, reactors }) {
  const { t } = useI18n()
  const { data } = useApi('/network')
  const [reactor, setReactor] = useState('cycling')
  const [selected, setSelected] = useState(null)
  if (!data) return null
  return (
    <div className="final-network">
      <h3>{t('finalNetwork')}</h3>
      <div className="chips" role="group" aria-label={t('show')}>
        {reactors.map(({ key, name }) => (
          <button type="button" key={key} aria-pressed={key === reactor} onClick={() => setReactor(key)}>{name}</button>
        ))}
      </div>
      <NetworkGraph network={data} concentrations={result[reactor].final_concentration} selectedId={selected}
        onSelect={(id) => setSelected(id === selected ? null : id)} />
      <p className="caption">{t('finalCaption')}</p>
    </div>
  )
}
