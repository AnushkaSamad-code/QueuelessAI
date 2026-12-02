import React, { useState } from 'react';
import {
  Activity,
  ClipboardCheck,
  Cpu,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorCheck,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

const NAV_SECTIONS = [
  {
    heading: 'OPERATIONS',
    items: [
      {
        id: 'operations',
        label: 'Operations Overview',
        icon: LayoutDashboard,
        roles: ['ADMIN'],
      },
      {
        id: 'reception',
        label: 'Reception Desk',
        icon: ClipboardCheck,
        roles: ['RECEPTIONIST', 'ADMIN'],
      },
      {
        id: 'wing-console',
        label: 'Wing Console',
        icon: MonitorCheck,
        roles: ['LAB_TECH', 'ADMIN'],
      },
    ],
  },
  {
    heading: 'ACADEMIC LAB',
    items: [
      {
        id: 'ai-search',
        label: 'AI Search Lab',
        icon: Cpu,
        roles: ['ADMIN'],
      },
    ],
  },
  {
    heading: 'MANAGEMENT',
    items: [
      {
        id: 'ds-admin',
        label: 'DS & Admin Lab',
        icon: Database,
        roles: ['ADMIN'],
      },
    ],
  },
];

const ROLE_LABELS = {
  RECEPTIONIST: 'Receptionist',
  LAB_TECH: 'Lab Technician',
  ADMIN: 'Admin / Evaluator',
};

const TAB_TITLE_MAP = {
  operations: 'Operations Overview',
  reception: 'Reception Desk',
  'wing-console': 'Wing Console',
  'ai-search': 'AI Search Lab',
  'ds-admin': 'DS & Admin Lab',
};

export default function Sidebar({
  userRole,
  userLabel,
  userEmail,
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  onLogout,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useBodyScrollLock(mobileMenuOpen);

  const visibleSections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(userRole)),
  })).filter((section) => section.items.length > 0);

  const activeScreenTitle = TAB_TITLE_MAP[activeTab] || 'Workspace';

  const handleMobileSelect = (tabId) => {
    onSelectTab(tabId);
    setMobileMenuOpen(false);
  };

  const handleMobileLogout = () => {
    setMobileMenuOpen(false);
    onLogout();
  };

  return (
    <>
      {/* Mobile Sticky Top Bar (< 768px) */}
      <header className="md:hidden sticky top-0 z-40 w-full max-w-none rounded-none bg-white/95 backdrop-blur-md border-b border-slate-200 text-[#172B4D] px-4 h-14 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#172B4D] text-[#EAE4F8] flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex items-center gap-2">
            <span className="font-semibold text-sm text-[#172B4D] shrink-0">
              QueueLess AI
            </span>
            <span className="text-slate-400 text-xs">·</span>
            <span className="text-xs font-medium text-slate-600 truncate">
              {activeScreenTitle}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="p-2 rounded-lg text-[#172B4D] active:bg-[#EAE4F8] transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Drawer Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`md:hidden fixed inset-0 z-40 bg-[#172B4D]/50 transition-opacity duration-300 ${
          mobileMenuOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Full-Screen Right-to-Left Slide-In Mobile Navigation Drawer */}
      <div
        className={`md:hidden fixed inset-0 z-50 bg-[#172B4D] text-white flex flex-col overflow-y-auto overscroll-contain transform transition-transform duration-300 ease-out ${
          mobileMenuOpen
            ? 'translate-x-0 pointer-events-auto'
            : 'translate-x-full pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileMenuOpen}
        aria-label="Mobile Navigation"
      >
        {/* Overlay Header */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold tracking-tight text-sm text-white">
                QueueLess AI
              </div>
              <div className="text-[11px] text-slate-300">Diagnostic Lab</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="p-2 rounded-xl bg-white/10 text-white active:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Overlay Nav Cards */}
        <nav className="flex-1 px-5 py-6 space-y-6">
          {visibleSections.map((section) => (
            <div key={section.heading} className="space-y-2.5">
              <div className="px-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                {section.heading}
              </div>
              <div className="space-y-2.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleMobileSelect(item.id)}
                      className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#EAE4F8] text-[#172B4D] font-bold'
                          : 'bg-white/10 text-white font-medium active:bg-white/20'
                      }`}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Overlay Footer */}
        <div className="p-5 border-t border-white/10 space-y-3 shrink-0">
          <div className="px-4 py-3 rounded-2xl bg-white/10 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {userLabel || ROLE_LABELS[userRole] || userRole}
              </div>
              <div className="text-[11px] text-slate-300 font-mono-tabular truncate">
                {userEmail}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#EAE4F8] text-[#172B4D] text-[11px] font-bold shrink-0">
              {userRole}
            </span>
          </div>

          <button
            type="button"
            onClick={handleMobileLogout}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl bg-white/10 text-white text-sm font-semibold active:bg-white/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Desktop Sidebar (>= 768px) */}
      <aside
        className={`hidden md:flex md:h-screen flex-col justify-between bg-[#172B4D] text-white transition-all duration-200 shrink-0 border-r border-[#1E3A63] ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {/* Header */}
        <div
          className={`border-b border-white/10 ${
            collapsed
              ? 'px-3 py-4 flex flex-col items-center gap-3'
              : 'px-4 py-5 flex items-center justify-between gap-2'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-semibold tracking-tight text-sm text-white truncate">
                  QueueLess AI
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  Diagnostic Lab
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-[#F0EDF8] hover:text-[#172B4D] transition-colors cursor-pointer shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
          {visibleSections.map((section) => (
            <div key={section.heading} className="space-y-1.5">
              {!collapsed && (
                <div className="px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  {section.heading}
                </div>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      title={collapsed ? item.label : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                        collapsed ? 'justify-center' : ''
                      } ${
                        isActive
                          ? 'bg-[#EAE4F8] text-[#172B4D] font-bold'
                          : 'text-slate-200 font-medium hover:bg-[#F0EDF8] hover:text-[#172B4D]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer / Role & Logout */}
        <div className="p-3 border-t border-white/10 space-y-2">
          {!collapsed && (
            <div className="px-3 py-2 rounded-xl bg-white/5">
              <div className="text-xs font-semibold text-white truncate">
                {userLabel || ROLE_LABELS[userRole] || userRole}
              </div>
              <div className="text-[11px] text-slate-300 font-mono-tabular truncate">
                {userEmail}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-[#F0EDF8] hover:text-[#172B4D] transition-colors cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
