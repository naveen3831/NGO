import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Info,
  Image as ImageIcon,
  UserPlus,
  LayoutDashboard,
  LogOut,
  LogIn,
  ChevronRight,
} from 'lucide-react';

const More = () => {
  const { user, isAdmin, isVolunteer, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const dashboardPath = isAdmin ? '/admin' : isVolunteer ? '/volunteer' : '/member';

  const menuItems = [
    {
      label: 'About Us',
      desc: 'Mission, vision & NGO heritage',
      icon: Info,
      onClick: () => navigate('/about'),
    },
    {
      label: 'Photo Gallery',
      desc: 'Cleanups & plantation archive',
      icon: ImageIcon,
      onClick: () => navigate('/initiatives?tab=gallery'),
    },
    {
      label: 'Join Us',
      desc: 'Become a volunteer or member',
      icon: UserPlus,
      onClick: () => navigate('/register/volunteer'),
    },
    ...(user
      ? [
          {
            label: 'My Dashboard',
            desc: 'View your profile & activity',
            icon: LayoutDashboard,
            onClick: () => navigate(dashboardPath),
          },
          {
            label: 'Log Out',
            desc: 'Sign out of your account',
            icon: LogOut,
            isDanger: true,
            onClick: handleLogout,
          },
        ]
      : [
          {
            label: 'Login',
            desc: 'Member, volunteer & admin portal',
            icon: LogIn,
            onClick: () => navigate('/login'),
          },
        ]),
  ];

  return (
    <div style={{ minHeight: '72vh', background: '#f8fafc', padding: '1.35rem 1rem 5.5rem' }}>
      <div style={{ maxWidth: '520px', margin: '0 auto' }}>
        <div style={{ marginBottom: '1rem' }}>
          <h2 style={{ margin: '0 0 0.2rem', color: '#0f172a', fontSize: '1.3rem', fontWeight: 800 }}>
            More
          </h2>
          <p style={{ margin: 0, color: '#64748b', fontSize: '0.84rem' }}>
            Explore organization details and account options.
          </p>
        </div>

        <div
          style={{
            background: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
            overflow: 'hidden',
          }}
        >
          {menuItems.map((item, idx, arr) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                style={{
                  width: '100%',
                  background: '#ffffff',
                  border: 'none',
                  borderBottom: idx < arr.length - 1 ? '1px solid #f1f5f9' : 'none',
                  padding: '0.9rem 1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.85rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      background: item.isDanger ? '#fef2f2' : '#ecfdf5',
                      color: item.isDanger ? '#dc2626' : '#047857',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.94rem',
                        fontWeight: 700,
                        color: item.isDanger ? '#dc2626' : '#0f172a',
                        lineHeight: 1.25,
                      }}
                    >
                      {item.label}
                    </div>
                    <div
                      style={{
                        fontSize: '0.77rem',
                        color: '#64748b',
                        marginTop: '2px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.desc}
                    </div>
                  </div>
                </div>
                <ChevronRight
                  size={16}
                  color={item.isDanger ? '#dc2626' : '#94a3b8'}
                  style={{ flexShrink: 0 }}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default More;
