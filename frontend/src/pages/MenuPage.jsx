import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Box, ChefHat, ImageOff, Mail, MapPin, Phone, Search, Star } from 'lucide-react';
import { getErrorMessage, trackViewOnce } from '../utils/api';
import { QtyStepper, TableOrder } from './TableOrder';
import { ORDER_TEXT, useCart } from '../utils/order';

// Indian food marks: green square + dot = veg, red square + dot = non-veg
const FOOD_MARKS = {
  veg: { label: 'Vegetarian', color: '#15803d', shape: <circle cx="8" cy="8" r="3.5" /> },
  'non-veg': { label: 'Non-vegetarian', color: '#dc2626', shape: <circle cx="8" cy="8" r="3.5" /> },
};

// Menu screen text per language; item names come from the owner's translations
const UI_TEXT = {
  en: {
    welcome: (name) => `Welcome to ${name}`,
    heading: 'What are you ordering?',
    search: 'Search dishes',
    all: 'All',
    menu: 'Menu',
    empty: 'No items match your search or filters.',
    view3d: 'View in 3D',
    bestseller: 'Bestseller',
    'chefs-special': "Chef's special",
  },
  mr: {
    welcome: (name) => `${name} मध्ये आपले स्वागत`,
    heading: 'आज काय मागवणार?',
    search: 'पदार्थ शोधा',
    all: 'सर्व',
    menu: 'मेनू',
    empty: 'तुमच्या शोधाशी जुळणारे पदार्थ नाहीत.',
    view3d: '3D मध्ये पहा',
    bestseller: 'बेस्टसेलर',
    'chefs-special': 'शेफ स्पेशल',
  },
  hi: {
    welcome: (name) => `${name} में आपका स्वागत है`,
    heading: 'आज क्या ऑर्डर करेंगे?',
    search: 'व्यंजन खोजें',
    all: 'सभी',
    menu: 'मेनू',
    empty: 'आपकी खोज से मेल खाता कोई व्यंजन नहीं.',
    view3d: '3D में देखें',
    bestseller: 'बेस्टसेलर',
    'chefs-special': 'शेफ स्पेशल',
  },
};
const LANGUAGE_LABELS = { en: 'EN', mr: 'मराठी', hi: 'हिंदी' };

const TAG_STYLES = {
  bestseller: { icon: Star, className: 'bg-amber-100 text-amber-800' },
  'chefs-special': { icon: ChefHat, className: 'bg-purple-100 text-purple-800' },
};

const itemText = (item, lang) => ({
  name: item.translations?.[lang]?.name || item.name,
  description: item.translations?.[lang]?.description || item.description,
});

const FoodMark = ({ type, size = 16 }) => {
  const mark = FOOD_MARKS[type];
  if (!mark) return null; // non-edible: no mark
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} role="img" aria-label={mark.label} className="shrink-0">
      <title>{mark.label}</title>
      <rect x="1" y="1" width="14" height="14" rx="1.5" fill="white" stroke={mark.color} strokeWidth="1.5" />
      <g fill={mark.color}>{mark.shape}</g>
    </svg>
  );
};

