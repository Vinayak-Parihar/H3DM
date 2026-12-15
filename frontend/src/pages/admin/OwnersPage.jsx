import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { KeyRound, SlidersHorizontal, Trash2, UserPlus } from 'lucide-react';
import { getErrorMessage } from '../../utils/api';

const ResetPasswordForm = ({ owner, onDone }) => {
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await axios.patch(`/api/admin/owners/${owner._id}/password`, { password });
      toast.success(res.data.message);
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not reset password'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
      <label htmlFor={`pw-${owner._id}`} className="text-xs text-neutral-500">
        New password for <b>{owner.username}</b>
      </label>
      <input
        id={`pw-${owner._id}`}
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        autoFocus
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="input max-w-56"
      />
      <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
      <button type="button" onClick={onDone} className="btn-ghost">Cancel</button>
    </form>
  );
};

const LimitsForm = ({ owner, onSaved, onCancel }) => {
  const [limits, setLimits] = useState({
    maxHotels: owner.maxHotels,
    maxMenuItemsPerHotel: owner.maxMenuItemsPerHotel,
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setLimits((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await axios.patch(`/api/admin/owners/${owner._id}/limits`, {
        maxHotels: Number(limits.maxHotels),
        maxMenuItemsPerHotel: Number(limits.maxMenuItemsPerHotel),
      });
      toast.success(res.data.message);
      onSaved(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update limits'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
      <span className="self-center text-xs text-neutral-500">
        Limits for <b>{owner.username}</b>
      </span>
      <div>
        <label htmlFor={`mh-${owner._id}`} className="label">Max hotels</label>
        <input id={`mh-${owner._id}`} name="maxHotels" type="number" min={0} max={10000} required autoFocus value={limits.maxHotels} onChange={handleChange} className="input w-28" />
      </div>
      <div>
        <label htmlFor={`mi-${owner._id}`} className="label">Max items per hotel</label>
        <input id={`mi-${owner._id}`} name="maxMenuItemsPerHotel" type="number" min={0} max={10000} required value={limits.maxMenuItemsPerHotel} onChange={handleChange} className="input w-28" />
      </div>
      <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
      <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
    </form>
  );
};

const OwnersPage = () => {
  const [owners, setOwners] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState(null); // { id, type: 'password' | 'limits' }
  const closePanel = () => setPanel(null);

  const handleDelete = async (owner) => {
    const hotelNames = owner.hotels.map((h) => h.name).join(', ');
    const message = owner.hotels.length
      ? `Delete owner "${owner.username}" and their ${owner.hotels.length} hotel(s): ${hotelNames}?\n\nAll their menu items, photos and 3D models will be deleted. This cannot be undone.`
      : `Delete owner "${owner.username}"? This cannot be undone.`;
    if (!window.confirm(message)) return;
    try {
      const res = await axios.delete(`/api/admin/owners/${owner._id}`);
      toast.success(res.data.message);
      setOwners((prev) => prev.filter((o) => o._id !== owner._id));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete owner'));
    }
  };

  useEffect(() => {
    axios
      .get('/api/admin/owners')
      .then((res) => setOwners(res.data.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load owners')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Owners</h1>
        <Link to="/admin/users/new" className="btn-primary">
          <UserPlus size={16} /> Add User
        </Link>
      </div>

      <p className="mb-4 text-sm text-neutral-500">
        To manage a hotel, reset its owner's password here, then log in as that owner.
      </p>

      {loading && <p className="text-neutral-500">Loading…</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Hotels</th>
                <th className="px-4 py-3">Limits</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {owners.map((owner) => (
                <React.Fragment key={owner._id}>
                  <tr className="border-t border-neutral-100 align-top">
                    <td className="px-4 py-3 font-semibold">{owner.username}</td>
                    <td className="px-4 py-3">{owner.email}</td>
                    <td className="px-4 py-3">
                      {owner.hotels.length === 0 && <span className="text-neutral-400">—</span>}
                      {owner.hotels.map((hotel) => (
                        <a
                          key={hotel._id}
                          href={`/menu/${hotel.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mr-2 inline-block text-brand underline"
                        >
                          {hotel.name}
                        </a>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-500">
                      <span className={owner.hotelCount > owner.maxHotels ? 'font-semibold text-orange-600' : ''} title={owner.hotelCount > owner.maxHotels ? 'Over the limit: cannot add new hotels' : undefined}>
                        {owner.hotelCount}/{owner.maxHotels} hotels
                      </span>{' '}
                      · {owner.maxMenuItemsPerHotel} items each
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setPanel({ id: owner._id, type: 'limits' })} className="btn-ghost whitespace-nowrap">
                          <SlidersHorizontal size={14} /> Edit limits
                        </button>
                        <button onClick={() => setPanel({ id: owner._id, type: 'password' })} className="btn-ghost whitespace-nowrap">
                          <KeyRound size={14} /> Reset password
                        </button>
                        <button onClick={() => handleDelete(owner)} className="btn-ghost text-red-600" title="Delete owner">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {panel?.id === owner._id && (
                    <tr className="bg-neutral-50">
                      <td colSpan={5} className="px-4 py-3">
                        {panel.type === 'password' ? (
                          <ResetPasswordForm key="password" owner={owner} onDone={closePanel} />
                        ) : (
                          <LimitsForm
                            key="limits"
                            owner={owner}
                            onCancel={closePanel}
                            onSaved={(updated) => {
                              setOwners((prev) => prev.map((o) => (o._id === updated._id ? { ...o, ...updated } : o)));
                              closePanel();
                            }}
                          />
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
              {owners.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-neutral-500">
                    No owners yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default OwnersPage;
