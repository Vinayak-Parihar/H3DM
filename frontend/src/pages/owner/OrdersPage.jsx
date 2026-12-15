import React, { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import { getErrorMessage } from '../../utils/api';

const STATUS_LABELS = { new: 'New', preparing: 'Preparing', served: 'Served', cancelled: 'Cancelled' };
const STATUS_STYLES = {
  new: 'bg-blue-100 text-blue-800',
  preparing: 'bg-amber-100 text-amber-800',
  served: 'bg-green-100 text-green-800',
  cancelled: 'bg-neutral-200 text-neutral-600',
};
// Next step button per status
const NEXT_STEP = { new: ['preparing', 'Start preparing'], preparing: ['served', 'Mark served'] };
const POLL_MS = 5000; // ponytail: polling; websockets if many dashboards stay open

const timeAgo = (date) => {
  const minutes = Math.round((Date.now() - new Date(date)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  return new Date(date).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
};

const OrderCard = ({ order, onStatus }) => {
  const next = NEXT_STEP[order.status];
  return (
    <div className={`card flex flex-col gap-3 p-4 ${order.status === 'new' ? 'ring-2 ring-blue-400' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold">Table {order.table}</p>
          <p className="text-xs text-neutral-500">
            #{order.number} · {timeAgo(order.createdAt)}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[order.status]}`}>{STATUS_LABELS[order.status]}</span>
      </div>

      <ul className="flex flex-col gap-1 text-sm">
        {order.items.map((line) => (
          <li key={line.item} className="flex justify-between gap-2">
            <span>
              <span className="font-bold">{line.qty}×</span> {line.name}
            </span>
            <span className="tabular-nums text-neutral-500">₹{line.qty * line.price}</span>
          </li>
        ))}
      </ul>
      {order.note && <p className="rounded-lg bg-yellow-50 p-2 text-sm text-yellow-900">“{order.note}”</p>}

      <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
        <span className="font-bold">₹{order.total}</span>
        <div className="flex gap-2">
          {['new', 'preparing'].includes(order.status) && (
            <button onClick={() => onStatus(order, 'cancelled')} className="btn-ghost text-red-600">
              Cancel
            </button>
          )}
          {next && (
            <button onClick={() => onStatus(order, next[0])} className="btn-primary">
              {next[1]}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const OrdersPage = () => {
  const { hotelSlug } = useParams();
  const [view, setView] = useState('active');
  const [orders, setOrders] = useState(null);
  const lastSeen = useRef(null); // highest order number already shown

  const load = useCallback(() => {
    return axios
      .get(`/api/orders/owner/${hotelSlug}`, { params: { view } })
      .then((res) => {
        const list = res.data.data;
        const newest = Math.max(0, ...list.map((o) => o.number));
        if (lastSeen.current !== null && newest > lastSeen.current) toast.success('New order received', { icon: '🔔' });
        lastSeen.current = Math.max(lastSeen.current ?? 0, newest);
        setOrders(list);
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load orders')));
  }, [hotelSlug, view]);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const newCount = orders?.filter((o) => o.status === 'new').length || 0;
  useEffect(() => {
    document.title = newCount ? `(${newCount}) New orders` : 'Orders';
    return () => {
      document.title = 'H3DM · 3D Menu';
    };
  }, [newCount]);

  const setStatus = async (order, status) => {
    if (status === 'cancelled' && !window.confirm(`Cancel order #${order.number} for table ${order.table}?`)) return;
    try {
      await axios.patch(`/api/orders/${order._id}/status`, { status });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update order'));
    }
  };

  return (
    <div>
      <Link to="/owner/hotels" className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-brand">
        <ArrowLeft size={14} /> My Hotels
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="text-sm text-neutral-500">Updates every 5 seconds. Keep this page open during service.</p>
        </div>
        <div className="flex gap-1 rounded-xl bg-neutral-100 p-1" role="group" aria-label="Orders to show">
          {[
            ['active', 'Active'],
            ['today', 'Last 24 hours'],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setView(value)}
              aria-pressed={view === value}
              className={`rounded-lg px-3 py-1 text-sm font-semibold ${view === value ? 'bg-white shadow-sm' : 'text-neutral-500'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {orders === null && <p className="text-neutral-500">Loading…</p>}
      {orders?.length === 0 && (
        <p className="text-neutral-500">{view === 'active' ? 'No open orders right now.' : 'No orders in the last 24 hours.'}</p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {orders?.map((order) => (
          <OrderCard key={order._id} order={order} onStatus={setStatus} />
        ))}
      </div>
    </div>
  );
};

export default OrdersPage;
