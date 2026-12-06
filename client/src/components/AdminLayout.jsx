import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { FilePlus, FileText, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import useAuthStore from '../store/useAuthStore';
import { useConfirm } from './ui/confirmContext';
import Sidebar from './layout/Sidebar';
import Topbar from './layout/Topbar';

const adminMenuItems = [
  { path: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/admin/students', icon: Users, label: 'Students', matchPrefix: true },
  { path: '/admin/manage-tests', icon: FileText, label: 'Manage Tests' },
  { path: '/admin/add-test', icon: FilePlus, label: 'Add Test' },
];

const AdminLayout = () => {
  const { logout, user } = useAuthStore();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Log out of Admin Portal',
      description: 'You will need to sign in again to manage students and mock tests.',
      confirmLabel: 'Log out',
      cancelLabel: 'Cancel',
      variant: 'danger',
    });
    if (!ok) return;
    logout();
    navigate('/login');
  };

  return (
    <div className="ide-app flex h-screen bg-canvas text-ink font-sans overflow-hidden">
      <Sidebar
        brandPrefix=">_"
        brandName="admin-portal"
        brandTo="/admin/dashboard"
        subtitle={`Welcome, ${user?.name || 'Admin'}`}
        items={adminMenuItems}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        footer={({ collapsed: isCollapsed }) => (
          <button
            type="button"
            onClick={handleLogout}
            title={isCollapsed ? 'Logout' : undefined}
            aria-label="Logout"
            className={twMerge(
              'flex items-center gap-3 px-3 py-2.5 w-full rounded-lg border border-bad/40 font-mono text-xs text-bad hover:bg-bad-soft transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              isCollapsed && 'justify-center px-2'
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span>Logout</span>}
          </button>
        )}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar
          showBrand={false}
          onMenuClick={() => setMobileOpen(true)}
          menuBreakpoint="md"
          user={user}
          onLogout={handleLogout}
          leftSlot={
            <span className="font-mono text-xs text-muted truncate">
              <span className="text-accent">&gt;_</span> admin.workspace
            </span>
          }
        />

        <main className="flex-1 overflow-auto bg-canvas p-4 sm:p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
