import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/api';

const EMPTY_FORM = {
  username: '',
  email: '',
  phoneNumber: '',
  password: '',
  role: 'owner',
  maxHotels: 1,
  maxMenuItemsPerHotel: 50,
};

const AddUserPage = () => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post('/api/admin/users', {
        ...formData,
        maxHotels: Number(formData.maxHotels),
        maxMenuItemsPerHotel: Number(formData.maxMenuItemsPerHotel),
      });
      toast.success('User added successfully');
      navigate('/admin/owners');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not add user'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-2xl font-bold">Add User</h1>

      <form onSubmit={handleSubmit} className="card grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="username" className="label">Username</label>
          <input id="username" name="username" value={formData.username} onChange={handleChange} required minLength={3} className="input" />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required className="input" />
        </div>
        <div>
          <label htmlFor="phoneNumber" className="label">Phone (optional)</label>
          <input id="phoneNumber" name="phoneNumber" inputMode="numeric" pattern="\d{10,15}" value={formData.phoneNumber} onChange={handleChange} className="input" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" value={formData.password} onChange={handleChange} required minLength={8} className="input" />
        </div>
        <div>
          <label htmlFor="role" className="label">Role</label>
          <select id="role" name="role" value={formData.role} onChange={handleChange} className="input">
            <option value="owner">Owner</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        {formData.role === 'owner' && (
          <>
            <div>
              <label htmlFor="maxHotels" className="label">Max hotels</label>
              <input id="maxHotels" name="maxHotels" type="number" min={0} value={formData.maxHotels} onChange={handleChange} className="input" />
            </div>
            <div>
              <label htmlFor="maxMenuItemsPerHotel" className="label">Max items per hotel</label>
              <input id="maxMenuItemsPerHotel" name="maxMenuItemsPerHotel" type="number" min={0} value={formData.maxMenuItemsPerHotel} onChange={handleChange} className="input" />
            </div>
          </>
        )}

        <div className="sm:col-span-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : 'Add User'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddUserPage;
