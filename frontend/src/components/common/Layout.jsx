import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: '◈' },
  { to: '/projects', label: 'Projects', icon: '⬡' },
  { to: '/calculator', label: 'Cost Calculator', icon: '⊞' },
  { to: '/materials', label: 'Materials', icon: '◉' },
  { to: '/market', label: 'Market Analysis', icon: '↗' },
  { to: '/contractors', label: 'Contractors', icon: '◆' },
  { to: '/quality', label: 'Quality Analysis', icon: '★' },
  { to: '/reports', label: 'Reports', icon: '▤' },
];

export default function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      {/* Sidebar */}
      <aside
        className="flex flex-col transition-all duration-300 flex-shrink-0"
        style={{
          width: collapsed ? '60px' : '220px',
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 px-4 py-5 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--gradient-primary)' }}>
            <span className="text-white font-bold text-xs">RC</span>
          </div>
          {!collapsed && (
            <div>
              <div className="font-bold text-xs tracking-wider" style={{ fontFamily: 'Barlow Condensed', color: '#6b8fff', textTransform: 'uppercase' }}>RoadCost</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Pro System</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              title={collapsed ? item.label : ''}
            >
              <span className="text-base w-5 text-center flex-shrink-0">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
          {!collapsed && (
            <div className="mb-2 px-2">
              <div className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{user?.name}</div>
              <div className="text-xs truncate capitalize" style={{ color: 'var(--text-muted)' }}>{user?.role}</div>
            </div>
          )}
          <div className="flex gap-1">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="btn-secondary flex-1 text-xs py-1.5"
              title={collapsed ? 'Expand' : 'Collapse'}
            >
              {collapsed ? '→' : '←'}
            </button>
            {!collapsed && (
              <button onClick={handleLogout} className="btn-danger text-xs py-1.5 px-2">
                Exit
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
