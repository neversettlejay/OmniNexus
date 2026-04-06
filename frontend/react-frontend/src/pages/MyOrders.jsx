import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiGet } from '../api/index.js';

const STATUS_COLORS = { pending: 'warning', paid: 'success', shipped: 'primary', cancelled: 'danger' };

export default function MyOrders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet('/api/orders', token).then(d => {
      setOrders(Array.isArray(d) ? d : d.data ?? []);
    }).finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  return (
    <div className="container page fade-in">
      <h1 className="mb-8">My <span className="text-gradient">Orders</span></h1>
      {orders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 'var(--space-16)' }}>
          <p style={{ fontSize: '2.5rem', marginBottom: 'var(--space-4)' }}>📦</p>
          <h3>No orders yet</h3>
          <a href="/products" className="btn btn-primary" style={{ marginTop: 'var(--space-6)' }}>Start Shopping</a>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {orders.map(order => (
            <div key={order.id} className="card">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <strong>Order #{order.id}</strong>
                  <span className="text-muted text-sm" style={{ marginLeft: 'var(--space-4)' }}>
                    {new Date(order.placedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`badge badge-${STATUS_COLORS[order.status] ?? 'muted'}`}>
                    {order.status}
                  </span>
                  <strong style={{ fontSize: '1.1rem' }}>${Number(order.total).toFixed(2)}</strong>
                </div>
              </div>
              {order.items?.length > 0 && (
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
                    <tbody>
                      {order.items.map(item => (
                        <tr key={item.id}>
                          <td><strong>{item.product?.name ?? `Product #${item.productId}`}</strong></td>
                          <td>{item.quantity}</td>
                          <td>${Number(item.unitPrice).toFixed(2)}</td>
                          <td>${(item.quantity * item.unitPrice).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {order.shippingAddress && (
                <div className="mt-4 p-4" style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-md)' }}>
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-secondary text-sm block mb-1 font-bold">Shipping Address:</span>
                      <p className="text-sm">{order.shippingAddress}</p>
                    </div>
                    {order.trackingNumber ? (
                      <div className="text-right">
                        <span className="text-secondary text-sm block mb-1 font-bold">Tracking Number:</span>
                        <a 
                          href={`https://www.purolator.com/en/shipping/tracker?pin=${order.trackingNumber}`} 
                          target="_blank" rel="noreferrer"
                          className="btn btn-sm btn-primary"
                        >
                          Track on Purolator
                        </a>
                      </div>
                    ) : (
                      <div className="text-right">
                        <span className="text-secondary text-sm block mb-1 font-bold">Shipping Method:</span>
                        <p className="text-sm">{order.shippingMethod || 'Standard'}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
