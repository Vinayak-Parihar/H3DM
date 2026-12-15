import { useEffect, useState } from 'react';

// Customer ordering text; merged into the menu's UI_TEXT per language
export const ORDER_TEXT = {
  en: {
    table: (n) => `Table ${n}`,
    add: 'Add',
    items: (n) => `${n} item${n === 1 ? '' : 's'}`,
    viewOrder: 'View order',
    yourOrder: 'Your order',
    note: 'Any request? (less spicy, no onion…)',
    placeOrder: 'Place order',
    placing: 'Placing…',
    total: 'Total',
    placed: 'Order placed! Staff will bring it to your table.',
    orderNo: (n) => `Order #${n}`,
    status: { new: 'Received', preparing: 'Being prepared', served: 'Served', cancelled: 'Cancelled' },
  },
  mr: {
    table: (n) => `टेबल ${n}`,
    add: 'जोडा',
    items: (n) => `${n} पदार्थ`,
    viewOrder: 'ऑर्डर पहा',
    yourOrder: 'तुमची ऑर्डर',
    note: 'काही सूचना? (कमी तिखट, कांदा नको…)',
    placeOrder: 'ऑर्डर द्या',
    placing: 'ऑर्डर देत आहे…',
    total: 'एकूण',
    placed: 'ऑर्डर मिळाली! लवकरच टेबलवर येईल.',
    orderNo: (n) => `ऑर्डर #${n}`,
    status: { new: 'मिळाली', preparing: 'तयार होत आहे', served: 'दिली', cancelled: 'रद्द' },
  },
  hi: {
    table: (n) => `टेबल ${n}`,
    add: 'जोड़ें',
    items: (n) => `${n} आइटम`,
    viewOrder: 'ऑर्डर देखें',
    yourOrder: 'आपका ऑर्डर',
    note: 'कोई निर्देश? (कम तीखा, प्याज़ नहीं…)',
    placeOrder: 'ऑर्डर करें',
    placing: 'ऑर्डर हो रहा है…',
    total: 'कुल',
    placed: 'ऑर्डर मिल गया! जल्द ही टेबल पर आएगा.',
    orderNo: (n) => `ऑर्डर #${n}`,
    status: { new: 'मिला', preparing: 'बन रहा है', served: 'परोसा गया', cancelled: 'रद्द' },
  },
};

// Cart kept per hotel + table for this browser tab, so a refresh doesn't empty it
export const useCart = (hotelSlug, table) => {
  const key = `cart:${hotelSlug}:${table}`;
  const [cart, setCart] = useState(() => JSON.parse(sessionStorage.getItem(key) || '{}'));
  useEffect(() => sessionStorage.setItem(key, JSON.stringify(cart)), [key, cart]);
  const setQty = (itemId, qty) =>
    setCart((prev) => {
      const next = { ...prev };
      if (qty > 0) next[itemId] = Math.min(qty, 50);
      else delete next[itemId];
      return next;
    });
  return [cart, setQty, () => setCart({})];
};
