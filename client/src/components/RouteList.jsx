import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { Molecule3D } from './Molecule3D.jsx'

export function RouteList({ pathways, molecules }) {
  const { lang } = useI18n()
  return (
    <ul className="routes">
      {pathways.map((p) => {
        const product = molecules.find((m) => m.id === p.product_id)
        return (
          <li key={p.id}>
            <Link to={`/atlas/${p.slug}`} className="route">
              <Molecule3D geometry={product.geometry} label={product[`name_${lang}`]} />
              <div><h3>{p[`title_${lang}`]}</h3><p>{p[`summary_${lang}`]}</p></div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
