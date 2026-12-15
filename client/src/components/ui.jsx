import { useEffect, useRef } from 'react'
import { useI18n } from '../lib/i18n.jsx'

export function Loading() {
  const { t } = useI18n()
  return <p className="loading" role="status">{t('loading')}</p>
}

export function ErrorMessage({ error, onRetry }) {
  const { t } = useI18n()
  if (!error) return null
  return (
    <div className="error" role="alert">
      <p>{t(error.message)}</p>
      {onRetry && <button type="button" className="button quiet" onClick={onRetry}>{t('retry')}</button>}
    </div>
  )
}

/** "survives" / "washes out": always an icon and a word, never colour alone. */
export function Fate({ alive }) {
  const { t } = useI18n()
  return <span className={`fate ${alive ? 'alive' : 'dead'}`}>{alive ? '●' : '○'} {t(alive ? 'survives' : 'washesOut')}</span>
}

/** Browser-native modal: focus stays inside and Escape closes it. */
export function ConfirmDialog({ text, action, onConfirm, onCancel }) {
  const { t } = useI18n()
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog ref={ref} onClose={onCancel}>
      <p>{text}</p>
      <div className="actions">
        <button type="button" className="button danger" onClick={onConfirm}>{action}</button>
        <button type="button" className="button quiet" onClick={() => ref.current.close()}>{t('cancel')}</button>
      </div>
    </dialog>
  )
}
