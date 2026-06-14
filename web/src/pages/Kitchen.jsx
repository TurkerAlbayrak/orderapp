import { useEffect, useState, useRef } from 'react';
import { Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';

const STATUS_CONFIG = {
  received: { label: 'Yeni', color: 'border-red-500 bg-red-50 dark:bg-red-950/80 dark:border-red-400', badge: 'bg-red-500', text: 'text-gray-900 dark:text-red-100' },
  preparing: { label: 'Hazırlanıyor', color: 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950/80 dark:border-yellow-400', badge: 'bg-yellow-500', text: 'text-gray-900 dark:text-yellow-100' },
  ready: { label: 'Hazır', color: 'border-green-500 bg-green-50 dark:bg-green-950/80 dark:border-green-400', badge: 'bg-green-500', text: 'text-gray-900 dark:text-green-100' },
};

function OrderTimer({ createdAt }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = new Date(createdAt).getTime();
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [createdAt]);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const urgent = mins >= 15;

  return (
    <span className={`flex items-center gap-1 text-sm font-mono ${urgent ? 'text-red-600 dark:text-red-400 font-bold' : 'text-gray-500 dark:text-gray-400'}`}>
      <Clock size={14} />
      {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
    </span>
  );
}

export default function Kitchen() {
  const [orders, setOrders] = useState([]);
  const audioRef = useRef(null);

  const load = () => api('/orders?active=true').then(setOrders);

  useEffect(() => {
    load();
    const socket = getSocket();
    socket.on('orders:new', (order) => {
      setOrders((prev) => [order, ...prev]);
      audioRef.current?.play().catch(() => {});
    });
    socket.on('orders:updated', (order) => {
      setOrders((prev) => {
        if (order.status === 'delivered') return prev.filter((o) => o.id !== order.id);
        return prev.map((o) => (o.id === order.id ? order : o));
      });
    });
    return () => {
      socket.off('orders:new');
      socket.off('orders:updated');
    };
  }, []);

  const updateStatus = async (id, status) => {
    await api(`/orders/${id}/status`, { method: 'PATCH', body: { status } });
  };

  const grouped = {
    received: orders.filter((o) => o.status === 'received'),
    preparing: orders.filter((o) => o.status === 'preparing'),
    ready: orders.filter((o) => o.status === 'ready'),
  };

  return (
    <div className="min-h-full -m-8 p-8 bg-gray-100 dark:bg-gray-950">
      <audio ref={audioRef} preload="auto">
        <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmHAU7k9n1unEiBC13yO/eizEIHWq+8+OWT" type="audio/wav" />
      </audio>

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold dark:text-white">Mutfak Ekranı (KDS)</h2>
        <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-300">
          <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500" /> Yeni</span>
          <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-yellow-500" /> Hazırlanıyor</span>
          <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500" /> Hazır</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {Object.entries(grouped).map(([status, list]) => {
          const cfg = STATUS_CONFIG[status];
          return (
            <div key={status}>
              <h3 className="font-semibold text-lg mb-4 dark:text-white flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${cfg.badge}`} />
                {cfg.label} ({list.length})
              </h3>
              <div className="space-y-4">
                {list.map((order) => (
                  <div key={order.id} className={`border-l-4 rounded-lg p-4 ${cfg.color} ${cfg.text}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-bold">Masa {order.tableNumber}</span>
                        {order.priority === 'vip' && <AlertTriangle size={16} className="text-red-600" />}
                      </div>
                      <OrderTimer createdAt={order.createdAt} />
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Garson: {order.waiterName}</p>
                    <ul className="space-y-1 mb-3">
                      {order.items.map((item, i) => (
                        <li key={i} className="flex justify-between text-sm">
                          <span>{item.quantity}x {item.name?.tr || item.name}</span>
                          {item.notes && <span className="text-xs text-gray-500 italic">{item.notes}</span>}
                        </li>
                      ))}
                    </ul>
                    {order.notes && <p className="text-xs bg-white/50 dark:bg-black/20 p-2 rounded mb-3">Not: {order.notes}</p>}
                    <div className="flex gap-2">
                      {status === 'received' && (
                        <button onClick={() => updateStatus(order.id, 'preparing')} className="btn-primary text-sm flex-1">
                          Hazırlamaya Başla
                        </button>
                      )}
                      {status === 'preparing' && (
                        <button onClick={() => updateStatus(order.id, 'ready')} className="btn-primary text-sm flex-1 bg-green-600 hover:bg-green-700">
                          <CheckCircle size={16} className="inline mr-1" /> Hazır
                        </button>
                      )}
                      {status === 'ready' && (
                        <button onClick={() => updateStatus(order.id, 'delivered')} className="btn-secondary text-sm flex-1">
                          Teslim Edildi
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {list.length === 0 && (
                  <p className="text-gray-400 text-sm text-center py-8">Sipariş yok</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
