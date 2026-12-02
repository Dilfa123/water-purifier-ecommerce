import React, { useState } from 'react';
import { deleteCategory, upsertCategory } from '../services/adminService';
import { Category, Product } from '../types';

export function CategoriesPage({
  categories,
  products,
}: {
  categories: Category[];
  products: Product[];
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('💧');
  const [busy, setBusy] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const id = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await upsertCategory({
        id,
        name: name.trim(),
        description: description.trim(),
        icon: icon.trim() || '💧',
        sortOrder: categories.length + 1,
      });
      setName('');
      setDescription('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: 12 }}>
          Add Category
        </h2>
        <form className="form-grid" onSubmit={(e) => void handleAdd(e)}>
          <div className="field">
            <label>Category Name</label>
            <input
              className="input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Commercial RO Plants"
            />
          </div>
          <div className="field">
            <label>Description</label>
            <input
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary"
            />
          </div>
          <div className="field">
            <label>Icon Emoji</label>
            <input
              className="input"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
            />
          </div>
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              Save Category
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Categories ({categories.length})</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Icon</th>
                <th>Name</th>
                <th>Description</th>
                <th>Products</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td style={{ fontSize: 20 }}>{cat.icon}</td>
                  <td><strong>{cat.name}</strong></td>
                  <td>{cat.description}</td>
                  <td>{products.filter((p) => p.category === cat.id).length}</td>
                  <td>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => void deleteCategory(cat.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
