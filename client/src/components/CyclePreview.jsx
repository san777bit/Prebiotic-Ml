import { cyclingGain } from '../lib/chemistry.js'
import { useI18n } from '../lib/i18n.jsx'

/** Shows at once, without the server, what the chosen cycle does to each type of reaction. */
export function CyclePreview({ values }) {
  const { t, number } = useI18n()
  const { t_mean_c: mean, amplitude_k: amp, period_min: period, tau_min: tau } = values
  const y = (shift) => 60 - shift * 1.4
  // three periods of a square wave: hot half, cold half
  const wave = [0, 1, 2].map((i) => {
    const x = 10 + i * 90
    return `${i ? 'L' : 'M'}${x},${y(amp)} H${x + 45} V${y(-amp)} H${x + 90}`
  }).join(' ')
  const gains = ['ea_aldol', 'ea_iso', 'ea_cannizzaro'].map((key) => ({ key, gain: cyclingGain(values[key], mean, amp) }))
  const longest = Math.max(...gains.map((g) => g.gain), 2)
  const shown = { hot: number(mean + amp), cold: number(mean - amp), period: number(period) }

  return (
    <aside className="preview">
      <h2>{t('previewTitle')}</h2>
      <svg viewBox="0 0 290 120" role="img" aria-label={t('waveLabel', shown)}>
        <line x1="10" x2="280" y1="60" y2="60" className="wave-mean" />
        {[amp, mean].every(Number.isFinite) && <path d={wave} className="wave" />}
      </svg>
      <p>{t('waveLabel', shown)}</p>
      <h3>{t('gainTitle')}</h3>
      <ul className="gains">
        {gains.map(({ key, gain }) => (
          <li key={key}>
            <span>{t(`${key}_short`)}</span>
            <span className="gain-bar" aria-hidden="true"><span style={{ width: `${(gain / longest) * 100 || 0}%` }} /></span>
            <strong>×{number(gain)}</strong>
          </li>
        ))}
      </ul>
      <p className="hint">{t('gainHint')}</p>
      <p className="hint">{t('periodsPerTau', { n: number(tau / period, 1) })}</p>
    </aside>
  )
}
