import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import { Box, ImageOff } from 'lucide-react';
import { getErrorMessage } from '../utils/api';

const TYPE_STYLES = {
  veg: 'text-green-700 border-green-700',
  'non-veg': 'text-red-700 border-red-700',
  'non-edible': 'text-neutral-500 border-neutral-400',
};

const MenuItemCard = ({ item }) => (
  <div className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm">
    <div className="flex w-20 shrink-0 flex-col items-center gap-2">
      {item.image ? (
        <img src={item.image} alt={item.name} className="h-20 w-20 rounded-xl object-cover" />
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-neutral-100 text-neutral-400">
          <ImageOff size={22} />
        </div>
      )}
      {item.modelFile && (
        <Link
          to={`/ar/${item._id}`}
          className="flex w-full items-center justify-center gap-1 rounded-lg bg-brand py-1 text-xs text-white hover:bg-brand-dark"
        >
          <Box size={12} /> View in 3D
        </Link>
      )}
    </div>

    <div className="min-w-0 flex-1">
      <h3 className="text-lg font-bold">{item.name}</h3>
      <p className="text-xs text-neutral-500">{item.category}</p>
      {item.type && (
        <span className={`mt-1 inline-block rounded border px-1.5 text-[10px] font-semibold uppercase ${TYPE_STYLES[item.type]}`}>
          {item.type}
        </span>
      )}
      {item.description && <p className="mt-1 line-clamp-2 text-xs text-neutral-400">{item.description}</p>}
    </div>

    <div className="text-xl font-bold text-brand">₹{item.price}</div>
  </div>
);

const MenuPage = () => {
  const { hotelId } = useParams();
  const [hotel, setHotel] = useState(null);
  const [items, setItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([axios.get(`/api/hotels/${hotelId}`), axios.get(`/api/menu/hotel/${hotelId}`)])
      .then(([hotelRes, menuRes]) => {
        setHotel(hotelRes.data.data);
        setItems(menuRes.data.data);
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load menu. Please try again later.')))
      .finally(() => setLoading(false));
  }, [hotelId]);

  const categories = useMemo(() => ['All', ...new Set(items.map((item) => item.category))], [items]);
  const visibleItems = activeCategory === 'All' ? items : items.filter((item) => item.category === activeCategory);

  return (
    <div className="mx-auto min-h-screen max-w-2xl">
      <header className="rounded-b-[40px] bg-sand px-5 pt-6 pb-8 shadow-sm">
        <p className="text-sm text-neutral-500">{hotel ? `Welcome to ${hotel.name}` : 'Hello Customer!'}</p>
        <h1 className="mt-1 mb-6 text-2xl font-bold">What are you ordering?</h1>

        <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`shrink-0 rounded-full border px-5 py-2 text-sm font-semibold transition-colors ${
                activeCategory === category
                  ? 'border-brand bg-brand text-white'
                  : 'border-neutral-300 bg-neutral-100 text-neutral-600'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </header>

      <section className="px-5 py-6">
        <h2 className="mb-4 text-xl font-bold">Menu</h2>

        {loading && <p className="text-center text-neutral-500">Loading menu…</p>}
        {error && <p className="text-center text-red-600">{error}</p>}
        {!loading && !error && visibleItems.length === 0 && (
          <p className="mt-10 text-center text-neutral-500">No items found for this category.</p>
        )}

        <div className="flex flex-col gap-4">
          {visibleItems.map((item) => (
            <MenuItemCard key={item._id} item={item} />
          ))}
        </div>
      </section>
    </div>
  );
};

export default MenuPage;
