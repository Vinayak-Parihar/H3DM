import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { getErrorMessage } from '../../utils/api';

// Edits a hotel's menu categories (order = order on the customer menu)
const CategoriesEditor = ({ hotel, onSaved, onCancel }) => {
  const [categories, setCategories] = useState(hotel.categories || []);
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);

  const isDuplicate = (name) => categories.some((c) => c.toLowerCase() === name.toLowerCase());

  const addCategory = () => {
    const name = newCategory.trim();
    if (!name) return;
    if (isDuplicate(name)) {
      toast.error(`"${name}" is already in the list`);
      return;
    }
    setCategories((prev) => [...prev, name]);
    setNewCategory('');
  };

  const move = (index, step) => {
    setCategories((prev) => {
      const next = [...prev];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  };

  const handleSave = async () => {
    // A name typed but not yet "Add"-ed is saved too
    const pending = newCategory.trim();
    const toSave = pending && !isDuplicate(pending) ? [...categories, pending] : categories;

    setSaving(true);
    try {
      const res = await axios.put(`/api/hotels/${hotel.slug}/categories`, { categories: toSave });
      setNewCategory('');
      toast.success('Categories saved');
      onSaved(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save categories'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
      <p className="label">Menu categories</p>

      {categories.length === 0 && <p className="mb-2 text-xs text-neutral-500">No categories yet.</p>}
      <ul className="mb-3 space-y-1">
        {categories.map((category, index) => (
          <li key={category} className="flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-sm">
            <span className="flex-1">{category}</span>
            <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="p-1 text-neutral-500 disabled:opacity-30" title="Move up">
              <ArrowUp size={14} />
            </button>
            <button type="button" onClick={() => move(index, 1)} disabled={index === categories.length - 1} className="p-1 text-neutral-500 disabled:opacity-30" title="Move down">
              <ArrowDown size={14} />
            </button>
            <button type="button" onClick={() => setCategories((prev) => prev.filter((c) => c !== category))} className="p-1 text-red-600" title="Remove">
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>

      <div className="mb-3 flex gap-2">
        <input
          aria-label="New category"
          placeholder="e.g. Breakfast"
          maxLength={50}
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addCategory();
            }
          }}
          className="input"
        />
        <button type="button" onClick={addCategory} className="btn-ghost">
          <Plus size={16} /> Add
        </button>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
      </div>
    </div>
  );
};

export default CategoriesEditor;
