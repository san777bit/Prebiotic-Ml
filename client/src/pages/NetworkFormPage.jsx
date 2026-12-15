import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Molecule3D } from '../components/Molecule3D.jsx'
import { ErrorMessage, Loading } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'
import { NotFoundPage } from './NotFoundPage.jsx'

/** Same names as RULES in server/src/controllers/networks.js. */
const FAMILIES = {
  sugar: ['aldol', 'retro_aldol', 'isomerization', 'cannizzaro'],
  amino: ['cyanohydrin', 'imine', 'strecker', 'nitrile_hydration', 'amide_hydrolysis'],
  purine: ['hcn_dimerization', 'hcn_tetramer', 'photoisomerization', 'purine_closure'],
  pyrimidine: ['alkyne_hydration', 'pyrimidine_closure', 'deamination', 'aminooxazole_closure'],
}
const EMPTY = { name: '', description: '', is_public: false, food: [], seeds: [], rules: [], generations: 4, max_carbons: 5 }

/** Presets name molecules by slug, the API wants ids. */
function fromPreset(preset, { molecules }) {
  const ids = (slugs) => slugs.map((slug) => molecules.find((m) => m.slug === slug).id)
  return { ...preset, food: ids(preset.food), seeds: ids(preset.seeds) }
}

export function NetworkFormPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const atlas = useApi('/atlas')
  if (atlas.loading) return <Loading />
  if (atlas.error) return <section className="page"><ErrorMessage error={atlas.error} onRetry={atlas.reload} /></section>
  if (id) return <EditNetwork id={id} atlas={atlas.data} />

  const route = atlas.data.pathways.find((p) => p.slug === params.get('route') && p.preset)
  const start = atlas.data.molecules.find((m) => m.slug === params.get('start') && m.is_starter)
  const chosen = route ? fromPreset(route.preset, atlas.data) : { food: start ? [start.id] : [] }
  return <NetworkForm initial={{ ...EMPTY, ...chosen }} atlas={atlas.data} />
}

function EditNetwork({ id, atlas }) {
  const { data, error, loading, reload } = useApi(`/networks/${id}`)
  if (loading) return <Loading />
  if (error?.status === 404 || (data && !data.can_edit)) return <NotFoundPage />
  if (error) return <section className="page"><ErrorMessage error={error} onRetry={reload} /></section>
  const initial = Object.fromEntries(Object.keys(EMPTY).map((key) => [key, data.network[key]]))
  return <NetworkForm initial={initial} id={id} atlas={atlas} />
}

function NetworkForm({ initial, id, atlas }) {
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const [values, setValues] = useState(initial)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (changes) => setValues((v) => ({ ...v, ...changes }))
  const problem = (key) => {
    const found = error?.details.find((d) => d.field.split('.')[0] === key)
    return found && <p className="field-error" role="alert">{t(found.message)}</p>
  }

  const roleOf = (m) => (values.food.includes(m.id) ? 'food' : values.seeds.includes(m.id) ? 'seed' : '')
  const setRole = (m, role) => set({
    food: [...values.food.filter((x) => x !== m.id), ...(role === 'food' ? [m.id] : [])],
    seeds: [...values.seeds.filter((x) => x !== m.id), ...(role === 'seed' ? [m.id] : [])],
  })
  const toggleRule = (rule) => set({
    rules: values.rules.includes(rule) ? values.rules.filter((r) => r !== rule) : [...values.rules, rule],
  })

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      // only what changed: a new name alone must not rebuild the network
      const changed = Object.fromEntries(Object.entries(values).filter(([key, value]) => !id || value !== initial[key]))
      if (id && Object.keys(changed).length === 0) return navigate(`/networks/${id}`)
      const { network } = await api(id ? `/networks/${id}` : '/networks', { method: id ? 'PATCH' : 'POST', body: changed })
      navigate(`/networks/${network.id}`)
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }
  const slider = (key, min, max) => (
    <div className="slider">
      <label htmlFor={key}>{t(key)}</label>
      <p className="hint">{t(`${key}_hint`)}</p>
      <div>
        <input type="range" id={key} min={min} max={max} value={values[key]} onChange={(e) => set({ [key]: e.target.valueAsNumber })} />
        <output htmlFor={key}><strong>{values[key]}</strong></output>
      </div>
    </div>
  )

  return (
    <section className="page">
      <h1>{t(id ? 'editNetwork' : 'newNetwork')}</h1>
      <p className="lead">{t('formLead')}</p>
      <div className="chips" role="group" aria-label={t('examples')}>
        {atlas.pathways.filter((p) => p.preset).map((p) => (
          <button type="button" key={p.id} onClick={() => set(fromPreset(p.preset, atlas))}>{p[`title_${lang}`]}</button>
        ))}
      </div>
      <form onSubmit={submit} className="stack">
        <fieldset>
          <legend>{t('startingMolecules')}</legend>
          <p className="hint">{t('startingHint')}</p>
          <div className="starters">
            {atlas.molecules.filter((m) => m.is_starter).map((m) => (
              <div key={m.id} className={`starter ${roleOf(m)}`}>
                <Molecule3D geometry={m.geometry} label={m[`name_${lang}`]} />
                <label htmlFor={`m${m.id}`} className="molecule-name">{m[`name_${lang}`]}</label>
                <select id={`m${m.id}`} value={roleOf(m)} onChange={(e) => setRole(m, e.target.value)}>
                  <option value="">{t('roleNone')}</option>
                  <option value="food">{t('roleFood')}</option>
                  <option value="seed">{t('roleSeed')}</option>
                </select>
              </div>
            ))}
          </div>
          {problem('food') || problem('seeds')}
        </fieldset>
        <fieldset>
          <legend>{t('allowedReactions')}</legend>
          <div className="rules">
            {Object.entries(FAMILIES).map(([family, rules]) => (
              <fieldset key={family}>
                <legend>{t(`family_${family}`)}</legend>
                {rules.map((rule) => (
                  <label key={rule} className="check">
                    <input type="checkbox" checked={values.rules.includes(rule)} onChange={() => toggleRule(rule)} />
                    <span>{t(`rule_${rule}`)}<small>{t(`rule_${rule}_hint`)}</small></span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          {problem('rules')}
        </fieldset>
        <fieldset>
          <legend>{t('limits')}</legend>
          {slider('generations', 1, 5)}
          {slider('max_carbons', 2, 6)}
        </fieldset>
        <label className="field">{t('name')}
          <input value={values.name} maxLength={100} required onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="field">{t('notes')}
          <textarea value={values.description} maxLength={2000} rows={2} onChange={(e) => set({ description: e.target.value })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={values.is_public} onChange={(e) => set({ is_public: e.target.checked })} />{t('makeNetworkPublic')}
        </label>
        <ErrorMessage error={error} />
        <button className="button" disabled={busy}>{t(busy ? 'building' : id ? 'saveChanges' : 'buildNetwork')}</button>
      </form>
    </section>
  )
}
