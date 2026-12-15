import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CyclePreview } from '../components/CyclePreview.jsx'
import { ErrorMessage, Loading } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { DEFAULTS, PARAMETERS } from '../lib/chemistry.js'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'
import { NotFoundPage } from './NotFoundPage.jsx'

export function ExperimentFormPage() {
  const { id } = useParams()
  return id ? <EditExperiment id={id} /> : <ExperimentForm initial={DEFAULTS} />
}

function EditExperiment({ id }) {
  const { data, error, loading, reload } = useApi(`/experiments/${id}`)
  if (loading) return <Loading />
  if (error?.status === 404 || (data && !data.can_edit)) return <NotFoundPage />
  if (error) return <section className="page"><ErrorMessage error={error} onRetry={reload} /></section>
  return <ExperimentForm initial={data.experiment} id={id} />
}

function ExperimentForm({ initial, id }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [values, setValues] = useState(() =>
    Object.fromEntries(Object.keys(DEFAULTS).map((key) => [key, initial[key]])))
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }))
  const problem = (key) => error?.details.find((d) => d.field === key)?.message

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { experiment } = await api(id ? `/experiments/${id}` : '/experiments', {
        method: id ? 'PATCH' : 'POST', body: values,
      })
      navigate(`/experiments/${experiment.id}`)
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  const slider = ({ key, min, max, step, unit }) => (
    <div className="slider" key={key}>
      <label htmlFor={key}>{t(key)}</label>
      <p className="hint">{t(`${key}_hint`)}</p>
      <div>
        <input type="range" aria-label={t(key)} min={min} max={max} step={step}
          value={Number.isNaN(values[key]) ? min : values[key]} onChange={(e) => set(key, e.target.valueAsNumber)} />
        <input type="number" id={key} min={min} max={max} step="any" required
          value={Number.isNaN(values[key]) ? '' : values[key]} onChange={(e) => set(key, e.target.valueAsNumber)} />
        <span>{t(unit)}</span>
      </div>
      {problem(key) && <span className="field-error">{t(problem(key))}</span>}
    </div>
  )
  return (
    <section className="page">
      <h1>{t(id ? 'editExperiment' : 'newExperiment')}</h1>
      <div className="form-layout">
        <form onSubmit={submit} className="stack">
          <label className="field">{t('name')}
            <input value={values.name} maxLength={100} required onChange={(e) => set('name', e.target.value)} />
          </label>
          <label className="field">{t('question')}
            <textarea value={values.description} maxLength={2000} rows={2} onChange={(e) => set('description', e.target.value)} />
          </label>
          <fieldset><legend>{t('reactor')}</legend>{PARAMETERS.slice(0, 4).map(slider)}</fieldset>
          <fieldset>
            <legend>{t('barriers')}</legend>
            <p className="hint">{t('barriersHint')}</p>
            {PARAMETERS.slice(4).map(slider)}
          </fieldset>
          <label className="check">
            <input type="checkbox" checked={values.is_public} onChange={(e) => set('is_public', e.target.checked)} />
            {t('makePublic')}
          </label>
          <ErrorMessage error={error} />
          <button className="button" disabled={busy}>{t(id ? 'saveChanges' : 'createExperiment')}</button>
        </form>
        <CyclePreview values={values} />
      </div>
    </section>
  )
}
