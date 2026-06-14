import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { TrendingUp, ShoppingBag, Users, Grid3X3 } from 'lucide-react';
import { api } from '../lib/api';

function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const obs = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="card flex items-start gap-4">
      <div className="p-3 bg-brand-50 dark:bg-brand-900/30 rounded-lg">
        <Icon className="text-brand-600 dark:text-brand-400" size={24} />
      </div>
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="text-2xl font-bold mt-1 dark:text-white">{value}</p>
        {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

const chartProps = (dark) => ({
  tick: { fill: dark ? '#9ca3af' : '#6b7280', fontSize: 12 },
  grid: dark ? '#374151' : '#e5e7eb',
  tooltip: {
    contentStyle: {
      backgroundColor: dark ? '#1f2937' : '#fff',
      border: `1px solid ${dark ? '#374151' : '#e5e7eb'}`,
      borderRadius: '8px',
      color: dark ? '#f3f4f6' : '#111',
    },
  },
});

export default function Dashboard() {
  const [data, setData] = useState(null);
  const dark = useDark();

  useEffect(() => {
    api('/analytics/dashboard').then(setData).catch(console.error);
  }, []);

  if (!data) return <div className="text-muted">Yükleniyor...</div>;

  const cp = chartProps(dark);
  const formatCurrency = (n) => `₺${n.toLocaleString('tr-TR')}`;

  return (
    <div>
      <h2 className="page-title mb-6">Dashboard</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={TrendingUp} label="Bugünkü Gelir" value={formatCurrency(data.todayRevenue)} sub={`${data.todayOrders} sipariş`} />
        <StatCard icon={ShoppingBag} label="Haftalık Gelir" value={formatCurrency(data.weekRevenue)} sub={`${data.weekOrders} sipariş`} />
        <StatCard icon={Users} label="Aktif Siparişler" value={data.activeOrders} />
        <StatCard icon={Grid3X3} label="Masa Doluluk" value={`%${data.occupancyRate}`} sub={`${data.totalTables} masa`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card">
          <h3 className="font-semibold mb-4 dark:text-white">Günlük Gelir (7 Gün)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data.dailyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke={cp.grid} />
              <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={cp.tick} />
              <YAxis tick={cp.tick} />
              <Tooltip {...cp.tooltip} formatter={(v) => formatCurrency(v)} />
              <Line type="monotone" dataKey="revenue" stroke="#ea580c" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3 className="font-semibold mb-4 dark:text-white">Saatlik Sipariş Dağılımı</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.hourlyData.filter((h) => h.orders > 0 || (h.hour >= 8 && h.hour <= 23))}>
              <CartesianGrid strokeDasharray="3 3" stroke={cp.grid} />
              <XAxis dataKey="hour" tickFormatter={(h) => `${h}:00`} tick={cp.tick} />
              <YAxis tick={cp.tick} />
              <Tooltip {...cp.tooltip} />
              <Bar dataKey="orders" fill="#ea580c" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold mb-4 dark:text-white">En Çok Satanlar</h3>
          {data.topItems.length === 0 ? (
            <p className="text-muted text-sm">Henüz veri yok</p>
          ) : (
            <div className="space-y-3">
              {data.topItems.map((item, i) => (
                <div key={item.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 text-xs flex items-center justify-center font-bold">
                      {i + 1}
                    </span>
                    <span className="dark:text-gray-200">{item.name?.tr || item.name}</span>
                  </div>
                  <span className="text-sm text-muted">{item.count} adet</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <h3 className="font-semibold mb-4 dark:text-white">Garson Performansı</h3>
          {data.waiterStats.length === 0 ? (
            <p className="text-muted text-sm">Henüz veri yok</p>
          ) : (
            <div className="space-y-3">
              {data.waiterStats.map((w) => (
                <div key={w.name} className="flex items-center justify-between">
                  <span className="dark:text-gray-200">{w.name}</span>
                  <div className="text-right text-sm">
                    <p className="font-medium dark:text-white">{formatCurrency(w.revenue)}</p>
                    <p className="text-muted">{w.orders} sipariş</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
