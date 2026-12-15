import { useState } from 'react'
import { NetworkGraph } from '../components/NetworkGraph.jsx'
import { ErrorMessage, Loading } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'

export function NetworkPage() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { data, error, loading, reload } = useApi('/network')
  const [cycleId, setCycleId] = useState(null)
  const [speciesId, setSpeciesId] = useState(2) // glycolaldehyde, the smallest sugar

  if (loading && !data) return <Loading />
  if (error) return <section className="page"><ErrorMessage error={error} onRetry={reload} /></section>

  const cycle = data.cycles.find((c) => c.id === cycleId)
  const species = data.species.find((s) => s.id === speciesId)
  const counts = { species: data.species.length, reactions: data.reactions.length, cycles: data.cycles.length }
  return (
    <section className="page">
      <h1>{t('networkTitle')}</h1>
      <p className="lead">{t('networkLead', counts)}</p>
      <div className="chips" role="group" aria-label={t('cyclesLabel')}>
        <button type="button" aria-pressed={!cycle} onClick={() => setCycleId(null)}>{t('wholeNetwork')}</button>
        {data.cycles.map((c) => (
          <button type="button" key={c.id} aria-pressed={c.id === cycleId} onClick={() => setCycleId(c.id)}>
            {c.name === 'Breslow cycle' ? t('breslow') : t('cycleNumber', { n: c.id })}
          </button>
        ))}
      </div>
      <NetworkGraph network={data} cycle={cycle?.species_ids} selectedId={speciesId} onSelect={setSpeciesId} />
      <p className="caption">{t('networkCaption')}</p>
      {species && (
        <SpeciesDetails key={species.id} species={species} network={data} onSelect={setSpeciesId}
          canEdit={user?.role === 'admin'} onSaved={reload} />
      )}
    </section>
  )
}

function SpeciesDetails({ species, network, onSelect, canEdit, onSaved }) {
  const { t, number } = useI18n()
  const name = (id) => network.species.find((s) => s.id === id).name
  const reactions = network.reactions.filter((r) => r.species.some((s) => s.species_id === species.id))

  const side = (reaction, role) =>
    reaction.species.filter((s) => s.role === role).map((s, i) => (
      <span key={s.species_id}>
        {i > 0 && ' + '}{s.count > 1 && `${s.count} `}
        {s.species_id === species.id ? <strong>{name(s.species_id)}</strong> : (
          <button type="button" className="text-button" onClick={() => onSelect(s.species_id)}>{name(s.species_id)}</button>
        )}
      </span>
    ))

  return (
    <div className="species">
      <div>
        <h2>{species.name}</h2>
        {/* shown through <img>, so markup inside the SVG can never run as code */}
        <img className="structure" alt={t('structureOf', { name: species.name })} width="240" height="150"
          src={`data:image/svg+xml;utf8,${encodeURIComponent(species.structure_svg)}`} />
        <dl className="facts">
          <dt>SMILES</dt><dd>{species.smiles}</dd>
          <dt>{t('kind')}</dt><dd>{t(`kind_${species.kind}`)}</dd>
          <dt>{t('generation')}</dt><dd>{species.generation}</dd>
        </dl>
        {species.notes && !canEdit && <p>{species.notes}</p>}
        {canEdit && <SpeciesForm species={species} onSaved={onSaved} />}
      </div>
      <div className="table-scroll">
        <h3>{t('reactionsOf', { n: reactions.length })}</h3>
        <table>
          <thead><tr><th>{t('reaction')}</th><th>{t('rule')}</th><th>Ea, {t('kJ/mol')}</th></tr></thead>
          <tbody>
            {reactions.map((r) => (
              <tr key={r.id}>
                <td>{side(r, 'reactant')} → {side(r, 'product')}</td>
                <td>{t(`rule_${r.rule}`)}</td>
                <td>{number(r.ea_kj, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SpeciesForm({ species, onSaved }) {
  const { t } = useI18n()
  const [error, setError] = useState(null)

  async function submit(event) {
    event.preventDefault()
    setError(null)
    try {
      await api(`/network/species/${species.id}`, {
        method: 'PATCH', body: Object.fromEntries(new FormData(event.currentTarget)),
      })
      onSaved()
    } catch (err) {
      setError(err)
    }
  }
  return (
    <form onSubmit={submit} className="stack">
      <label className="field">{t('name')}<input name="name" defaultValue={species.name} required maxLength={80} /></label>
      <label className="field">{t('notes')}<textarea name="notes" defaultValue={species.notes} maxLength={1000} rows={3} /></label>
      <ErrorMessage error={error} />
      <button className="button">{t('saveChanges')}</button>
    </form>
  )
}
