import { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { useAuth } from '../context/AuthContext.jsx';
import { apiPost } from '../api/index.js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PK);

// ── Payment form inside Elements ─────────────────────────────
function CheckoutForm({ cart, total, clientSecret, orderId, shippingData }) {
  const { token } = useAuth();
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [shippingAddress, setShippingAddress] = useState('');
  const [billingAddress, setBillingAddress] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setError('');

    if (!shippingAddress.trim() || !billingAddress.trim()) {
      setError("Please fill out both Shipping and Billing addresses.");
      setProcessing(false);
      return;
    }

    try {
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: window.location.origin + '/account/orders' },
        redirect: 'if_required',
      });

      if (stripeError) {
        setError(stripeError.message || 'Payment failed');
        setProcessing(false);
        return;
      }

      if (paymentIntent?.status === 'succeeded') {
        await apiPost('/api/payments/confirm', {
          paymentIntentId: paymentIntent.id,
          orderId,
          shippingAddress,
          billingAddress,
          shippingMethod: shippingData?.name || 'Standard Ground',
        }, token);
        setSuccess(true);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setProcessing(false);
    }
  };

  if (success) return (
    <div style={{ textAlign: 'center', padding: 'var(--space-12)' }}>
      <div style={{ fontSize: '3rem', marginBottom: 'var(--space-4)' }}>🎉</div>
      <h2 className="mb-4">Payment Successful!</h2>
      <p className="text-secondary mb-6">Your order has been placed successfully.</p>
      <button className="btn btn-primary" onClick={() => navigate('/account/orders')}>
        View My Orders
      </button>
    </div>
  );

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h3 className="mb-4">Payment Details</h3>

      <div className="alert alert-info mb-6" style={{ fontSize: '0.82rem' }}>
        🔒 Sandbox mode — use card <strong>4242 4242 4242 4242</strong>, any future expiry, any CVC.
      </div>

      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div className="mb-4">
        <label className="text-sm text-secondary mb-2 block">Shipping Address</label>
        <textarea required value={shippingAddress} onChange={e => setShippingAddress(e.target.value)} className="form-input" rows="2" placeholder="123 Main St, Toronto, ON, M5V 3L9" />
      </div>
      <div className="mb-6">
        <label className="text-sm text-secondary mb-2 block">Billing Address</label>
        <textarea required value={billingAddress} onChange={e => setBillingAddress(e.target.value)} className="form-input" rows="2" placeholder="Same as shipping" />
      </div>

      {/* Stripe Payment Element — modern hosted fields */}
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <PaymentElement
          options={{
            layout: 'tabs',
            paymentMethodOrder: ['card'],
          }}
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary w-full"
        disabled={!stripe || processing}
        style={{ marginTop: 'var(--space-2)' }}
      >
        {processing ? (
          <span className="flex items-center gap-2">
            <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
            Processing…
          </span>
        ) : (
          `Pay $${total.toFixed(2)}`
        )}
      </button>
    </form>
  );
}

