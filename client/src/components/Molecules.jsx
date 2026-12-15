import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { prettyFormula } from '../lib/names.js'
import { COLORS } from '../lib/scene3d.js'
import { useTheme } from '../lib/theme.jsx'
import { Molecule3D } from './Molecule3D.jsx'

/** Small 3D picture with a name; opens the page of the molecule. */
export function MoleculeLink({ molecule, count = 1 }) {
  const { lang } = useI18n()
  const name = molecule[`name_${lang}`]
  return (
    <Link to={`/atlas/molecules/${molecule.slug}`} className="molecule-link">
      <Molecule3D geometry={molecule.geometry} label={name} />
      <span className="molecule-name">{count > 1 && <strong>{count} × </strong>}{name}</span>
      <span className="formula">{prettyFormula(molecule.formula)}</span>
    </Link>
  )
}

/** One step of a route: molecules on both sides of the arrow and the conditions below. */
export function Equation({ step, molecules }) {
  const { lang } = useI18n()
  const side = (role) => step.molecules.filter((m) => m.role === role).map((m, i) => (
    <span key={m.molecule_id} className="equation">
      {i > 0 && <span className="sign">+</span>}
      <MoleculeLink molecule={molecules.find((x) => x.id === m.molecule_id)} count={m.count} />
    </span>
  ))
  return (
    <div className="step">
      <div className="equation">{side('reactant')}<span className="sign">→</span>{side('product')}</div>
      <p className="condition">{step[`condition_${lang}`]}</p>
    </div>
  )
}

export function ElementLegend() {
  const { t } = useI18n()
  const { theme } = useTheme()
  return (
    <ul className="elements">
      {['C', 'O', 'N', 'H'].map((element) => (
        <li key={element}><span style={{ background: COLORS[theme][element] }} aria-hidden="true" />{t(`element_${element}`)}</li>
      ))}
    </ul>
  )
}
