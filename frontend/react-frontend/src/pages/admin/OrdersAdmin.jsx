import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiGet, apiPatch } from '../../api/index.js';

const STATUS_OPTS = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'];
const STATUS_COLORS = { pending: 'warning', paid: 'success', processing: 'primary', shipped: 'primary', delivered: 'success', cancelled: 'danger' };

export default function OrdersAdmin() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => apiGet('/api/orders', token)
    .then(d => setOrders(Array.isArray(d) ? d : d.data ?? []))
    .finally(() => setLoading(false));

  useEffect(() => { load(); }, [token]);

  const updateStatus = async (id, status) => {
    await apiPatch(`/api/orders/${id}/status`, { status }, token);
    load();
  };

  return (
    <div className="container page fade-in">
      <h1 className="mb-8">Orders <span className="text-gradient">Admin</span></h1>
      {loading ? <div className="loading-center"><div className="spinner" /></div> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>#</th><th>User</th><th>Total</th><th>Date</th><th>Status</th><th>Update Status</th></tr></thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td><strong>#{o.id}</strong></td>
                  <td>User #{o.userId}</td>
                  <td><strong>${Number(o.total).toFixed(2)}</strong></td>
                  <td className="text-muted text-sm">{new Date(o.placedAt).toLocaleDateString()}</td>
                  <td><span className={`badge badge-${STATUS_COLORS[o.status]??'muted'}`}>{o.status}</span></td>
                  <td>
                    <select className="form-select" style={{ width: 'auto', padding: '4px 8px', fontSize: '0.8rem' }}
                      value={o.status} onChange={e => updateStatus(o.id, e.target.value)}>
                      {STATUS_OPTS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
