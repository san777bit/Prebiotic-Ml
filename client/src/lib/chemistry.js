const GAS_CONSTANT = 8.314462618e-3 // kJ/(mol K)
const KELVIN = 273.15

/**
 * How much faster a reaction runs on average when T switches between mean - A and mean + A,
 * compared with a constant mean T. Arrhenius: k(T) ~ exp(-Ea / RT). The curve is convex, so the
 * average of the two rates is above the rate at the average temperature (Jensen's inequality).
 */
export function cyclingGain(ea, meanC, amplitude) {
  const mean = meanC + KELVIN
  const relative = (T) => Math.exp((-ea / GAS_CONSTANT) * (1 / T - 1 / mean))
  return (relative(mean + amplitude) + relative(mean - amplitude)) / 2
}

export const LENGTHS = ['C2', 'C3', 'C4', 'C5', 'C6']

/** Formaldehyde solution is colourless and browns as longer sugars form; the scale follows that. */
export const LENGTH_COLORS = {
  C1: '#a9bcb9', C2: '#e0a526', C3: '#c27f14', C4: '#9a5a10', C5: '#6f3c10', C6: '#432410',
}
export const CONSTANT = '#2a78c2'
export const CYCLING = '#d1345b'

export const DEFAULTS = {
  name: '', description: '', is_public: false,
  t_mean_c: 60, amplitude_k: 15, period_min: 60, tau_min: 220,
  ea_aldol: 64, ea_iso: 35.4, ea_cannizzaro: 90,
}

/** Same limits as the API; here they set the ends of the sliders. */
export const PARAMETERS = [
  { key: 't_mean_c', min: 30, max: 90, step: 1, unit: '°C' },
  { key: 'amplitude_k', min: 0, max: 30, step: 1, unit: 'K' },
  { key: 'period_min', min: 5, max: 2000, step: 5, unit: 'min' },
  { key: 'tau_min', min: 10, max: 2000, step: 5, unit: 'min' },
  { key: 'ea_aldol', min: 20, max: 120, step: 0.1, unit: 'kJ/mol' },
  { key: 'ea_iso', min: 20, max: 120, step: 0.1, unit: 'kJ/mol' },
  { key: 'ea_cannizzaro', min: 20, max: 120, step: 0.1, unit: 'kJ/mol' },
]
