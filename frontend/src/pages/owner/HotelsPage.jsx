import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useOutletContext } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BarChart3, ClipboardList, ExternalLink, Pencil, Plus, QrCode, Tags, Trash2, UtensilsCrossed } from 'lucide-react';
import CategoriesEditor from './CategoriesEditor';
import MenuQrCode from './MenuQrCode';
import { getErrorMessage } from '../../utils/api';

const EMPTY_FORM = {
  name: '',
  address: '',
  contactInfo: '',
  description: '',
  themeColor: '',
  showVegFilter: true,
  showNonVegFilter: true,
  ordersEnabled: false,
  tableCount: 0,
};
const DEFAULT_THEME = '#3b533b'; // --color-brand in index.css

const HotelForm = ({ initial, onSaved, onCancel }) => {
  const [formData, setFormData] = useState({ ...EMPTY_FORM, ...initial });
  const [logo, setLogo] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const body = new FormData();
    for (const key of Object.keys(EMPTY_FORM)) body.append(key, formData[key] ?? '');
    if (logo) body.append('logo', logo);
    else if (removeLogo) body.append('removeLogo', 'true');

    try {
      if (initial?._id) await axios.patch(`/api/hotels/${initial.slug}`, body);
      else await axios.post('/api/hotels', body);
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
      <div>
        <label htmlFor="logo" className="label">Logo {initial?.logo && '(leave empty to keep)'}</label>
        <input id="logo" name="logo" type="file" accept=".png,.jpg,.jpeg,.webp" onChange={(e) => setLogo(e.target.files[0] || null)} className="input" />
        {initial?.logo && !logo && (
          <label className="mt-2 flex items-center gap-2 text-sm">
            <img src={initial.logo} alt="" className="h-8 w-8 rounded-lg object-cover" />
            <input type="checkbox" checked={removeLogo} onChange={(e) => setRemoveLogo(e.target.checked)} /> Remove logo
          </label>
        )}
      </div>
      <div>
        <label htmlFor="themeColor" className="label">Menu colour</label>
        <div className="flex items-center gap-2">
          <input
            id="themeColor"
            type="color"
            value={formData.themeColor || DEFAULT_THEME}
            onChange={(e) => setFormData((prev) => ({ ...prev, themeColor: e.target.value }))}
            className="h-10 w-14 cursor-pointer rounded-lg border border-neutral-300"
          />
          <span className="font-mono text-xs text-neutral-500">{formData.themeColor || 'Default'}</span>
          {formData.themeColor && (
            <button type="button" onClick={() => setFormData((prev) => ({ ...prev, themeColor: '' }))} className="text-xs text-neutral-500 underline">
              Reset
            </button>
          )}
        </div>
      </div>
      <fieldset className="rounded-xl border border-neutral-200 p-3 sm:col-span-2">
        <legend className="px-1 text-sm font-semibold">Menu settings</legend>
        <p className="mb-2 text-xs text-neutral-500">Filter buttons customers see next to the search box. A pure-veg hotel can turn off the non-veg filter.</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="showVegFilter" checked={formData.showVegFilter} onChange={handleChange} />
            Show veg filter
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="showNonVegFilter" checked={formData.showNonVegFilter} onChange={handleChange} />
            Show non-veg filter
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-neutral-100 pt-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="ordersEnabled" checked={formData.ordersEnabled} onChange={handleChange} />
            Accept orders from table QR codes
          </label>
          <label className="flex items-center gap-2">
            Number of tables
            <input
              type="number"
              name="tableCount"
              min={0}
              max={500}
              step={1}
              value={formData.tableCount}
              onChange={handleChange}
              disabled={!formData.ordersEnabled}
              className="input w-24 py-1"
            />
          </label>
        </div>
        {formData.ordersEnabled && (
          <p className="mt-2 text-xs text-neutral-500">Print one QR per table from the QR code button. Orders show on the Orders page.</p>
        )}
      </fieldset>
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
            <div className="flex items-center gap-3">
              {hotel.logo && <img src={hotel.logo} alt="" className="h-10 w-10 rounded-xl object-cover" />}
              <h2 className="text-lg font-bold">{hotel.name}</h2>
              {hotel.themeColor && <span className="h-4 w-4 rounded-full" style={{ background: hotel.themeColor }} title={`Menu colour ${hotel.themeColor}`} />}
            </div>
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
              {hotel.ordersEnabled && (
                <Link to={`/owner/hotels/${hotel.slug}/orders`} className="btn-ghost">
                  <ClipboardList size={16} /> Orders
                </Link>
              )}
              <Link to={`/owner/hotels/${hotel.slug}/stats`} className="btn-ghost">
                <BarChart3 size={16} /> Stats
              </Link>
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
