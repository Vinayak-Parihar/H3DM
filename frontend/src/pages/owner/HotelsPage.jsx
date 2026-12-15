import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useOutletContext } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ExternalLink, Pencil, Plus, QrCode, Tags, Trash2, UtensilsCrossed } from 'lucide-react';
import CategoriesEditor from './CategoriesEditor';
import MenuQrCode from './MenuQrCode';
import { getErrorMessage } from '../../utils/api';

const EMPTY_FORM = { name: '', address: '', contactInfo: '', description: '' };

const HotelForm = ({ initial, onSaved, onCancel }) => {
  const [formData, setFormData] = useState(initial || EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (initial?._id) await axios.patch(`/api/hotels/${initial.slug}`, formData);
      else await axios.post('/api/hotels', formData);
      toast.success(initial?._id ? 'Hotel updated' : 'Hotel added');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save hotel'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card mb-6 grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="name" className="label">Name</label>
        <input id="name" name="name" value={formData.name} onChange={handleChange} required minLength={3} className="input" />
      </div>
      <div>
        <label htmlFor="contactInfo" className="label">Contact</label>
        <input id="contactInfo" name="contactInfo" value={formData.contactInfo || ''} onChange={handleChange} className="input" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="address" className="label">Address</label>
        <input id="address" name="address" value={formData.address || ''} onChange={handleChange} className="input" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="description" className="label">Description</label>
        <textarea id="description" name="description" rows={2} value={formData.description || ''} onChange={handleChange} className="input" />
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
};

const HotelsPage = () => {
  const { user } = useOutletContext();
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | 'new' | hotel
  const [categoriesFor, setCategoriesFor] = useState(null); // hotel _id
  const [qrFor, setQrFor] = useState(null); // hotel _id

  const loadHotels = useCallback(() => {
    return axios
      .get('/api/hotels/mine')
      .then((res) => setHotels(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load hotels')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  const handleDelete = async (hotel) => {
    if (!window.confirm(`Delete "${hotel.name}" and all its menu items? This cannot be undone.`)) return;
    try {
      await axios.delete(`/api/hotels/${hotel.slug}`);
      toast.success('Hotel deleted');
      loadHotels();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete hotel'));
    }
  };

  const canAdd = hotels.length < user.maxHotels;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My Hotels</h1>
          <p className="text-sm text-neutral-500">
            {hotels.length} of {user.maxHotels} allowed
          </p>
        </div>
        {!editing && (
          <button onClick={() => setEditing('new')} disabled={!canAdd} className="btn-primary" title={canAdd ? '' : 'Hotel limit reached'}>
            <Plus size={16} /> Add Hotel
          </button>
        )}
      </div>

      {editing && (
        <HotelForm
          key={editing === 'new' ? 'new' : editing._id}
          initial={editing === 'new' ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            loadHotels();
          }}
        />
      )}

      {loading && <p className="text-neutral-500">Loading…</p>}
      {!loading && hotels.length === 0 && <p className="text-neutral-500">No hotels yet. Add your first one.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {hotels.map((hotel) => (
          <div key={hotel._id} className="card">
            <h2 className="text-lg font-bold">{hotel.name}</h2>
            <p className="font-mono text-xs text-brand">/menu/{hotel.slug}</p>
            {hotel.address && <p className="text-sm text-neutral-500">{hotel.address}</p>}
            {hotel.contactInfo && <p className="text-sm text-neutral-500">{hotel.contactInfo}</p>}
            <p className="mt-2 text-xs text-neutral-500">
              {hotel.categories?.length ? `Categories: ${hotel.categories.join(' · ')}` : 'No categories yet'}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/owner/hotels/${hotel.slug}/menu`} className="btn-primary">
                <UtensilsCrossed size={16} /> Menu items
              </Link>
              <a href={`/menu/${hotel.slug}`} target="_blank" rel="noreferrer" className="btn-ghost">
                <ExternalLink size={16} /> Customer menu
              </a>
              <button onClick={() => setCategoriesFor(hotel._id)} className="btn-ghost">
                <Tags size={16} /> Categories
              </button>
              <button onClick={() => setQrFor(qrFor === hotel._id ? null : hotel._id)} className="btn-ghost">
                <QrCode size={16} /> QR code
              </button>
              <button onClick={() => setEditing(hotel)} className="btn-ghost" title="Edit">
                <Pencil size={16} />
              </button>
              <button onClick={() => handleDelete(hotel)} className="btn-ghost text-red-600" title="Delete">
                <Trash2 size={16} />
              </button>
            </div>

            {qrFor === hotel._id && <MenuQrCode hotel={hotel} onClose={() => setQrFor(null)} />}

            {categoriesFor === hotel._id && (
              <CategoriesEditor
                hotel={hotel}
                onCancel={() => setCategoriesFor(null)}
                onSaved={(updated) => {
                  setHotels((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
                  setCategoriesFor(null);
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default HotelsPage;
