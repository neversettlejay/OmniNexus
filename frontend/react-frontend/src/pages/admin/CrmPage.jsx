import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiGet, apiPatch, apiPost, apiDelete } from '../../api/index.js';

const SEG_COLORS = { general: 'muted', vip: 'warning', at_risk: 'danger' };
const STA_COLORS = { active: 'success', churned: 'danger', prospect: 'muted' };

export default function CrmPage() {
  const { token } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState(null);
  const [tags, setTags] = useState([]);
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ segment: '', status: '', search: '' });

  const loadAll = async () => {
    const params = new URLSearchParams();
    if (filters.segment) params.set('segment', filters.segment);
    if (filters.status)  params.set('status', filters.status);
    const [cust, st, tgs] = await Promise.all([
      apiGet(`/api/crm/customers?${params}`, token),
      apiGet('/api/crm/stats', token),
      apiGet('/api/crm/tags', token),
    ]);
    setCustomers(cust.data ?? cust);
    setStats(st);
    setTags(Array.isArray(tgs) ? tgs : tgs.data ?? []);
    setLoading(false);
  };

  useEffect(() => { loadAll(); }, [token, filters]);

  const openDetail = (c) => setSelected(c);

  const addNote = async () => {
    if (!note.trim() || !selected) return;
    await apiPost(`/api/crm/customers/${selected.id}/notes`, { body: note }, token);
    setNote('');
    const updated = await apiGet(`/api/crm/customers/${selected.id}`, token);
    setSelected(updated.customer ?? updated);
  };

  const deleteNote = async (noteId) => {
    await apiDelete(`/api/crm/notes/${noteId}`, token);
    const updated = await apiGet(`/api/crm/customers/${selected.id}`, token);
    setSelected(updated.customer ?? updated);
  };

  const updateSegment = async (id, segment) => {
    await apiPatch(`/api/crm/customers/${id}`, { segment }, token);
    loadAll();
  };

  return (
    <div className="container page fade-in">
      <h1 className="mb-6">CRM <span className="text-gradient">Dashboard</span></h1>

      {/* Stats */}
      {stats && (
        <div className="crm-stats mb-8">
          {stats.bySegment?.map(s => (
            <div key={s.segment} className="card crm-stat-card">
              <span className={`badge badge-${SEG_COLORS[s.segment]??'muted'} mb-2`}>{s.segment}</span>
              <strong style={{ fontSize: '1.6rem', fontFamily: 'var(--font-display)' }}>{s.count}</strong>
              <span className="text-muted text-xs">customers</span>
              <span className="text-xs" style={{ color: 'var(--color-accent)' }}>
                Avg LTV: ${Number(s.avgLtv ?? 0).toFixed(0)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-4 mb-6 flex-wrap">
        <select className="form-select" style={{ width: 160 }}
          value={filters.segment} onChange={e => setFilters(f => ({...f, segment: e.target.value}))}>
          <option value="">All Segments</option>
          {['general','vip','at_risk'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="form-select" style={{ width: 160 }}
          value={filters.status} onChange={e => setFilters(f => ({...f, status: e.target.value}))}>
          <option value="">All Statuses</option>
          {['active','churned','prospect'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="crm-layout">
        {/* Customer List */}
        <div>
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>User ID</th><th>Segment</th><th>Status</th><th>LTV</th><th>Actions</th></tr></thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => openDetail(c)}>
                      <td>
                        <strong>{c.user?.name ?? `User #${c.userId}`}</strong>
                        <div className="text-xs text-muted">{c.user?.email ?? ''}</div>
                      </td>
                      <td>
                        <select className="form-select" style={{ width: 'auto', fontSize: '0.78rem', padding: '2px 6px' }}
                          value={c.segment}
                          onClick={e => e.stopPropagation()}
                          onChange={e => updateSegment(c.id, e.target.value)}>
                          {['general','vip','at_risk'].map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td><span className={`badge badge-${STA_COLORS[c.status]??'muted'}`}>{c.status}</span></td>
                      <td><strong style={{ color: 'var(--color-accent)' }}>${Number(c.lifetimeValue).toFixed(2)}</strong></td>
                      <td><button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); openDetail(c); }}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        {selected && (
          <div className="card crm-detail slide-in">
            <div className="flex justify-between items-center mb-6">
              <h3>Customer Detail</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="mb-4">
              <div className="flex justify-between mb-2">
                <span className="text-muted text-sm">Customer Name</span>
                <strong>{selected.user?.name ?? `User #${selected.userId}`}</strong>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-muted text-sm">Email Address</span>
                <span className="text-sm">{selected.user?.email ?? 'Unknown'}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-muted text-sm">Lifetime Value</span>
                <strong style={{ color: 'var(--color-accent)' }}>${Number(selected.lifetimeValue).toFixed(2)}</strong>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-muted text-sm">Segment</span>
                <span className={`badge badge-${SEG_COLORS[selected.segment]??'muted'}`}>{selected.segment}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted text-sm">Status</span>
                <span className={`badge badge-${STA_COLORS[selected.status]??'muted'}`}>{selected.status}</span>
              </div>
            </div>

            {/* Tags */}
            <div className="mb-4">
              <p className="text-muted text-xs mb-2" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tags</p>
              <div className="flex gap-2 flex-wrap">
                {selected.tags?.map(t => (
                  <span key={t.id} className="badge" style={{ background: t.color + '30', color: t.color }}>{t.name}</span>
                ))}
                {selected.tags?.length === 0 && <span className="text-muted text-xs">No tags</span>}
              </div>
            </div>

            {/* Notes */}
            <div>
              <p className="text-muted text-xs mb-2" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>Notes</p>
              <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {selected.notes?.map(n => (
                  <div key={n.id} className="card" style={{ padding: 'var(--space-3)' }}>
                    <p className="text-secondary text-sm" style={{ marginBottom: 4 }}>{n.body}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-muted text-xs">{new Date(n.createdAt).toLocaleDateString()}</span>
                      <button className="btn btn-danger btn-sm" style={{ padding: '2px 8px', fontSize: '0.72rem' }} onClick={() => deleteNote(n.id)}>Delete</button>
                    </div>
                  </div>
                ))}
                {!selected.notes?.length && <p className="text-muted text-xs">No notes yet.</p>}
              </div>
              <div className="flex gap-2 mt-3">
                <input className="form-input" placeholder="Add a note…" value={note} onChange={e => setNote(e.target.value)} style={{ flex: 1 }} />
                <button className="btn btn-primary btn-sm" onClick={addNote}>Add</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .crm-stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: var(--space-4); }
        .crm-stat-card { display: flex; flex-direction: column; gap: var(--space-1); padding: var(--space-4); }
        .crm-layout { display: grid; grid-template-columns: 1fr ${selected ? '340px' : '0'}; gap: var(--space-6); transition: grid-template-columns var(--transition-base); }
        .crm-detail { min-width: 300px; }
      `}</style>
    </div>
  );
}
