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

  const updateTracking = async (id, trackingNumber) => {
    await apiPatch(`/api/orders/${id}/tracking`, { trackingNumber }, token);
    load();
  };

  return (
    <div className="container page fade-in">
      <h1 className="mb-8">Orders <span className="text-gradient">Admin</span></h1>
      {loading ? <div className="loading-center"><div className="spinner" /></div> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>#</th><th>User</th><th>Total</th><th>Status</th><th>Shipping & Tracking</th><th>Update Status</th></tr></thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td><strong>#{o.id}</strong></td>
                  <td>User #{o.userId}</td>
                  <td><strong>${Number(o.total).toFixed(2)}</strong></td>
                  <td><span className={`badge badge-${STATUS_COLORS[o.status]??'muted'}`}>{o.status}</span></td>
                  <td>
                    {o.shippingAddress ? (
                      <div className="text-xs text-muted mb-2 max-w-xs">{o.shippingAddress}</div>
                    ) : ( <span className="text-xs text-muted mb-2">No Address</span> )}
                    <div className="flex gap-2">
                       <input 
                         type="text" 
                         className="form-input" 
                         style={{ padding: '4px', fontSize: '0.8rem', width: '130px' }} 
                         placeholder="Purolator PIN"
                         defaultValue={o.trackingNumber || ''}
                         onBlur={e => { if (e.target.value !== o.trackingNumber) updateTracking(o.id, e.target.value); }}
                       />
                    </div>
                  </td>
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
