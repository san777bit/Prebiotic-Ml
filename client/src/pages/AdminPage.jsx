import { useState } from 'react'
import { ConfirmDialog, ErrorMessage, Loading } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'

export function AdminPage() {
  const { t, lang } = useI18n()
  const { user: me } = useAuth()
  const { data, error, loading, reload } = useApi('/users')
  const [actionError, setActionError] = useState(null)
  const [deleting, setDeleting] = useState(null)

  async function change(id, options) {
    setActionError(null)
    setDeleting(null)
    try {
      await api(`/users/${id}`, options)
    } catch (err) {
      setActionError(err)
    }
    reload()
  }

  return (
    <section className="page">
      <h1>{t('users')}</h1>
      <p className="lead">{t('usersLead')}</p>
      <ErrorMessage error={error} onRetry={reload} />
      <ErrorMessage error={actionError} />
      {loading && !data && <Loading />}
      {data && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{t('name')}</th><th>{t('email')}</th><th>{t('since')}</th><th>{t('experiments')}</th>
                <th>{t('role')}</th><th>{t('action')}</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{new Date(u.created_at).toLocaleDateString(lang)}</td>
                  <td>{u.experiments}</td>
                  <td>
                    <select value={u.role} disabled={u.id === me.id} aria-label={`${t('role')}: ${u.name}`}
                      onChange={(e) => change(u.id, { method: 'PATCH', body: { role: e.target.value } })}>
                      <option value="user">{t('role_user')}</option>
                      <option value="admin">{t('role_admin')}</option>
                    </select>
                  </td>
                  <td>
                    {u.id === me.id ? t('you') : (
                      <button type="button" className="text-button" onClick={() => setDeleting(u)}>{t('delete')}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {deleting && (
        <ConfirmDialog text={t('deleteUserConfirm', { name: deleting.name })} action={t('delete')}
          onConfirm={() => change(deleting.id, { method: 'DELETE' })} onCancel={() => setDeleting(null)} />
      )}
    </section>
  )
}
