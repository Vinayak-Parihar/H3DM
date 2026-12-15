import React, { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { getErrorMessage } from '../utils/api';

const STATUS_STYLES = {
  new: 'bg-blue-100 text-blue-800',
  preparing: 'bg-amber-100 text-amber-800',
  served: 'bg-green-100 text-green-800',
  cancelled: 'bg-neutral-200 text-neutral-600',
};

export const QtyStepper = ({ qty, onChange, text }) =>
  qty === 0 ? (
    <button
      type="button"
      onClick={() => onChange(1)}
      className="rounded-lg border border-brand px-3 py-1 text-xs font-bold text-brand hover:bg-brand hover:text-white"
    >
      {text.add}
    </button>
  ) : (
    <div className="flex items-center gap-2 rounded-lg bg-brand px-1 py-0.5 text-white">
      <button type="button" onClick={() => onChange(qty - 1)} aria-label="Remove one" className="p-1">
        <Minus size={12} />
      </button>
      <span className="min-w-4 text-center text-xs font-bold tabular-nums">{qty}</span>
      <button type="button" onClick={() => onChange(qty + 1)} aria-label="Add one" className="p-1">
        <Plus size={12} />
      </button>
    </div>
  );

// Orders placed from this tab, newest first, with live status (polled)
const MyOrders = ({ hotelSlug, text }) => {
  const key = `orders:${hotelSlug}`;
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const load = () => {
      const ids = JSON.parse(sessionStorage.getItem(key) || '[]');
      Promise.all(ids.map((id) => axios.get(`/api/orders/track/${id}`).then((r) => ({ _id: id, ...r.data.data }), () => null)))
        .then((list) => setOrders(list.filter(Boolean)));
    };
    load();
    window.addEventListener('order-placed', load);
    const timer = setInterval(load, 10000); // ponytail: polling; switch to websockets if many tables watch at once
    return () => {
      clearInterval(timer);
      window.removeEventListener('order-placed', load);
    };
  }, [key]);

  if (!orders.length) return null;
  return (
    <div className="mb-4 flex flex-col gap-2">
      {orders.map((o) => (
        <div key={o._id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3 text-sm shadow-sm">
          <div>
            <p className="font-bold">{text.orderNo(o.number)} · ₹{o.total}</p>
            <p className="text-xs text-neutral-500">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>
          </div>
          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[o.status]}`}>{text.status[o.status]}</span>
        </div>
      ))}
    </div>
  );
};

export const TableOrder = ({ hotelSlug, table, items, cart, setQty, clearCart, text, itemName }) => {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);

  const lines = items.filter((item) => cart[item._id]).map((item) => ({ item, qty: cart[item._id] }));
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = lines.reduce((sum, l) => sum + l.qty * l.item.price, 0);

  const placeOrder = async () => {
    setPlacing(true);
    try {
      const res = await axios.post(`/api/orders/hotel/${hotelSlug}`, {
        table,
        note,
        items: lines.map((l) => ({ itemId: l.item._id, qty: l.qty })),
      });
      const key = `orders:${hotelSlug}`;
      sessionStorage.setItem(key, JSON.stringify([res.data.data._id, ...JSON.parse(sessionStorage.getItem(key) || '[]')]));
      window.dispatchEvent(new Event('order-placed'));
      clearCart();
      setNote('');
      setOpen(false);
      toast.success(text.placed);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not place the order'));
    } finally {
      setPlacing(false);
    }
  };

  return (
    <>
      <MyOrders hotelSlug={hotelSlug} text={text} />

      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 p-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mx-auto flex w-full max-w-2xl items-center justify-between rounded-2xl bg-brand px-5 py-3 text-white shadow-lg"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <ShoppingBag size={18} /> {text.items(count)} · ₹{total}
            </span>
            <span className="text-sm font-bold">{text.viewOrder}</span>
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={text.yourOrder}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {text.yourOrder} · {text.table(table)}
              </h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-full p-1 hover:bg-neutral-100">
                <X size={20} />
              </button>
            </div>

            <ul className="mb-4 flex flex-col gap-3">
              {lines.map(({ item, qty }) => (
                <li key={item._id} className="flex items-center gap-3 text-sm">
                  <span className="min-w-0 flex-1 truncate font-semibold">{itemName(item)}</span>
                  <QtyStepper qty={qty} onChange={(n) => setQty(item._id, n)} text={text} />
                  <span className="w-16 text-right tabular-nums">₹{qty * item.price}</span>
                </li>
              ))}
            </ul>

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              rows={2}
              placeholder={text.note}
              className="input mb-4"
            />

            <div className="mb-4 flex justify-between text-base font-bold">
              <span>{text.total}</span>
              <span>₹{total}</span>
            </div>
            <button type="button" onClick={placeOrder} disabled={placing || count === 0} className="btn-primary w-full py-3">
              {placing ? text.placing : text.placeOrder}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
