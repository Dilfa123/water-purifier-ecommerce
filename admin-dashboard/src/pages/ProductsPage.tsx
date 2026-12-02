import React, { useMemo, useState } from 'react';
import {
  deleteProduct,
  seedCatalog,
  uploadToCloudinary,
  upsertProduct,
} from '../services/adminService';
import { Category, Product } from '../types';

const EMPTY_PRODUCT: Product = {
  id: '',
  name: '',
  description: '',
  category: 'water-purifiers',
  categoryName: 'Water Purifiers',
  imageKey: 'ro-wall-white',
  imageUrl: '/products/ro-wall-white.png',
  customerPrice: 12999,
  dealerPrice: 8999,
  minDealerQty: 2,
  stock: 25,
  sku: '',
  isAvailable: true,
  createdAt: new Date().toISOString(),
};

export function ProductsPage({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
    );
  }, [products, search]);

  const handleSeed = async () => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      await seedCatalog();
      setMsg('Seeded 5 categories and 56 Califnco products into Firestore.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Seed failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const cat = categories.find((c) => c.id === editing.category);
      const id =
        editing.id.trim() ||
        `cal-${Date.now().toString(36)}`;
      await upsertProduct({
        ...editing,
        id,
        sku: editing.sku.trim() || id.toUpperCase(),
        categoryName: cat?.name ?? editing.categoryName,
        isAvailable: editing.stock > 0 && editing.isAvailable,
      });
      setMsg(`Saved product "${editing.name}".`);
      setEditing(null);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadImage = async (file: File | undefined) => {
    if (!file || !editing) return;
    setBusy(true);
    setErr(null);
    try {
      const url = await uploadToCloudinary(file);
      setEditing({ ...editing, imageUrl: url });
      setMsg('Image uploaded to Cloudinary.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {msg ? <div className="alert alert-success">{msg}</div> : null}
      {err ? <div className="alert alert-error">{err}</div> : null}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Products ({products.length})</h2>
          <div className="row-actions">
            <input
              className="input"
              placeholder="Search name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => void handleSeed()}
            >
              Seed 56 Products
            </button>
            <button
              className="btn btn-primary"
              onClick={() => setEditing({ ...EMPTY_PRODUCT })}
            >
              + Add Product
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Image</th>
                <th>Name & SKU</th>
                <th>Category</th>
                <th>Customer ₹</th>
                <th>Dealer ₹</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <img
                      className="thumb"
                      src={p.imageUrl || `/products/${p.imageKey}.png`}
                      alt={p.name}
                    />
                  </td>
                  <td>
                    <strong>{p.name}</strong>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{p.sku}</div>
                  </td>
                  <td>{p.categoryName}</td>
                  <td>₹{p.customerPrice.toLocaleString('en-IN')}</td>
                  <td>₹{p.dealerPrice.toLocaleString('en-IN')}</td>
                  <td>
                    <span className={`badge ${p.stock > 5 ? 'badge-success' : 'badge-danger'}`}>
                      {p.stock} units
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditing({ ...p })}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => void deleteProduct(p.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={(e) => void handleSave(e)}>
            <h3 style={{ margin: 0 }}>
              {editing.id ? 'Edit Product' : 'Add Product'}
            </h3>
            <div className="form-grid">
              <div className="field">
                <label>Product Name</label>
                <input
                  className="input"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label>SKU</label>
                <input
                  className="input"
                  required
                  value={editing.sku}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Category</label>
                <select
                  className="select"
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value })
                  }
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Customer Price (₹)</label>
                <input
                  className="input"
                  type="number"
                  required
                  value={editing.customerPrice}
                  onChange={(e) =>
                    setEditing({ ...editing, customerPrice: Number(e.target.value) })
                  }
                />
              </div>
              <div className="field">
                <label>Dealer Wholesale Price (₹)</label>
                <input
                  className="input"
                  type="number"
                  required
                  value={editing.dealerPrice}
                  onChange={(e) =>
                    setEditing({ ...editing, dealerPrice: Number(e.target.value) })
                  }
                />
              </div>
              <div className="field">
                <label>Stock Quantity</label>
                <input
                  className="input"
                  type="number"
                  required
                  value={editing.stock}
                  onChange={(e) =>
                    setEditing({ ...editing, stock: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="field">
              <label>Description</label>
              <textarea
                className="textarea"
                rows={3}
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
              />
            </div>

            <div className="field">
              <label>Image URL (Cloudinary or /products/...)</label>
              <input
                className="input"
                value={editing.imageUrl}
                onChange={(e) =>
                  setEditing({ ...editing, imageUrl: e.target.value })
                }
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleUploadImage(e.target.files?.[0])}
              />
            </div>

            <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Save Product
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