const TagBadge = ({ tag, text }) => {
  const style = TAG_STYLES[tag];
  if (!style) return null;
  const Icon = style.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.className}`}>
      <Icon size={11} /> {text[tag]}
    </span>
  );
};

const MenuItemCard = ({ item, lang, qty, onQtyChange }) => {
  const text = { ...UI_TEXT[lang], ...ORDER_TEXT[lang] };
  const { name, description } = itemText(item, lang);
  return (
    <div className="flex h-full gap-3 rounded-2xl bg-white p-3 shadow-sm sm:gap-4 sm:p-4">
      <div className="flex w-20 shrink-0 flex-col items-center gap-2">
        {item.image ? (
          <img src={item.image} alt={name} className="h-20 w-20 rounded-xl object-cover" />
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
            <Box size={12} /> {text.view3d}
          </Link>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <TagBadge tag={item.tag} text={text} />
        <h3 className="flex items-center gap-2 text-base font-bold sm:text-lg">
          <FoodMark type={item.type} />
          {name}
        </h3>
        <p className="text-xs text-neutral-500">{item.category}</p>
        {description && <p className="mt-1 line-clamp-2 text-xs text-neutral-400">{description}</p>}
      </div>

      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        <div className="text-lg font-bold text-brand sm:text-xl">₹{item.price}</div>
        {onQtyChange && <QtyStepper qty={qty || 0} onChange={onQtyChange} text={text} />}
      </div>
    </div>
  );
};

const HotelInfo = ({ hotel }) => {
  const contact = hotel.contactInfo || '';
  const isEmail = contact.includes('@');
  const ContactIcon = isEmail ? Mail : Phone;
  const contactHref = isEmail ? `mailto:${contact}` : `tel:${contact.replace(/[^\d+]/g, '')}`;

  if (!hotel.description && !hotel.address && !contact) return null;
  return (
    <div className="mx-auto mb-4 flex max-w-2xl flex-col items-center gap-1 text-center text-xs text-neutral-600">
      {hotel.description && <p>{hotel.description}</p>}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
        {hotel.address && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.address)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-brand"
          >
            <MapPin size={12} /> {hotel.address}
          </a>
        )}
        {contact && (
          <a href={contactHref} className="inline-flex items-center gap-1 hover:text-brand">
            <ContactIcon size={12} /> {contact}
          </a>
        )}
      </div>
    </div>
  );
};

const MenuPage = () => {
  const { hotelSlug } = useParams();
  const [searchParams] = useSearchParams();
  const table = Number(searchParams.get('table'));
  const [cart, setQty, clearCart] = useCart(hotelSlug, table);
  const [hotel, setHotel] = useState(null);
  const [items, setItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(''); // '' | 'veg' | 'non-veg'
  const [lang, setLang] = useState(() => localStorage.getItem('menuLang') || 'en');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([axios.get(`/api/hotels/${hotelSlug}`), axios.get(`/api/menu/hotel/${hotelSlug}`)])
      .then(([hotelRes, menuRes]) => {
        setHotel(hotelRes.data.data);
        setItems(menuRes.data.data);
        trackViewOnce(`/api/hotels/${hotelSlug}/view`);
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load menu. Please try again later.')))
      .finally(() => setLoading(false));
  }, [hotelSlug]);

  // Only offer languages the owner has filled in for at least one item
  const languages = useMemo(
    () => ['en', ...['mr', 'hi'].filter((l) => items.some((item) => item.translations?.[l]?.name))],
    [items]
  );
  const activeLang = languages.includes(lang) ? lang : 'en';
  const text = { ...UI_TEXT[activeLang], ...ORDER_TEXT[activeLang] };
  // Ordering only from a valid table QR of a hotel that takes orders
  const canOrder = Boolean(hotel?.ordersEnabled) && Number.isInteger(table) && table >= 1 && table <= hotel.tableCount;

  const chooseLang = (l) => {
    setLang(l);
    localStorage.setItem('menuLang', l);
  };

  const categories = useMemo(() => {
    const ordered = hotel?.categories || [];
    const extra = [...new Set(items.map((item) => item.category))].filter((c) => !ordered.includes(c));
    return ['All', ...ordered, ...extra];
  }, [hotel, items]);

  // Search matches the name in any language
  // Owner can hide either filter button in My Hotels → Menu settings (missing = shown)
  const foodFilters = [
    hotel?.showVegFilter !== false && 'veg',
    hotel?.showNonVegFilter !== false && 'non-veg',
  ].filter(Boolean);

  // Hotel category order first; inside a category the server already sorts by the owner's order
  const sortedItems = useMemo(
    () => [...items].sort((a, b) => categories.indexOf(a.category) - categories.indexOf(b.category)),
    [items, categories]
  );
  const query = search.trim().toLowerCase();
  const visibleItems = sortedItems.filter(
    (item) =>
      (activeCategory === 'All' || item.category === activeCategory) &&
      (!typeFilter || item.type === typeFilter) &&
      (!query ||
        [item.name, item.translations?.mr?.name, item.translations?.hi?.name].some((n) => n?.toLowerCase().includes(query)))
  );

  return (
    <div
      className="mx-auto min-h-screen max-w-6xl"
      // Hotel theme overrides the brand colour used by bg-brand / text-brand below
      style={hotel?.themeColor ? { '--color-brand': hotel.themeColor, '--color-brand-dark': hotel.themeColor } : undefined}
    >
      <header className="rounded-b-[40px] bg-sand px-5 pt-6 pb-8 shadow-sm sm:px-8 lg:px-10">
        {languages.length > 1 && (
          <div className="mb-3 flex justify-center gap-1 sm:justify-end" role="group" aria-label="Menu language">
            {languages.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => chooseLang(l)}
                aria-pressed={activeLang === l}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  activeLang === l ? 'bg-brand text-white' : 'bg-white/70 text-neutral-600'
                }`}
              >
                {LANGUAGE_LABELS[l]}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-col items-center gap-2 text-center">
          {hotel?.logo && <img src={hotel.logo} alt={`${hotel.name} logo`} className="h-12 w-12 rounded-xl bg-white object-cover shadow-sm" />}
          <p className="text-sm text-neutral-500">{hotel ? text.welcome(hotel.name) : 'Hello Customer!'}</p>
        </div>
        {canOrder && (
          <p className="mx-auto mt-1 w-fit rounded-full bg-brand px-3 py-0.5 text-xs font-bold text-white">{text.table(table)}</p>
        )}
        <h1 className="mt-1 mb-2 text-center text-2xl font-bold">{text.heading}</h1>
        {hotel && <HotelInfo hotel={hotel} />}

        <div className="mx-auto mb-4 flex max-w-2xl items-center gap-2 sm:gap-3">
          <label className="flex flex-1 items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm">
            <Search size={16} className="shrink-0 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={text.search}
              aria-label={text.search}
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
          {foodFilters.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter((t) => (t === type ? '' : type))}
              aria-pressed={typeFilter === type}
              aria-label={type === 'veg' ? 'Show only veg' : 'Show only non-veg'}
              title={type === 'veg' ? 'Veg only' : 'Non-veg only'}
              className={`flex shrink-0 items-center justify-center rounded-full border-2 bg-white p-2 shadow-sm transition-colors ${
                typeFilter === type ? (type === 'veg' ? 'border-green-700' : 'border-red-600') : 'border-transparent'
              }`}
            >
              <FoodMark type={type} size={20} />
            </button>
          ))}
        </div>

        <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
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
              {category === 'All' ? text.all : category}
            </button>
          ))}
        </div>
      </header>

      <section className={`px-5 py-6 sm:px-8 lg:px-10 ${canOrder ? 'pb-24' : ''}`}>
        {canOrder && (
          <TableOrder
            hotelSlug={hotelSlug}
            table={table}
            items={items}
            cart={cart}
            setQty={setQty}
            clearCart={clearCart}
            text={text}
            itemName={(item) => itemText(item, activeLang).name}
          />
        )}
        <h2 className="mb-4 text-xl font-bold">{text.menu}</h2>

        {loading && <p className="text-center text-neutral-500">Loading menu…</p>}
        {error && <p className="text-center text-red-600">{error}</p>}
        {!loading && !error && visibleItems.length === 0 && <p className="mt-10 text-center text-neutral-500">{text.empty}</p>}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleItems.map((item) => (
            <MenuItemCard
              key={item._id}
              item={item}
              lang={activeLang}
              qty={cart[item._id]}
              onQtyChange={canOrder ? (n) => setQty(item._id, n) : undefined}
            />
          ))}
        </div>
      </section>
    </div>
  );
};

export default MenuPage;
