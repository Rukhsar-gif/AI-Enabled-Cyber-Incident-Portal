import { useEffect, useState, useCallback } from 'react';
import { categoriesAPI } from '../api/client';
import { Tags, Plus, Pencil, Ban, RotateCcw, X, Check } from 'lucide-react';

// Admin page: manage the incident categories users can pick when reporting.
export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const showError = (err, fallback) => {
    const data = err?.response?.data;
    if (data?.fieldErrors) {
      setError(Object.values(data.fieldErrors).join('. '));
    } else {
      setError(data?.message || fallback);
    }
  };

  const loadCategories = useCallback(async () => {
    try {
      const res = await categoriesAPI.getAll(true);
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      showError(err, 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCategories();
  }, [loadCategories]);

  const flash = (message) => {
    setNotice(message);
    setTimeout(() => setNotice(''), 3000);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');

    if (!newName.trim()) {
      setError('Category name is required.');
      return;
    }

    setSaving(true);
    try {
      await categoriesAPI.create({
        name: newName.trim(),
        description: newDescription.trim(),
      });
      setNewName('');
      setNewDescription('');
      flash('Category added.');
      await loadCategories();
    } catch (err) {
      showError(err, 'Could not add the category.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (category) => {
    setError('');
    setEditingId(category.id);
    setEditName(category.name);
    setEditDescription(category.description || '');
  };

  const saveEdit = async (category) => {
    setError('');

    if (!editName.trim()) {
      setError('Category name is required.');
      return;
    }

    setSaving(true);
    try {
      await categoriesAPI.update(category.id, {
        name: editName.trim(),
        description: editDescription.trim(),
        active: category.active,
      });
      setEditingId(null);
      flash('Category updated.');
      await loadCategories();
    } catch (err) {
      showError(err, 'Could not update the category.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (category) => {
    setError('');
    setSaving(true);
    try {
      if (category.active) {
        await categoriesAPI.deactivate(category.id);
        flash(`${category.name} disabled. Existing incidents keep this category.`);
      } else {
        await categoriesAPI.update(category.id, {
          name: category.name,
          description: category.description || '',
          active: true,
        });
        flash(`${category.name} enabled.`);
      }
      await loadCategories();
    } catch (err) {
      showError(err, 'Could not change the category.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-spinner">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>
          <Tags size={24} style={{ verticalAlign: 'middle', marginRight: 8 }} />
          Incident Categories
        </h1>
        <p>
          Manage the categories people can choose when reporting an incident.
          Disabled categories stay on existing incidents but are hidden from
          the report form.
        </p>
      </div>

      {error && <div className="auth-error" role="alert">{error}</div>}
      {notice && (
        <div
          role="status"
          style={{
            padding: '10px 14px',
            marginBottom: 16,
            borderRadius: 8,
            background: 'rgba(16,185,129,.12)',
            border: '1px solid rgba(16,185,129,.35)',
            color: '#34d399',
            fontSize: 13,
          }}
        >
          {notice}
        </div>
      )}

      <form
        className="card"
        onSubmit={handleCreate}
        style={{ marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}
      >
        <div className="form-group" style={{ flex: '1 1 200px', margin: 0 }}>
          <label className="form-label" htmlFor="cat-name">Name</label>
          <input
            id="cat-name"
            className="form-input"
            placeholder="e.g. SUPPLY_CHAIN_ATTACK"
            value={newName}
            maxLength={100}
            onChange={(e) => setNewName(e.target.value)}
          />
        </div>

        <div className="form-group" style={{ flex: '2 1 280px', margin: 0 }}>
          <label className="form-label" htmlFor="cat-desc">Description</label>
          <input
            id="cat-desc"
            className="form-input"
            placeholder="What kind of incidents belong here?"
            value={newDescription}
            maxLength={500}
            onChange={(e) => setNewDescription(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Plus size={16} /> Add Category
        </button>
      </form>

      <div className="table-container" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Description</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {categories.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: 24 }}>
                  No categories yet.
                </td>
              </tr>
            ) : (
              categories.map((category) => {
                const editing = editingId === category.id;

                return (
                  <tr key={category.id} style={{ opacity: category.active ? 1 : 0.6 }}>
                    <td>
                      {editing ? (
                        <input
                          className="form-input"
                          aria-label="Category name"
                          value={editName}
                          maxLength={100}
                          onChange={(e) => setEditName(e.target.value)}
                        />
                      ) : (
                        <strong>{category.name.replace(/_/g, ' ')}</strong>
                      )}
                    </td>

                    <td>
                      {editing ? (
                        <input
                          className="form-input"
                          aria-label="Category description"
                          value={editDescription}
                          maxLength={500}
                          onChange={(e) => setEditDescription(e.target.value)}
                        />
                      ) : (
                        category.description || '—'
                      )}
                    </td>

                    <td>{category.active ? 'Active' : 'Disabled'}</td>

                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {editing ? (
                        <>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => saveEdit(category)}
                            disabled={saving}
                            title="Save"
                          >
                            <Check size={14} />
                          </button>{' '}
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEditingId(null)}
                            title="Cancel"
                          >
                            <X size={14} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => startEdit(category)}
                            title="Edit"
                          >
                            <Pencil size={14} />
                          </button>{' '}
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => toggleActive(category)}
                            disabled={saving}
                            title={category.active ? 'Disable' : 'Enable'}
                          >
                            {category.active ? <Ban size={14} /> : <RotateCcw size={14} />}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
