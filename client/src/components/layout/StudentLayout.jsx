import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Briefcase,
  FileText,
  LayoutDashboard,
  LogOut,
  Map,
  Mic,
} from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import { useConfirm } from '../ui/confirmContext';
import Topbar from './Topbar';
import Sidebar from './Sidebar';

const studentNavItems = [
  { path: '/dashboard', label: 'dashboard', icon: LayoutDashboard },
  { path: '/learning', label: 'learning', icon: BookOpen, matchPrefix: true, dataTour: 'learning' },
  { path: '/scan-resume', label: 'resume', icon: FileText, dataTour: 'scan-resume' },
  { path: '/mock-interview', label: 'mock-interview', icon: Mic, dataTour: 'mock-interview' },
  { path: '/roadmap', label: 'roadmap', icon: Map },
  { path: '/experiences', label: 'experiences', icon: Briefcase },
];

export default function StudentLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Log out of Placement Saathi',
      description: 'You will need to sign in again to access your dashboard and test history.',
      confirmLabel: 'Log out',
      cancelLabel: 'Stay signed in',
      variant: 'danger',
    });
    if (!ok) return;
    logout();
    navigate('/login');
  };

  return (
    <div className="ide-app min-h-screen bg-canvas text-ink flex flex-col">
      <Topbar
        brandPrefix=">_"
        brandName="placement-saathi"
        brandTo="/dashboard"
        navItems={studentNavItems}
        onMenuClick={() => setDrawerOpen(true)}
        menuBreakpoint="lg"
        user={user}
        onLogout={handleLogout}
      />

      <Sidebar
        drawerOnly
        brandPrefix=">_"
        brandName="placement-saathi"
        brandTo="/dashboard"
        subtitle={user?.name || 'student'}
        items={studentNavItems}
        mobileOpen={drawerOpen}
        onCloseMobile={() => setDrawerOpen(false)}
        footer={() => (
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              handleLogout();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-bad/40 font-mono text-xs text-bad hover:bg-bad-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>log out</span>
          </button>
        )}
      />

      <main className="flex-1 min-w-0 pb-20">
        <Outlet />
      </main>
    </div>
  );
}
