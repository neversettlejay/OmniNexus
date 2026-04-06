import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiGet, apiPost, apiPut, apiDelete } from '../../api/index.js';

const EMPTY = { name: '', price: '', stock: 0, sku: '', description: '', imageUrl: '', drupalNodeId: '' };

export default function ProductsAdmin() {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const load = () => apiGet('/api/products', token)
    .then(d => setProducts(Array.isArray(d) ? d : d.data ?? []))
    .finally(() => setLoading(false));

  useEffect(() => { load(); }, [token]);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const payload = { ...form, price: parseFloat(form.price), stock: parseInt(form.stock) };
      if (editId) await apiPut(`/api/products/${editId}`, payload, token);
      else        await apiPost('/api/products', payload, token);
      setForm(EMPTY); setEditId(null); setShowForm(false);
      load();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const handleEdit = (p) => {
    setForm({ name: p.name, price: p.price, stock: p.stock, sku: p.sku,
      description: p.description ?? '', imageUrl: p.imageUrl ?? '', drupalNodeId: p.drupalNodeId ?? '' });
    setEditId(p.id); setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    await apiDelete(`/api/products/${id}`, token);
    load();
  };

  return (
    <div className="container page fade-in">
      <div className="flex justify-between items-center mb-8">
        <h1>Products <span className="text-gradient">Admin</span></h1>
        <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditId(null); setForm(EMPTY); }}>
          {showForm ? '✕ Cancel' : '+ Add Product'}
        </button>
      </div>

      {showForm && (
        <div className="card mb-8">
          <h3 className="mb-6">{editId ? 'Edit Product' : 'New Product'}</h3>
          {error && <div className="alert alert-error mb-4">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              {[['name','Name','text',true],['sku','SKU','text',true],['price','Price','number',true],['stock','Stock','number',false],['imageUrl','Image URL','url',false],['drupalNodeId','Drupal Node ID','text',false]].map(([n,l,t,req]) => (
                <div key={n} className="form-group">
                  <label className="form-label">{l}</label>
                  <input className="form-input" name={n} type={t} value={form[n]} onChange={handleChange} required={req} step={n==='price'?'0.01':undefined} />
                </div>
              ))}
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" name="description" value={form.description} onChange={handleChange} rows={3} style={{ resize: 'vertical' }} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Product'}</button>
          </form>
        </div>
      )}

      {loading ? <div className="loading-center"><div className="spinner" /></div> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Name</th><th>SKU</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td>{p.sku}</td>
                  <td>${Number(p.price).toFixed(2)}</td>
                  <td><span className={`badge badge-${p.stock > 0 ? 'success' : 'danger'}`}>{p.stock}</span></td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(p)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Delete</button>
                    </div>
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
