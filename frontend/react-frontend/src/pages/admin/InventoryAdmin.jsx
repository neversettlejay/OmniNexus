import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiGet, apiPatch } from '../../api/index.js';

export default function InventoryAdmin() {
  const { token } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState({});

  const load = () => apiGet('/api/inventory', token)
    .then(d => setInventory(Array.isArray(d) ? d : d.data ?? []))
    .finally(() => setLoading(false));

  useEffect(() => { load(); }, [token]);

  const handleStockChange = (id, val) => setEditing(e => ({ ...e, [id]: val }));

  const saveStock = async (id) => {
    const stock = parseInt(editing[id]);
    if (isNaN(stock) || stock < 0) return;
    await apiPatch(`/api/inventory/${id}`, { stock }, token);
    setEditing(e => { const n = {...e}; delete n[id]; return n; });
    load();
  };

  return (
    <div className="container page fade-in">
      <h1 className="mb-8">Inventory <span className="text-gradient">Admin</span></h1>
      {loading ? <div className="loading-center"><div className="spinner" /></div> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Product</th><th>SKU</th><th>Price</th><th>Current Stock</th><th>Update Stock</th></tr></thead>
            <tbody>
              {inventory.map(p => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td className="text-muted">{p.sku}</td>
                  <td>${Number(p.price).toFixed(2)}</td>
                  <td>
                    <span className={`badge badge-${p.stock > 10 ? 'success' : p.stock > 0 ? 'warning' : 'danger'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2 items-center">
                      <input
                        className="form-input"
                        type="number" min="0"
                        style={{ width: 90, padding: '4px 8px', fontSize: '0.85rem' }}
                        value={editing[p.id] ?? p.stock}
                        onChange={e => handleStockChange(p.id, e.target.value)}
                      />
                      <button className="btn btn-primary btn-sm" onClick={() => saveStock(p.id)}>Save</button>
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
