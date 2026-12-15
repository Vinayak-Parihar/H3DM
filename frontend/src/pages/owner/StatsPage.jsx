import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import { getErrorMessage } from '../../utils/api';

const RANGES = [7, 30, 90];

// Same colours as the Orders page badges
const ORDER_STATUS = [
  ['new', 'New', 'bg-blue-100 text-blue-800'],
  ['preparing', 'Preparing', 'bg-amber-100 text-amber-800'],
  ['served', 'Served', 'bg-green-100 text-green-800'],
  ['cancelled', 'Cancelled', 'bg-neutral-200 text-neutral-600'],
];

const shortDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const StatTile = ({ label, value }) => (
  <div className="card p-4">
    <p className="text-xs text-neutral-500">{label}</p>
    <p className="mt-1 text-3xl font-bold">{value.toLocaleString('en-IN')}</p>
  </div>
);

// Single-series daily bars: one colour, no legend, hover shows the exact value
const DailyBars = ({ daily }) => {
  const max = Math.max(...daily.map((d) => d.menuViews), 1);
  const labelEvery = Math.ceil(daily.length / 6);
  return (
    <div>
      <div className="relative flex h-48 items-end gap-[2px] border-b border-neutral-200 pt-6">
        <span className="absolute top-0 left-0 text-[11px] text-neutral-400">{max}</span>
        <span className="absolute top-5 right-0 left-0 border-t border-dashed border-neutral-200" aria-hidden />
        {daily.map((d) => (
          <div key={d.date} className="group relative flex h-full flex-1 items-end justify-center">
            <div
              className="w-full max-w-6 rounded-t bg-brand transition-opacity group-hover:opacity-80"
              style={{ height: `${(d.menuViews / max) * 100}%`, minHeight: d.menuViews ? 2 : 0 }}
            />
            <div className="pointer-events-none absolute bottom-full mb-1 hidden rounded-md bg-neutral-900 px-2 py-1 text-[11px] whitespace-nowrap text-white group-hover:block">
              {shortDate(d.date)}: {d.menuViews} opens
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-neutral-400">
        {daily.map((d, i) => (
          <span key={d.date} className="flex-1 text-center whitespace-nowrap">
            {i % labelEvery === 0 ? shortDate(d.date) : ''}
          </span>
        ))}
      </div>
    </div>
  );
};

const StatsPage = () => {
  const { hotelSlug } = useParams();
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    axios
      .get(`/api/hotels/${hotelSlug}/stats`, { params: { days } })
      .then((res) => setStats(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load stats')));
  }, [hotelSlug, days]);

  const daily = stats?.daily || [];
  const totalOpens = daily.reduce((sum, d) => sum + d.menuViews, 0);
  const total3d = daily.reduce((sum, d) => sum + d.modelViews, 0);
  const today = daily.at(-1)?.menuViews || 0;
  const topMax = Math.max(...(stats?.topItems || []).map((i) => i.views), 1);
  const orderCounts = stats?.orders.byStatus || {};
  const totalOrders = Object.values(orderCounts).reduce((sum, n) => sum + n, 0);
  const orderedMax = Math.max(...(stats?.orders.topItems || []).map((i) => i.qty), 1);

  return (
    <div>
      <Link to="/owner/hotels" className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-brand">
        <ArrowLeft size={14} /> My Hotels
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{stats?.hotel.name || 'Hotel'} · Stats</h1>
        <div className="flex gap-1 rounded-xl bg-neutral-100 p-1" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setDays(r)}
              aria-pressed={days === r}
              className={`rounded-lg px-3 py-1 text-sm font-semibold ${days === r ? 'bg-white shadow-sm' : 'text-neutral-500'}`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      {!stats ? (
        <p className="text-neutral-500">Loading…</p>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatTile label="Menu opens today" value={today} />
            <StatTile label={`Menu opens, last ${days} days`} value={totalOpens} />
            <StatTile label={`3D / AR views, last ${days} days`} value={total3d} />
          </div>

          <div className="card mb-6">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-bold">Orders, last {days} days</h2>
              <p className="text-sm text-neutral-500">
                Earned (served): <span className="text-lg font-bold text-neutral-900">₹{stats.orders.revenue.toLocaleString('en-IN')}</span>
              </p>
            </div>
            {totalOrders === 0 ? (
              <p className="text-sm text-neutral-500">No orders in this period. Turn on table ordering in My Hotels → edit → Menu settings.</p>
            ) : (
              <>
                <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-xl bg-neutral-50 p-3">
                    <p className="text-xs text-neutral-500">All orders</p>
                    <p className="text-2xl font-bold tabular-nums">{totalOrders}</p>
                  </div>
                  {ORDER_STATUS.map(([key, label, style]) => (
                    <div key={key} className="rounded-xl bg-neutral-50 p-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${style}`}>{label}</span>
                      <p className="mt-1 text-2xl font-bold tabular-nums">{orderCounts[key]}</p>
                    </div>
                  ))}
                </div>
                <h3 className="mb-3 text-sm font-semibold">Most ordered items</h3>
                <ol className="flex flex-col gap-3">
                  {stats.orders.topItems.map((item) => (
                    <li key={item.name} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
                      <span className="truncate">{item.name}</span>
                      <span className="h-3 rounded-r bg-brand" style={{ width: `${(item.qty / orderedMax) * 100}%` }} />
                      <span className="tabular-nums text-neutral-600">{item.qty} sold</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>

          <div className="card mb-6">
            <h2 className="mb-4 font-bold">Menu opens per day</h2>
            {totalOpens ? <DailyBars daily={daily} /> : <p className="text-sm text-neutral-500">No menu opens in this period yet. Share the QR code to start.</p>}
            {totalOpens > 0 && (
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer text-neutral-500">Show as table</summary>
                <table className="mt-2 w-full text-left text-sm">
                  <thead className="text-xs text-neutral-500">
                    <tr><th className="py-1">Date</th><th className="py-1 text-right">Menu opens</th><th className="py-1 text-right">3D views</th><th className="py-1 text-right">Orders</th></tr>
                  </thead>
                  <tbody>
                    {[...daily].reverse().map((d) => (
                      <tr key={d.date} className="border-t border-neutral-100">
                        <td className="py-1">{shortDate(d.date)}</td>
                        <td className="py-1 text-right tabular-nums">{d.menuViews}</td>
                        <td className="py-1 text-right tabular-nums">{d.modelViews}</td>
                        <td className="py-1 text-right tabular-nums">{d.orders}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            )}
          </div>

          <div className="card">
            <h2 className="mb-4 font-bold">Most viewed in 3D / AR</h2>
            {stats.topItems.length === 0 ? (
              <p className="text-sm text-neutral-500">No 3D views in this period yet.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {stats.topItems.map((item) => (
                  <li key={item._id} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
                    <span className="truncate">{item.name}</span>
                    <span className="h-3 rounded-r bg-brand" style={{ width: `${(item.views / topMax) * 100}%` }} />
                    <span className="tabular-nums text-neutral-600">{item.views}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default StatsPage;
