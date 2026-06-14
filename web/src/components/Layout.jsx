import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, UtensilsCrossed, Grid3X3, ChefHat, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'manager'] },
  { to: '/tables', icon: Grid3X3, label: 'Masalar', roles: ['admin', 'manager'] },
  { to: '/menu', icon: UtensilsCrossed, label: 'Menü', roles: ['admin', 'manager'] },
  { to: '/kitchen', icon: ChefHat, label: 'Mutfak', roles: ['admin', 'manager', 'kitchen'] },
];

function getInitialDark() {
  const saved = localStorage.getItem('theme');
  if (saved) return saved === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dark, setDark] = useState(getInitialDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredNav = navItems.filter((item) => item.roles.includes(user?.role));

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-950">
      <aside className="w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col shrink-0">
        <div className="p-6 border-b border-gray-200 dark:border-gray-800">
          <h1 className="text-xl font-bold text-brand-600 dark:text-brand-400">OrderApp</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{user?.name}</p>
          <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded-full bg-brand-100 text-brand-700 capitalize dark:bg-brand-900/40 dark:text-brand-300">
            {user?.role}
          </span>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {filteredNav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                }`
              }
            >
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 space-y-2">
          <button
            onClick={() => setDark(!dark)}
            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
            {dark ? 'Açık Mod' : 'Koyu Mod'}
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
          >
            <LogOut size={20} />
            Çıkış
          </button>
        </div>
      </aside>
      <main className="flex-1 p-8 overflow-auto bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
        <Outlet />
      </main>
    </div>
  );
}
