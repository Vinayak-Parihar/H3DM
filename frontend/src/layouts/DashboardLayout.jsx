import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Users, UserPlus, Hotel, LogOut } from 'lucide-react';
import { homePathForRole } from '../utils/api';

const NAV_LINKS = {
  admin: [
    { to: '/admin/owners', label: 'Owners', icon: Users },
    { to: '/admin/users/new', label: 'Add User', icon: UserPlus },
  ],
  owner: [{ to: '/owner/hotels', label: 'My Hotels', icon: Hotel }],
};

// Session lives in an httpOnly cookie; /api/users/me is the source of truth for who is logged in
const DashboardLayout = ({ role }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    axios
      .get('/api/users/me')
      .then((res) => {
        const currentUser = res.data.data.user;
        if (currentUser.role !== role) navigate(homePathForRole(currentUser.role), { replace: true });
        else setUser(currentUser);
      })
      .catch(() => {
        navigate('/login', { replace: true });
      });
  }, [role, navigate]);

  const handleLogout = async () => {
    await axios.post('/api/users/logout').catch(() => {});
    navigate('/login');
  };

  if (!user) {
    return <div className="flex min-h-screen items-center justify-center text-neutral-500">Loading…</div>;
  }

  return (
    <div className="min-h-screen md:flex">
      <aside className="flex items-center gap-2 bg-brand p-4 text-white md:min-h-screen md:w-60 md:flex-col md:items-stretch">
        <div className="mr-auto md:mr-0 md:mb-8">
          <p className="text-xl font-bold tracking-widest">H3DM</p>
          <p className="text-xs text-white/70">
            {user.username} · {user.role}
          </p>
        </div>

        <nav className="flex gap-1 md:flex-col">
          {NAV_LINKS[role].map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${isActive ? 'bg-white/20' : 'hover:bg-white/10'}`
              }
            >
              <Icon size={16} /> <span className="hidden sm:inline">{label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/10 md:mt-auto"
        >
          <LogOut size={16} /> <span className="hidden sm:inline">Logout</span>
        </button>
      </aside>

      <main className="flex-1 p-5 md:p-8">
        <Outlet context={{ user }} />
      </main>
    </div>
  );
};

export default DashboardLayout;
