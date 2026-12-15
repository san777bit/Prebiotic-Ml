import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Results } from '../components/Results.jsx'
import { ConfirmDialog, ErrorMessage, Loading } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { PARAMETERS } from '../lib/chemistry.js'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'
import { NotFoundPage } from './NotFoundPage.jsx'

const POLL_MS = 1500
const isActive = (run) => run?.status === 'queued' || run?.status === 'running'

export function ExperimentPage() {
  const { id } = useParams()
  const { data, error, loading, reload } = useApi(`/experiments/${id}`)
  if (loading) return <Loading />
  if (error?.status === 404 || error?.status === 400) return <NotFoundPage />
  if (error) return <section className="page"><ErrorMessage error={error} onRetry={reload} /></section>
  return <Experiment key={id} experiment={data.experiment} canEdit={data.can_edit} />
}

function Experiment({ experiment, canEdit }) {
  const { t, number, lang } = useI18n()
  const navigate = useNavigate()
  const { data: history, reload: reloadHistory } = useApi(`/experiments/${experiment.id}/runs`)
  const [runId, setRunId] = useState(experiment.run_id)
  const [run, setRun] = useState(null)
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Load the chosen run and ask again every 1.5 s until Python has finished.
  useEffect(() => {
    if (!runId) return
    let timer
    let cancelled = false
    async function load() {
      try {
        const { run } = await api(`/runs/${runId}`)
        if (cancelled) return
        setRun(run)
        if (isActive(run)) timer = setTimeout(load, POLL_MS)
        else reloadHistory()
      } catch (err) {
        if (!cancelled) setError(err)
      }
    }
    load()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [runId, reloadHistory])

  async function start() {
    setError(null)
    try {
      const { run } = await api(`/experiments/${experiment.id}/runs`, { method: 'POST' })
      setRun(run)
      setRunId(run.id)
    } catch (err) {
      setError(err)
    }
  }
  async function remove() {
    try {
      await api(`/experiments/${experiment.id}`, { method: 'DELETE' })
      navigate('/experiments?scope=mine')
    } catch (err) {
      setDeleting(false)
      setError(err)
    }
  }

  const params = run?.params ?? experiment
  const outdated = PARAMETERS.some(({ key }) => params[key] !== experiment[key])
  return (
    <section className="page">
      <div className="title-row">
        <h1>{experiment.name}</h1>
        {canEdit && (
          <div className="actions">
            <button type="button" className="button" onClick={start} disabled={isActive(run)}>
              {t(isActive(run) ? 'status_running' : 'runSimulation')}
            </button>
            <Link className="button quiet" to="edit">{t('edit')}</Link>
            <button type="button" className="button quiet" onClick={() => setDeleting(true)}>{t('delete')}</button>
          </div>
        )}
      </div>
      {experiment.description && <p className="lead">{experiment.description}</p>}
      <p className="hint">{t('by', { name: experiment.author })}{!experiment.is_public && `, ${t('private')}`}</p>
      <dl className="parameters">
        {PARAMETERS.map(({ key, unit }) => (
          <div key={key}><dt>{t(key)}</dt><dd>{number(params[key])} {t(unit)}</dd></div>
        ))}
      </dl>
      {outdated && <p className="notice">{t('outdated')}</p>}
      <ErrorMessage error={error} />
      {!runId && <p className="empty">{t(canEdit ? 'runFirst' : 'notRun')}</p>}
      {isActive(run) && <p className="loading" role="status">{t(`status_${run.status}`)}. {t('runTakes')}</p>}
      {run?.status === 'failed' && <div className="error" role="alert"><p>{t('runFailed')} {t(run.error)}</p></div>}
      {run?.status === 'done' && <Results params={run.params} result={run.result} />}

      {history?.runs.length > 1 && (
        <>
          <h2>{t('runHistory')}</h2>
          <ul className="history">
            {history.runs.map((r) => (
              <li key={r.id}>
                <button type="button" className="text-button" aria-pressed={r.id === runId} onClick={() => setRunId(r.id)}>
                  {new Date(r.created_at).toLocaleString(lang)}
                </button>
                {r.status === 'done' ? `${t('ratioShort')}: ${number(r.ratio)}` : t(`status_${r.status}`)}
              </li>
            ))}
          </ul>
        </>
      )}
      {deleting && (
        <ConfirmDialog text={t('deleteConfirm', { name: experiment.name })} action={t('delete')}
          onConfirm={remove} onCancel={() => setDeleting(false)} />
      )}
    </section>
  )
}
