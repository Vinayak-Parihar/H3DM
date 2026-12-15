import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Box, ExternalLink, ImageOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { getErrorMessage } from '../../utils/api';

const EMPTY_FORM = { name: '', category: '', description: '', price: '', type: '', isAvailable: true };

const MenuItemForm = ({ hotelSlug, categories, initial, onSaved, onCancel }) => {
  const [formData, setFormData] = useState(initial ? { ...EMPTY_FORM, ...initial } : EMPTY_FORM);
  const [files, setFiles] = useState({ image: null, modelFile: null });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleFile = (e) => {
    setFiles((prev) => ({ ...prev, [e.target.name]: e.target.files[0] || null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const body = new FormData();
    for (const key of Object.keys(EMPTY_FORM)) body.append(key, formData[key] ?? '');
    if (files.image) body.append('image', files.image);
    if (files.modelFile) body.append('modelFile', files.modelFile);

    try {
      if (initial?._id) await axios.patch(`/api/menu/item/${initial._id}`, body);
      else await axios.post(`/api/menu/owner/${hotelSlug}`, body);
      toast.success(initial?._id ? 'Item updated' : 'Item added');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save item'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card mb-6 grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="name" className="label">Name</label>
        <input id="name" name="name" value={formData.name} onChange={handleChange} required className="input" />
      </div>
      <div>
        <label htmlFor="category" className="label">Category</label>
        <select id="category" name="category" value={formData.category} onChange={handleChange} required className="input">
          <option value="" disabled>Choose a category</option>
          {categories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="price" className="label">Price (₹)</label>
        <input id="price" name="price" type="number" min={0} step="0.01" value={formData.price} onChange={handleChange} required className="input" />
      </div>
      <div>
        <label htmlFor="type" className="label">Type</label>
        <select id="type" name="type" value={formData.type || ''} onChange={handleChange} className="input">
          <option value="">—</option>
          <option value="veg">Veg</option>
          <option value="non-veg">Non-veg</option>
          <option value="non-edible">Non-edible</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="description" className="label">Description</label>
        <textarea id="description" name="description" rows={2} value={formData.description || ''} onChange={handleChange} className="input" />
      </div>
      <div>
        <label htmlFor="image" className="label">Photo {initial?.image && '(leave empty to keep)'}</label>
        <input id="image" name="image" type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleFile} className="input" />
      </div>
      <div>
        <label htmlFor="modelFile" className="label">3D model .glb {initial?.modelFile && '(leave empty to keep)'}</label>
        <input id="modelFile" name="modelFile" type="file" accept=".glb" onChange={handleFile} className="input" />
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input name="isAvailable" type="checkbox" checked={formData.isAvailable} onChange={handleChange} />
        Available (shown on customer menu)
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Uploading…' : 'Save'}</button>
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
};

const MenuItemsPage = () => {
  const { hotelSlug } = useParams();
  const { user } = useOutletContext();
  const [hotel, setHotel] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | 'new' | item

  const loadItems = useCallback(() => {
    return axios
      .get(`/api/menu/owner/${hotelSlug}`)
      .then((res) => setItems(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load menu items')))
      .finally(() => setLoading(false));
  }, [hotelSlug]);

  useEffect(() => {
    axios.get(`/api/hotels/${hotelSlug}`).then((res) => setHotel(res.data.data)).catch(() => {});
    loadItems();
  }, [hotelSlug, loadItems]);

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    try {
      await axios.delete(`/api/menu/item/${item._id}`);
      toast.success('Item deleted');
      loadItems();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete item'));
    }
  };

  const canAdd = items.length < user.maxMenuItemsPerHotel;

  return (
    <div>
      <Link to="/owner/hotels" className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-brand">
        <ArrowLeft size={14} /> My Hotels
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{hotel?.name || 'Menu'} · Menu items</h1>
          <p className="text-sm text-neutral-500">
            {items.length} of {user.maxMenuItemsPerHotel} allowed
          </p>
        </div>
        <div className="flex gap-2">
          <a href={`/menu/${hotelSlug}`} target="_blank" rel="noreferrer" className="btn-ghost">
            <ExternalLink size={16} /> Customer menu
          </a>
          {!editing && (
            <button onClick={() => setEditing('new')} disabled={!canAdd || !hotel?.categories.length} className="btn-primary" title={canAdd ? '' : 'Item limit reached'}>
              <Plus size={16} /> Add Item
            </button>
          )}
        </div>
      </div>

      {hotel && hotel.categories.length === 0 && (
        <div className="mb-6 rounded-xl border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800">
          This hotel has no categories yet. Add them in{' '}
          <Link to="/owner/hotels" className="font-semibold underline">My Hotels → Categories</Link> before adding items.
        </div>
      )}

      {editing && (
        <MenuItemForm
          key={editing === 'new' ? 'new' : editing._id}
          hotelSlug={hotelSlug}
          categories={hotel?.categories || []}
          initial={editing === 'new' ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            loadItems();
          }}
        />
      )}

      {loading && <p className="text-neutral-500">Loading…</p>}
      {!loading && items.length === 0 && <p className="text-neutral-500">No items yet.</p>}

      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <div key={item._id} className={`card flex items-center gap-4 p-4 ${item.isAvailable ? '' : 'opacity-60'}`}>
            {item.image ? (
              <img src={item.image} alt={item.name} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-400">
                <ImageOff size={20} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="font-bold">{item.name}</p>
              <p className="text-xs text-neutral-500">
                {item.category} · ₹{item.price}
                {item.type && ` · ${item.type}`}
                {!item.isAvailable && ' · hidden'}
              </p>
              {item.modelFile ? (
                <Link to={`/ar/${item._id}`} target="_blank" className="mt-1 inline-flex items-center gap-1 text-xs text-brand">
                  <Box size={12} /> 3D model
                </Link>
              ) : (
                <p className="mt-1 text-xs text-orange-600">No 3D model</p>
              )}
            </div>

            <button onClick={() => setEditing(item)} className="btn-ghost" title="Edit">
              <Pencil size={16} />
            </button>
            <button onClick={() => handleDelete(item)} className="btn-ghost text-red-600" title="Delete">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MenuItemsPage;
