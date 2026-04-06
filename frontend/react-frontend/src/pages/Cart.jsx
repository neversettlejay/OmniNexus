import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiDelete, apiPatch } from '../api/index.js';

export default function Cart() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCart = async () => {
    try {
      const res = await fetch('/api/cart', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setCart(data);
    } finally { setLoading(false); }
  };

  useEffect(() => { if (token) fetchCart(); }, [token]);

  const updateQty = async (itemId, qty) => {
    if (qty <= 0) { await removeItem(itemId); return; }
    await apiPatch(`/api/cart/items/${itemId}`, { quantity: qty }, token);
    fetchCart();
  };

  const removeItem = async (itemId) => {
    await apiDelete(`/api/cart/items/${itemId}`, token);
    fetchCart();
  };

  const total = cart?.items?.reduce((sum, i) => sum + i.quantity * (i.product?.price ?? 0), 0) ?? 0;

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  return (
    <div className="container page fade-in">
      <h1 className="mb-8">Shopping <span className="text-gradient">Cart</span></h1>
      {!cart?.items?.length ? (
        <div className="empty-cart card" style={{ textAlign: 'center', padding: 'var(--space-16)' }}>
          <p style={{ fontSize: '3rem' }}>🛒</p>
          <h3 className="mb-4">Your cart is empty</h3>
          <button className="btn btn-primary" onClick={() => navigate('/products')}>Browse Products</button>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cart.items.map(item => (
              <div key={item.id} className="cart-item card">
                <img
                  src={item.product?.imageUrl || `https://picsum.photos/seed/${item.productId}/120/90`}
                  alt={item.product?.name}
                  className="cart-img"
                />
                <div className="cart-item-info">
                  <strong>{item.product?.name}</strong>
                  <span className="text-muted text-sm">SKU: {item.product?.sku}</span>
                </div>
                <div className="qty-control">
                  <button className="btn btn-ghost btn-sm" onClick={() => updateQty(item.id, item.quantity - 1)}>−</button>
                  <span className="qty-num">{item.quantity}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => updateQty(item.id, item.quantity + 1)}>+</button>
                </div>
                <div className="item-price">${(item.quantity * (item.product?.price ?? 0)).toFixed(2)}</div>
                <button className="btn btn-danger btn-sm" onClick={() => removeItem(item.id)}>✕</button>
              </div>
            ))}
          </div>
          <div className="cart-summary card">
            <h3 className="mb-6">Order Summary</h3>
            <div className="summary-row"><span>Subtotal</span><strong>${total.toFixed(2)}</strong></div>
            <div className="summary-row"><span>Shipping</span><strong className="text-success">Free</strong></div>
            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: 'var(--space-4) 0' }} />
            <div className="summary-row total-row">
              <span>Total</span>
              <strong style={{ fontSize: '1.3rem' }}>${total.toFixed(2)}</strong>
            </div>
            <button className="btn btn-primary w-full" style={{ marginTop: 'var(--space-6)' }}
              onClick={() => navigate('/checkout')}>
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
      <style>{`
        .cart-layout { display: grid; grid-template-columns: 1fr 320px; gap: var(--space-6); align-items: start; }
        .cart-items { display: flex; flex-direction: column; gap: var(--space-4); }
        .cart-item { display: flex; align-items: center; gap: var(--space-4); flex-wrap: wrap; }
        .cart-img { width: 80px; height: 60px; object-fit: cover; border-radius: var(--radius-sm); }
        .cart-item-info { flex: 1; display: flex; flex-direction: column; gap: 4px; }
        .qty-control { display: flex; align-items: center; gap: var(--space-2); }
        .qty-num { font-weight: 600; min-width: 24px; text-align: center; }
        .item-price { font-weight: 700; min-width: 80px; text-align: right; }
        .summary-row { display: flex; justify-content: space-between; margin-bottom: var(--space-3); color: var(--text-secondary); }
        .total-row { color: var(--text-primary); }
        .text-success { color: var(--color-success); }
        @media (max-width: 768px) { .cart-layout { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
