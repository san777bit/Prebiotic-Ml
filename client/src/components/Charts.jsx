import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { LENGTH_COLORS, LENGTHS } from '../lib/chemistry.js'
import { useI18n } from '../lib/i18n.jsx'

const AXIS = { stroke: 'var(--line)', tick: { fill: 'var(--ink-soft)', fontSize: 12 }, tickLine: false }
const GRID = <CartesianGrid stroke="var(--line-soft)" vertical={false} />
const TOOLTIP = { contentStyle: { borderRadius: 6, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', fontSize: 13 } }
const MARGIN = { top: 14, right: 18, bottom: 22, left: 8 }

const xLabel = (value) => ({ value, position: 'insideBottom', offset: -14, fill: 'var(--ink-soft)', fontSize: 12 })

/** Title, legend, chart and the same numbers as a table for screen readers and copying. */
export function ChartCard({ title, note, legend, columns, rows, height = 260, children }) {
  const { t, number } = useI18n()
  return (
    <figure className="chart">
      <figcaption>
        <h3>{title}</h3>
        {note && <p>{note}</p>}
      </figcaption>
      {legend && (
        <ul className="legend">
          {legend.map(({ name, color }) => (
            <li key={name}><span style={{ background: color }} aria-hidden="true" />{name}</li>
          ))}
        </ul>
      )}
      <div style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
      <details>
        <summary>{t('asTable')}</summary>
        <div className="table-scroll">
          <table>
            <thead><tr>{columns.map((c) => <th key={c.key}>{c.name}</th>)}</tr></thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key}>{typeof row[c.key] === 'string' ? row[c.key] : number(row[c.key], 5)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

/**
 * Line chart. series: [{ key, name, color }]. mark: { x, label } draws a vertical line,
 * level: { y, label } a horizontal one.
 */
export function Lines({ title, note, rows, x, xName, series, logX, logY, ticks, yTicks, yDomain, mark, level, digits = 2 }) {
  const { number } = useI18n()
  const many = series.length > 1
  return (
    <ChartCard title={title} note={note} rows={rows} legend={many ? series : null}
      columns={[{ key: x, name: xName }, ...series.map(({ key, name }) => ({ key, name }))]}>
      <LineChart data={rows} margin={MARGIN}>
        {GRID}
        <XAxis {...AXIS} dataKey={x} type="number" domain={['dataMin', 'dataMax']} ticks={ticks}
          scale={logX ? 'log' : 'linear'} tickFormatter={(v) => number(v, 0)} label={xLabel(xName)} />
        <YAxis {...AXIS} width={58} scale={logY ? 'log' : 'linear'} domain={yDomain ?? ['auto', 'auto']}
          ticks={yTicks} allowDataOverflow={Boolean(yDomain)} tickFormatter={(v) => number(v, digits)} />
        <Tooltip {...TOOLTIP} formatter={(v, name) => [number(v, digits + 1), name]}
          labelFormatter={(v) => `${xName}: ${number(v, 0)}`} />
        {level && <ReferenceLine y={level.y} stroke="var(--ink-soft)"
          label={{ value: level.label, position: 'insideBottomRight', fill: 'var(--ink-soft)', fontSize: 12 }} />}
        {mark && <ReferenceLine x={mark.x} stroke="var(--ink)" strokeDasharray="3 4"
          label={{ value: mark.label, position: 'insideTopLeft', fill: 'var(--ink)', fontSize: 12 }} />}
        {series.map(({ key, name, color }) => (
          <Line key={key} dataKey={key} name={name} stroke={color} strokeWidth={2}
            dot={rows.length <= 10 ? { r: 4, fill: color, strokeWidth: 0 } : false}
            activeDot={{ r: 5 }} isAnimationActive={false} />
        ))}
      </LineChart>
    </ChartCard>
  )
}

/** Sugar carbon over time, one layer per chain length. */
export function SugarsOverTime({ title, course, yMax }) {
  const { t, number } = useI18n()
  const rows = course.t.map((time, i) => ({
    t: time, ...Object.fromEntries(LENGTHS.map((n) => [n, course.carbon_by_length[n][i] * 1000])), // mmol/L
  }))
  const layers = LENGTHS.map((key) => ({ key, name: key, color: LENGTH_COLORS[key] }))
  return (
    <ChartCard title={title} rows={rows} legend={layers}
      columns={[{ key: 't', name: t('timeMin') }, ...layers.map(({ key, name }) => ({ key, name }))]}>
      <AreaChart data={rows} margin={MARGIN}>
        {GRID}
        <XAxis {...AXIS} dataKey="t" type="number" domain={['dataMin', 'dataMax']}
          tickFormatter={(v) => number(v, 0)} label={xLabel(t('timeMin'))} />
        <YAxis {...AXIS} width={58} domain={[0, yMax]} tickFormatter={(v) => number(v, 2)} />
        <Tooltip {...TOOLTIP} formatter={(v, name) => [`${number(v, 3)} ${t('mmol/L')}`, name]}
          labelFormatter={(v) => `${number(v, 0)} ${t('min')}`} />
        {layers.map(({ key, color }) => (
          <Area key={key} dataKey={key} stackId="sugar" stroke="var(--paper)" strokeWidth={1} fill={color}
            fillOpacity={1} isAnimationActive={false} />
        ))}
      </AreaChart>
    </ChartCard>
  )
}

/** Horizontal bars around zero: sign shown by side and colour. */
export function SignedBars({ title, note, rows, xName, colors }) {
  const { t, number } = useI18n()
  return (
    <ChartCard title={title} note={note} rows={rows} height={rows.length * 34 + 50}
      columns={[{ key: 'name', name: t('parameter') }, { key: 'value', name: xName }]}>
      <BarChart data={rows} layout="vertical" margin={MARGIN}>
        <XAxis {...AXIS} type="number" domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]}
          tickFormatter={(v) => number(v, 1)} label={xLabel(xName)} />
        <YAxis {...AXIS} type="category" dataKey="name" width={150} />
        <Tooltip {...TOOLTIP} cursor={{ fill: 'var(--subtle)' }} formatter={(v) => [number(v, 2), xName]} />
        <ReferenceLine x={0} stroke="var(--ink-soft)" />
        <Bar dataKey="value" barSize={14} radius={4} isAnimationActive={false}>
          {rows.map((row) => <Cell key={row.name} fill={row.value < 0 ? colors[0] : colors[1]} />)}
        </Bar>
      </BarChart>
    </ChartCard>
  )
}
