import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const params = search ? `?search=${encodeURIComponent(search)}` : '';
        const res = await fetch(`/api/products${params}`);
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : data.data ?? []);
      } finally { setLoading(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="container page fade-in">
      <div className="products-header mb-8">
        <h1>All <span className="text-gradient">Products</span></h1>
        <input
          className="form-input search-input"
          type="text"
          placeholder="Search products…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : products.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 'var(--space-16)' }}>
          <h3 className="mb-4 text-muted">{search ? `No results for "${search}"` : 'No products available'}</h3>
          {search && <button className="btn btn-ghost" onClick={() => setSearch('')}>Clear search</button>}
        </div>
      ) : (
        <div className="grid-products">
          {products.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
      <style>{`
        .products-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-6); flex-wrap: wrap; }
        .search-input { max-width: 320px; }
      `}</style>
    </div>
  );
}