// ── Outer page ───────────────────────────────────────────────
export default function Checkout() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const passedState = location.state || {};
  const selectedShipping = passedState.selectedShipping;

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clientSecret, setClientSecret] = useState(null);
  const [orderId, setOrderId] = useState(null);
  const [setupError, setSetupError] = useState('');
  const setupRan = useRef(false);

  // Load cart
  useEffect(() => {
    if (!token) return;
    fetch('/api/cart', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => { setCart(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [token]);

  const subtotal = cart?.items?.reduce(
    (sum, i) => sum + i.quantity * (i.product?.price ?? 0), 0
  ) ?? 0;
  const total = subtotal + (selectedShipping?.cost ?? 0);

  // Once cart loaded and has items, create order + PaymentIntent
  useEffect(() => {
    if (!cart?.items?.length || clientSecret || setupRan.current) return;
    setupRan.current = true;

    const setup = async () => {
      try {
        // 1. Create order
        const order = await apiPost('/api/orders', { total }, token);
        setOrderId(order.id);

        // 2. Create PaymentIntent — C# returns clientSecret
        const { clientSecret: cs } = await apiPost('/api/payments/intent', {
          orderId: order.id,
          amount: total,
        }, token);

        setClientSecret(cs);
      } catch (err) {
        setSetupError('Could not initialize payment: ' + (err.message || 'Unknown error'));
        setupRan.current = false; // allow retry if it failed
      }
    };
    setup();
  }, [cart, token, total, clientSecret]);

  if (loading || (cart?.items?.length && !clientSecret && !setupError)) {
    return (
      <div className="loading-center">
        <div>
          <div className="spinner" style={{ margin: '0 auto var(--space-4)' }} />
          <p className="text-muted text-sm" style={{ textAlign: 'center' }}>Preparing checkout…</p>
        </div>
      </div>
    );
  }

  if (!cart?.items?.length) return (
    <div className="flex-center" style={{ minHeight: 'calc(100vh - 68px)' }}>
      <div className="card" style={{ textAlign: 'center', padding: 'var(--space-12)', maxWidth: 360 }}>
        <p style={{ fontSize: '2.5rem', marginBottom: 'var(--space-4)' }}>🛒</p>
        <h3 className="mb-4">Your cart is empty</h3>
        <button className="btn btn-primary" onClick={() => navigate('/products')}>
          Browse Products
        </button>
      </div>
    </div>
  );

  if (setupError) return (
    <div className="container page">
      <div className="alert alert-error">{setupError}</div>
      <button className="btn btn-ghost mt-4" onClick={() => navigate('/cart')}>← Back to Cart</button>
    </div>
  );

  const stripeOptions = {
    clientSecret,
    appearance: {
      theme: 'night',
      variables: {
        colorPrimary: 'hsl(248, 87%, 62%)',
        colorBackground: 'hsl(224, 18%, 12%)',
        colorText: 'hsl(210, 40%, 96%)',
        colorDanger: 'hsl(0, 78%, 60%)',
        fontFamily: 'Inter, system-ui, sans-serif',
        spacingUnit: '4px',
        borderRadius: '8px',
      },
    },
  };

  return (
    <div className="container page fade-in">
      <h1 className="mb-8">Checkout</h1>

      <div className="checkout-layout">
        <Elements stripe={stripePromise} options={stripeOptions}>
          <CheckoutForm cart={cart} total={total} clientSecret={clientSecret} orderId={orderId} shippingData={selectedShipping} />
        </Elements>

        {/* Order summary */}
        <div className="card checkout-summary">
          <h3 className="mb-6">Order Summary</h3>
          {cart.items.map(item => (
            <div key={item.id} className="flex justify-between mb-4">
              <span className="text-secondary">
                {item.product?.name} <span className="text-muted">×{item.quantity}</span>
              </span>
              <strong>${(item.quantity * (item.product?.price ?? 0)).toFixed(2)}</strong>
            </div>
          ))}
          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: 'var(--space-4) 0' }} />
          <div className="flex justify-between mb-2">
            <span className="text-secondary">Subtotal</span>
            <strong>${subtotal.toFixed(2)}</strong>
          </div>
          <div className="flex justify-between mb-4">
            <span className="text-secondary">Shipping ({selectedShipping?.name || 'Standard'})</span>
            <strong style={{ color: 'var(--color-success)' }}>
              {selectedShipping?.cost ? `$${selectedShipping.cost.toFixed(2)}` : 'Free'}
            </strong>
          </div>
          <div className="flex justify-between" style={{ fontSize: '1.1rem' }}>
            <span>Total</span>
            <strong>${total.toFixed(2)}</strong>
          </div>
          <div className="secure-badge">
            <span>🔒</span>
            <span className="text-muted text-xs">Secured by Stripe — PCI DSS compliant</span>
          </div>
        </div>
      </div>

      <style>{`
        .checkout-layout {
          display: grid;
          grid-template-columns: 1fr 320px;
          gap: var(--space-6);
          align-items: start;
        }
        .secure-badge {
          display: flex; align-items: center; gap: var(--space-2);
          margin-top: var(--space-6);
          padding: var(--space-3);
          background: var(--bg-surface);
          border-radius: var(--radius-sm);
        }
        @media (max-width: 768px) {
          .checkout-layout { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
