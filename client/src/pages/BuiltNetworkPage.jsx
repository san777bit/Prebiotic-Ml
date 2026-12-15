import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Molecule3D } from '../components/Molecule3D.jsx'
import { ElementLegend } from '../components/Molecules.jsx'
import { Network3D } from '../components/Network3D.jsx'
import { ConfirmDialog, ErrorMessage, Loading } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { useI18n } from '../lib/i18n.jsx'
import { nameMap, prettyFormula } from '../lib/names.js'
import { useApi } from '../lib/useApi.js'
import { NotFoundPage } from './NotFoundPage.jsx'

const MAX_CYCLE_BUTTONS = 12 // ordered from the shortest cycle

export function BuiltNetworkPage() {
  const { id } = useParams()
  const network = useApi(`/networks/${id}`)
  const atlas = useApi('/atlas')
  const error = network.error ?? atlas.error
  if (network.loading || atlas.loading) return <Loading />
  if (error?.status === 404 || error?.status === 400) return <NotFoundPage />
  if (error) return <section className="page"><ErrorMessage error={error} onRetry={network.error ? network.reload : atlas.reload} /></section>
  return <Network key={id} network={network.data.network} canEdit={network.data.can_edit} molecules={atlas.data.molecules} />
}

function Network({ network, canEdit, molecules }) {
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const { result } = network
  const names = useMemo(() => nameMap(result.species, molecules, lang), [result, molecules, lang])
  // either a cycle or a molecule is highlighted, never both
  const [cycle, setCycle] = useState(null) // index in result.cycles
  const [selected, setSelected] = useState(null) // SMILES
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)

  const highlight = ({ cycle = null, smiles = null }) => {
    setCycle(cycle)
    setSelected(smiles)
  }
  async function remove() {
    try {
      await api(`/networks/${network.id}`, { method: 'DELETE' })
      navigate('/networks?scope=mine')
    } catch (err) {
      setDeleting(false)
      setError(err)
    }
  }
  const starting = (ids) => ids.map((id) => molecules.find((m) => m.id === id)[`name_${lang}`]).join(', ')

  return (
    <section className="page">
      <div className="title-row">
        <h1>{network.name}</h1>
        {canEdit && (
          <div className="actions">
            <Link className="button quiet" to="edit">{t('edit')}</Link>
            <button type="button" className="button quiet" onClick={() => setDeleting(true)}>{t('delete')}</button>
          </div>
        )}
      </div>
      {network.description && <p className="lead">{network.description}</p>}
      <p className="hint">{t('by', { name: network.author })}{!network.is_public && `, ${t('privateNetwork')}`}</p>
      <ErrorMessage error={error} />
      <dl className="counts">
        <div><dt>{t('moleculesCount')}</dt><dd>{result.species.length}</dd></div>
        <div><dt>{t('reactionsCount')}</dt><dd>{result.reactions.length}</dd></div>
        <div><dt>{t('cyclesCount')}</dt><dd>{result.cycles.length}</dd></div>
      </dl>
      <p>
        {t('supplyOf', { names: starting(network.food) })}{' '}
        {network.seeds.length > 0 && t('traceOf', { names: starting(network.seeds) })}
      </p>
      <p>{t(result.cycles.length ? 'hasCycles' : 'noCycles')}</p>
      {result.truncated && <p className="notice">{t('truncated')}</p>}
      {result.cycles.length > 0 && (
        <div className="chips" role="group" aria-label={t('cyclesLabel')}>
          <button type="button" aria-pressed={cycle === null} onClick={() => highlight({})}>{t('wholeNetwork')}</button>
          {result.cycles.slice(0, MAX_CYCLE_BUTTONS).map((c, i) => (
            <button type="button" key={c.join()} aria-pressed={cycle === i} onClick={() => highlight({ cycle: i })}>
              {t('cycleNumber', { n: i + 1 })}
            </button>
          ))}
        </div>
      )}
      <Network3D result={result} names={names} cycle={cycle === null ? null : result.cycles[cycle]} selected={selected}
        onSelect={(smiles) => highlight({ smiles })} />
      <ElementLegend />
      <p className="caption">{t('network3dCaption')}</p>
      <Details result={result} names={names} selected={selected} molecules={molecules}
        onSelect={(smiles) => highlight({ smiles: smiles === selected ? null : smiles })} />
      {deleting && (
        <ConfirmDialog text={t('deleteNetworkConfirm', { name: network.name })} action={t('delete')}
          onConfirm={remove} onCancel={() => setDeleting(false)} />
      )}
    </section>
  )
}

/** The same network as text: a button for every molecule and a table of reactions. */
function Details({ result, names, selected, onSelect, molecules }) {
  const { t } = useI18n()
  const species = result.species.find((s) => s.smiles === selected)
  const known = molecules.find((m) => m.smiles === selected)
  const reactions = species
    ? result.reactions.filter((r) => [...r.reactants, ...r.products].includes(selected))
    : result.reactions
  const side = (list) => [...new Set(list)].map((s, i) => {
    const count = list.filter((x) => x === s).length
    return (
      <span key={s}>{i > 0 && ' + '}{count > 1 && `${count} `}
        <button type="button" className="text-button" aria-pressed={s === selected} onClick={() => onSelect(s)}>{names.get(s)}</button>
      </span>
    )
  })
  return (
    <>
      <h2 className="spaced">{t('moleculesCount')}</h2>
      <div className="chips">
        {result.species.map((s) => (
          <button type="button" key={s.smiles} aria-pressed={s.smiles === selected} onClick={() => onSelect(s.smiles)}>{names.get(s.smiles)}</button>
        ))}
      </div>
      <div className={species ? 'detail' : ''}>
        {species && (
          <div>
            <Molecule3D geometry={species} label={names.get(selected)} live />
            <h3>{names.get(selected)}</h3>
            <dl className="facts">
              <dt>{t('formula')}</dt><dd className="formula">{prettyFormula(species.formula)}</dd>
              <dt>SMILES</dt><dd className="formula">{species.smiles}</dd>
              <dt>{t('generation')}</dt><dd>{species.generation}</dd>
            </dl>
            {known && <Link to={`/atlas/molecules/${known.slug}`}>{t('inAtlas')}</Link>}
          </div>
        )}
        <div className="table-scroll">
          <h3>{t(species ? 'reactionsOf' : 'allReactions', { n: reactions.length })}</h3>
          <table>
            <thead><tr><th>{t('reaction')}</th><th>{t('rule')}</th></tr></thead>
            <tbody>
              {reactions.map((r, i) => (
                <tr key={i}><td>{side(r.reactants)} → {side(r.products)}</td><td>{t(`rule_${r.rule}`)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
