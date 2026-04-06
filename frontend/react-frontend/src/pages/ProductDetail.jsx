import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { cmsApi, apiPost } from '../api/index.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const { token, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const load = async () => {
      try {
        // Fetch from C#
        const res = await fetch(`/api/products/${id}`);
        if (!res.ok) { navigate('/products'); return; }
        const p = await res.json();
        setProduct(p);
        // Merge Drupal content if drupalNodeId exists
        if (p.drupalNodeId) {
          try {
            const drupal = await cmsApi(
              `/node/product_content?filter[field_drupal_node_id]=${p.drupalNodeId}`
            );
            setContent(drupal.data?.[0]?.attributes ?? null);
          } catch { /* Drupal optional */ }
        }
      } finally { setLoading(false); }
    };
    load();
  }, [id, navigate]);

  const addToCart = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    setAdding(true);
    try {
      await apiPost('/api/cart/items', { productId: product.id, quantity: qty }, token);
      navigate('/cart');
    } finally { setAdding(false); }
  };

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;
  if (!product) return null;

  const description = content?.body?.value ?? product.description ?? 'No description available.';
  const imgSrc = product.imageUrl || `https://picsum.photos/seed/${product.id}/800/500`;

  return (
    <div className="container page fade-in">
      <div className="product-detail">
        <div className="product-detail-img-wrap">
          <img src={imgSrc} alt={product.name} className="product-detail-img" />
        </div>
        <div className="product-detail-info card">
          <span className="badge badge-muted mb-4">SKU: {product.sku}</span>
          <h1 className="mb-4">{product.name}</h1>
          <div className="detail-price mb-6">${Number(product.price).toFixed(2)}</div>
          <div
            className="product-description mb-6 text-secondary"
            dangerouslySetInnerHTML={{ __html: description }}
          />
          <div className="stock-info mb-6">
            {product.stock > 0 ? (
              <span className="badge badge-success">In Stock ({product.stock} left)</span>
            ) : (
              <span className="badge badge-danger">Out of Stock</span>
            )}
          </div>
          {product.stock > 0 && (
            <div className="qty-add flex gap-4 items-center">
              <div className="qty-control">
                <button className="btn btn-ghost btn-sm" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
                <span className="qty-num">{qty}</span>
                <button className="btn btn-ghost btn-sm" onClick={() => setQty(q => Math.min(product.stock, q + 1))}>+</button>
              </div>
              <button
                className="btn btn-primary"
                onClick={addToCart}
                disabled={adding}
                style={{ flex: 1 }}
              >
                {adding ? 'Adding…' : 'Add to Cart'}
              </button>
            </div>
          )}
        </div>
      </div>
      <style>{`
        .product-detail { display: grid; grid-template-columns: 1fr 420px; gap: var(--space-8); align-items: start; }
        .product-detail-img-wrap { border-radius: var(--radius-lg); overflow: hidden; }
        .product-detail-img { width: 100%; aspect-ratio: 16/10; object-fit: cover; }
        .product-detail-info { padding: var(--space-8); }
        .detail-price { font-size: 2rem; font-weight: 800; background: var(--gradient-brand); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
        .product-description { line-height: 1.8; }
        .qty-control { display: flex; align-items: center; gap: var(--space-2); }
        .qty-num { font-weight: 700; min-width: 32px; text-align: center; font-size: 1.1rem; }
        @media (max-width: 900px) { .product-detail { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
