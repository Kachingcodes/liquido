'use client';
import React from 'react';
import Image from 'next/image';
import { assets } from '@/public/assets';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  LogOut,
  ShoppingBag,
  Package,
  MessageSquare,
  HomeIcon,
  StoreIcon,
  Boxes,
  Settings2,
  Inbox,
  ShieldCheck,
} from 'lucide-react';
import { LuLayoutDashboard } from 'react-icons/lu';
import { Quicksand } from 'next/font/google';
import { useAdminAuth } from './context/AdminAuthContext';
import ThemeToggle from '../components/ThemeToggle';

const quick = Quicksand({
  subsets: ['latin'],
  weight: ['600'],
});

const ADMIN_NAV_ITEMS = [
  {
    href: '/admin/dashboard',
    label: 'Dashboard',
    moduleKey: 'dashboard',
    icon: LuLayoutDashboard,
  },
  {
    href: '/admin/products',
    label: 'Products',
    moduleKey: 'products',
    icon: Package,
  },
  {
    href: '/admin/orders',
    label: 'Regular Orders',
    moduleKey: 'orders',
    icon: ShoppingBag,
  },
  {
    href: '/admin/bulkorders',
    label: 'Bulk Orders',
    moduleKey: 'bulk_orders',
    icon: Boxes,
  },
  {
    href: '/admin/messages',
    label: 'Inquiries',
    moduleKey: 'inquiries',
    icon: Inbox,
  },
  {
    href: '/admin/testimonials',
    label: 'Testimonials',
    moduleKey: 'testimonials',
    icon: MessageSquare,
  },
  {
    href: '/admin/configuration',
    label: 'Configuration',
    checks: [
      ['configuration', 'view'],
      ['trusted_adverts', 'view'],
    ],
    icon: Settings2,
  },
  {
    href: '/admin/roles',
    label: 'Roles & Permissions',
    checks: [
      ['roles_permissions', 'view'],
      ['audit_logs', 'view'],
    ],
    icon: ShieldCheck,
  },
];

const AdminSidebar = ({ onSelect }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isSuperAdmin, role, loading, can, canAny } = useAdminAuth();

  async function handleLogout() {
    try {
      await fetch('/api/sessionLogout', {
        method: 'POST',
      });

      localStorage.removeItem('adminEmail');

      router.refresh();
      router.replace('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }

  const visibleNavItems = loading
    ? []
    : ADMIN_NAV_ITEMS.filter((item) =>
        item.checks ? canAny(item.checks) : can(item.moduleKey, 'view')
      );

  const roleBadgeLabel = isSuperAdmin
    ? 'Super Admin'
    : role?.name
      ? role.isActive
        ? role.name
        : `${role.name} (Inactive)`
      : 'Unassigned';

  return (
    <aside className="h-dvh w-full bg-[#1C4672] flex flex-col">
      <div className="flex flex-col flex-1 min-h-0">
        <div className="relative w-28 h-auto py-3 mx-auto shrink-0">
          <Image src={assets.logo} alt="logo" className="object-contain" priority />
        </div>

        <div className="px-5 py-3 border-b border-blue-400 shrink-0">
          <div className={`${quick.className} text-white text-lg font-semibold`}>
            {isSuperAdmin ? 'Super Admin' : 'Liquido Admin'}
          </div>
          {!loading && user && (
            <div className="mt-1 flex items-center gap-1.5">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/15 text-blue-100 border border-white/20 truncate max-w-full">
                {roleBadgeLabel}
              </span>
            </div>
          )}
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-3 py-3 space-y-1 text-white">
          {loading ? (
            <div className="space-y-2 px-2 py-1">
              <div className="h-8 rounded-lg bg-white/10 animate-pulse" />
              <div className="h-8 rounded-lg bg-white/10 animate-pulse" />
              <div className="h-8 rounded-lg bg-white/10 animate-pulse" />
            </div>
          ) : (
            visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block px-2 py-2 rounded-lg transition ${
                    isActive ? 'bg-[#4C86C4] font-semibold' : 'hover:bg-[#4C86C4]'
                  }`}
                  onClick={onSelect}
                >
                  <div className="flex items-center gap-2">
                    <Icon size={16} /> {item.label}
                  </div>
                </Link>
              );
            })
          )}

          <div className="pt-2 mt-2 border-t border-blue-400/40 space-y-2">
            <Link
              href="/"
              className="block px-2 py-2 rounded-lg hover:bg-[#4C86C4] transition"
            >
              <div className="flex items-center gap-2">
                <HomeIcon size={16} /> Home
              </div>
            </Link>

            <Link
              href="/liquidostores"
              className="block px-2 py-2 rounded-lg hover:bg-[#4C86C4] transition"
            >
              <div className="flex items-center gap-2">
                <StoreIcon size={16} /> Liquido Stores
              </div>
            </Link>
          </div>
        </nav>
      </div>

      <div className="mx-4 mb-5 space-y-2.5 pt-2 shrink-0">
        <ThemeToggle
          variant="sidebar"
          showLabel
          className="w-full justify-center py-2.5 rounded-xl"
        />

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-white text-[#1C4672] px-4 py-3 rounded-xl hover:bg-blue-50 transition font-medium"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
