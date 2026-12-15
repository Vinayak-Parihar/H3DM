import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { getErrorMessage } from '../../utils/api';

const OwnersPage = () => {
  const [owners, setOwners] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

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

      {loading && <p className="text-neutral-500">Loading…</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Hotels</th>
                <th className="px-4 py-3">Items / hotel</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody>
              {owners.map((owner) => (
                <tr key={owner._id} className="border-t border-neutral-100">
                  <td className="px-4 py-3 font-semibold">{owner.username}</td>
                  <td className="px-4 py-3">{owner.email}</td>
                  <td className="px-4 py-3">{owner.phoneNumber || '—'}</td>
                  <td className="px-4 py-3">
                    {owner.hotelCount} / {owner.maxHotels}
                  </td>
                  <td className="px-4 py-3">{owner.maxMenuItemsPerHotel}</td>
                  <td className="px-4 py-3">{new Date(owner.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {owners.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-neutral-500">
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
