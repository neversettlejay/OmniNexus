import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiPost } from '../api/index.js';
import { useState } from 'react';

export default function ProductCard({ product }) {
  const { token, isAuthenticated } = useAuth();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const handleAddToCart = async () => {
    if (!isAuthenticated) { window.location.href = '/login'; return; }
    setAdding(true);
    try {
      await apiPost('/api/cart/items', { productId: product.id, quantity: 1 }, token);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setAdding(false);
    }
  };

  const imgSrc = product.imageUrl || product.image_url ||
    `https://picsum.photos/seed/${product.id}/400/300`;

  return (
    <article className="product-card fade-in">
      <Link to={`/products/${product.id}`} className="product-card-img-wrap">
        <img src={imgSrc} alt={product.name} className="product-card-img" loading="lazy" />
        {product.stock === 0 && <span className="out-of-stock-badge">Out of Stock</span>}
      </Link>
      <div className="product-card-body">
        <Link to={`/products/${product.id}`}>
          <h3 className="product-card-name">{product.name}</h3>
        </Link>
        <p className="product-card-sku text-muted text-xs">SKU: {product.sku}</p>
        <div className="product-card-footer">
          <span className="product-price">${Number(product.price).toFixed(2)}</span>
          <button
            className={`btn btn-sm ${added ? 'btn-secondary' : 'btn-primary'}`}
            onClick={handleAddToCart}
            disabled={adding || product.stock === 0}
          >
            {added ? '✓ Added' : adding ? '…' : 'Add to Cart'}
          </button>
        </div>
      </div>
      <style>{`
        .product-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          overflow: hidden;
          display: flex; flex-direction: column;
          transition: all var(--transition-base);
        }
        .product-card:hover {
          border-color: hsla(248,87%,62%,0.4);
          box-shadow: 0 8px 32px hsla(248,87%,62%,0.12);
          transform: translateY(-2px);
        }
        .product-card-img-wrap {
          position: relative; overflow: hidden; aspect-ratio: 4/3;
        }
        .product-card-img {
          width: 100%; height: 100%; object-fit: cover;
          transition: transform var(--transition-slow);
        }
        .product-card:hover .product-card-img { transform: scale(1.05); }
        .out-of-stock-badge {
          position: absolute; top: 12px; right: 12px;
          background: hsla(0,78%,60%,0.9);
          color: #fff; font-size: 0.7rem; font-weight: 700;
          padding: 2px 8px; border-radius: var(--radius-full);
          text-transform: uppercase; letter-spacing: 0.05em;
        }
        .product-card-body {
          padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-2);
          flex: 1;
        }
        .product-card-name {
          font-size: 1rem; font-weight: 600; color: var(--text-primary);
          transition: color var(--transition-fast);
        }
        .product-card-name:hover { color: var(--color-primary-light); }
        .product-card-footer {
          display: flex; align-items: center; justify-content: space-between;
          margin-top: auto;
        }
        .product-price {
          font-size: 1.1rem; font-weight: 700;
          background: var(--gradient-brand);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          background-clip: text;
        }
      `}</style>
    </article>
  );
}
