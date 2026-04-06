import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cmsApi } from '../api/index.js';
import ProductCard from '../components/ProductCard.jsx';

export default function Home() {
  const [banners,  setBanners]  = useState([]);
  const [products, setProducts] = useState([]);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        // Fetch Drupal banners
        const drupal = await cmsApi('/node/banner?filter[status]=1&page[limit]=5');
        setBanners(drupal.data ?? []);
      } catch { /* Drupal might not be set up yet */ }

      try {
        // Fetch featured products from C#
        const res = await fetch('/api/products');
        const data = await res.json();
        setProducts((Array.isArray(data) ? data : data.data ?? []).slice(0, 8));
      } catch { /* C# might not be running yet */ }

      setLoading(false);
    };
    load();
  }, []);

  // Auto-advance banner
  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => setBannerIdx(i => (i + 1) % banners.length), 5000);
    return () => clearInterval(t);
  }, [banners.length]);

  const curBanner = banners[bannerIdx]?.attributes;

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero fade-in">
        <div className="hero-bg" />
        <div className="container hero-content">
          <div className="hero-text">
            {curBanner ? (
              <>
                <h1>{curBanner.title}</h1>
                <p className="hero-sub">{curBanner.field_subtitle || 'Welcome to OmniNexus'}</p>
              </>
            ) : (
              <>
                <h1>Shop the <span className="text-gradient">Future</span></h1>
                <p className="hero-sub">
                  Discover premium products curated for the modern world.
                  Fast shipping, seamless checkout, world-class service.
                </p>
              </>
            )}
            <div className="hero-cta">
              <Link to="/products" className="btn btn-primary btn-lg">Browse Products</Link>
              <Link to="/register" className="btn btn-ghost btn-lg">Create Account</Link>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-orb hero-orb-1" />
            <div className="hero-orb hero-orb-2" />
            <div className="hero-glow" />
          </div>
        </div>
        {/* Banner dots */}
        {banners.length > 1 && (
          <div className="banner-dots">
            {banners.map((_, i) => (
              <button
                key={i}
                className={`dot ${i === bannerIdx ? 'dot-active' : ''}`}
                onClick={() => setBannerIdx(i)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Stats bar */}
      <section className="stats-bar">
        <div className="container stats-inner">
          {[
            { label: 'Products', value: '1,000+' },
            { label: 'Happy Customers', value: '50K+' },
            { label: 'Countries', value: '120+' },
            { label: 'Avg Rating', value: '4.9★' },
          ].map(s => (
            <div key={s.label} className="stat-item">
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="container section">
        <div className="section-header mb-8">
          <h2>Featured <span className="text-gradient">Products</span></h2>
          <Link to="/products" className="btn btn-ghost btn-sm">View All →</Link>
        </div>
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <p className="text-muted">No products yet. Add some via the admin panel.</p>
            <Link to="/admin/products" className="btn btn-primary mt-4">Go to Admin</Link>
          </div>
        ) : (
          <div className="grid-products">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      <style>{`
        .home-page { overflow-x: hidden; }
        .hero {
          position: relative; min-height: 600px; overflow: hidden;
          display: flex; align-items: center;
          background: var(--gradient-hero);
        }
        .hero-bg {
          position: absolute; inset: 0;
          background: radial-gradient(ellipse 80% 60% at 70% 50%,
            hsla(248,80%,30%,0.3) 0%, transparent 70%);
        }
        .hero-content {
          position: relative; z-index: 1;
          display: flex; align-items: center; gap: var(--space-16);
          padding: var(--space-20) var(--space-6);
        }
        .hero-text { flex: 1; max-width: 560px; }
        .hero-text h1 { margin-bottom: var(--space-4); }
        .hero-sub {
          font-size: 1.1rem; color: var(--text-secondary);
          line-height: 1.7; margin-bottom: var(--space-8); max-width: 480px;
        }
        .hero-cta { display: flex; gap: var(--space-4); flex-wrap: wrap; }
        .hero-visual {
          flex: 1; position: relative; height: 400px; display: flex;
          align-items: center; justify-content: center;
        }
        .hero-orb {
          position: absolute; border-radius: 50%;
          animation: float 6s ease-in-out infinite;
        }
        .hero-orb-1 {
          width: 280px; height: 280px;
          background: radial-gradient(circle, hsla(248,80%,60%,0.3) 0%, transparent 70%);
        }
        .hero-orb-2 {
          width: 180px; height: 180px; top: 20%; left: 50%;
          background: radial-gradient(circle, hsla(168,80%,46%,0.25) 0%, transparent 70%);
          animation-delay: -3s;
        }
        .hero-glow {
          width: 200px; height: 200px; border-radius: 50%;
          background: var(--gradient-brand); opacity: 0.12;
          filter: blur(40px);
        }
        @keyframes float {
          0%, 100% { transform: translateY(0) scale(1); }
          50%       { transform: translateY(-20px) scale(1.05); }
        }
        .banner-dots {
          position: absolute; bottom: 24px; left: 50%;
          transform: translateX(-50%);
          display: flex; gap: 8px;
        }
        .dot {
          width: 8px; height: 8px; border-radius: 50%;
          background: var(--text-muted); border: none; cursor: pointer;
          transition: all var(--transition-fast);
        }
        .dot-active { background: var(--color-primary); transform: scale(1.4); }
        .stats-bar {
          border-top: 1px solid var(--border);
          border-bottom: 1px solid var(--border);
          background: var(--bg-surface);
        }
        .stats-inner {
          display: flex; justify-content: space-around;
          padding: var(--space-6) var(--space-6);
        }
        .stat-item { text-align: center; }
        .stat-item strong { display: block; font-size: 1.6rem; font-family: var(--font-display); background: var(--gradient-brand); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
        .stat-item span { font-size: 0.8rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
        .section { padding: var(--space-16) var(--space-6); }
        .section-header { display: flex; align-items: center; justify-content: space-between; }
        .empty-state { text-align: center; padding: var(--space-16); }
      `}</style>
    </div>
  );
}
