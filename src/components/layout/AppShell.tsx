'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  Boxes,
  CheckCircle2,
  FlaskConical,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  RotateCcw,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { OFFICIAL_TAGLINE, SmartVyapaarLogo } from '@/components/brand/SmartVyapaarLogo';
import { VyapaarAssistant } from '@/components/chat/VyapaarAssistant';
import { PinLockOverlay } from '@/components/layout/PinLockOverlay';
import { Badge } from '@/components/ui/Badge';
import { useFocusTrap } from '@/components/ui/useFocusTrap';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import { LANGUAGE_META } from '@/lib/i18n/labels';
import { localizeNotification, localizeSeverity } from '@/lib/i18n/localizeRuntime';
import type { SupportedLanguage } from '@/lib/types/domain';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const mobileDrawerRef = useRef<HTMLDivElement>(null);
  const {
    loading,
    authenticated,
    user,
    profile,
    notifications,
    language,
    strings,
    hasSecurityPin,
    pinLocked,
    setPinStatus,
    lockCounter,
    setLanguage,
    enterDemoMode,
    refreshWorkspace,
    logout,
    dismissAlert,
  } = useWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  useFocusTrap(mobileMenuOpen, mobileDrawerRef, () => setMobileMenuOpen(false));

  useEffect(() => {
    if (!authenticated && !loading) {
      void refreshWorkspace(false);
    }
  }, [pathname, authenticated, loading, refreshWorkspace]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setAlertsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems = [
    { href: '/dashboard', label: strings.navDashboard, icon: LayoutDashboard },
    { href: '/inventory', label: strings.navInventory, icon: Boxes },
    { href: '/intelligence', label: strings.navIntelligence, icon: Sparkles },
    { href: '/promos', label: strings.navPromos, icon: Megaphone },
    { href: '/analytics', label: strings.navAnalytics, icon: BarChart3 },
    { href: '/settings', label: strings.navSettings, icon: Settings },
  ] as const;

  if (loading) {
    return (
      <main id="main-content" className="min-h-screen flex items-center justify-center bg-[#EEF2F6]">
        <div className="text-center space-y-3" role="status" aria-live="polite">
          <SmartVyapaarLogo size="lg" showTagline />
          <p className="text-base text-slate-700 font-medium">Loading your store workspace...</p>
        </div>
      </main>
    );
  }

  if (!authenticated || !user) {
    return (
      <main id="main-content" className="min-h-screen flex items-center justify-center bg-[#EEF2F6] px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 text-center space-y-6">
          <div className="flex justify-center">
            <SmartVyapaarLogo size="lg" showTagline />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#0B2545]">Open Your Store Workspace</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sign in to manage your private store records, or launch the pre-loaded Demo Store
              immediately.
            </p>
          </div>
          <div className="space-y-3">
            {demoError && (
              <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm font-medium text-red-800">
                {demoError}
              </p>
            )}
            <Link
              href="/login"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-4 py-3 text-sm font-semibold text-white hover:bg-[#06172E] transition"
            >
              Sign In / Register Store
            </Link>
            <a
              href="/api/auth/google"
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 transition"
            >
              Continue with Google
            </a>
            <button
              type="button"
              disabled={demoLoading}
              onClick={async () => {
                setDemoLoading(true);
                setDemoError(null);
                const ok = await enterDemoMode(false);
                setDemoLoading(false);
                if (!ok) setDemoError('Could not launch demo workspace. Please try again.');
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-semibold text-white hover:bg-[#166534] transition disabled:opacity-60"
            >
              <FlaskConical className="w-4 h-4" aria-hidden="true" />
              {demoLoading ? 'Launching Demo...' : 'Explore Demo Store'}
            </button>
            <Link
              href="/"
              className="block text-sm font-medium text-slate-600 hover:text-[#0B2545] pt-2"
            >
              Back to SmartVyapaar Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#EEF2F6] text-slate-900">
      {/* Desktop Deep Navy Left Sidebar */}
      <aside
        aria-label="Primary Sidebar"
        className="hidden lg:flex lg:w-64 xl:w-72 lg:flex-col bg-[#0B2545] text-white shrink-0 no-print"
      >
        <div className="p-5 border-b border-white/10">
          <Link href="/" className="block rounded-lg">
            <SmartVyapaarLogo size="md" inverted showTagline />
          </Link>
        </div>

        <nav aria-label="Main Navigation" className="flex-1 px-3.5 py-5 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-semibold transition ${
                  active
                    ? 'bg-[#15803D] text-white shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 m-3.5 rounded-xl bg-white/10 border border-white/15 space-y-1.5">
          <p className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
            {strings.activeStore}
          </p>
          <p className="text-sm font-bold text-white truncate">
            {profile?.businessName || 'SmartVyapaar Store'}
          </p>
          <p className="text-xs text-slate-200 truncate">{profile?.shopLocation}</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div
            ref={mobileDrawerRef}
            tabIndex={-1}
            className="relative w-72 max-w-[85vw] bg-[#0B2545] text-white flex flex-col h-full shadow-2xl"
          >
            <div className="p-4 flex items-center justify-between border-b border-white/10">
              <SmartVyapaarLogo size="sm" inverted />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-200 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold ${
                      active ? 'bg-[#15803D] text-white' : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {user.mode === 'demo' && (
          <div
            role="region"
            aria-label="Demo Sandbox Banner"
            className="bg-emerald-950 text-emerald-50 px-5 py-2.5 text-sm flex flex-wrap items-center justify-between gap-2 no-print"
          >
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{strings.demoNotice}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void enterDemoMode(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {strings.resetDemo}
              </button>
              <Link
                href="/login"
                className="inline-flex items-center rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition"
              >
                {strings.signInRegister}
              </Link>
            </div>
          </div>
        )}

        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-7 py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3 no-print">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden sm:block text-sm font-semibold text-[#15803D] truncate">
                {OFFICIAL_TAGLINE}
              </p>
              <p className="text-sm sm:text-base font-bold text-[#0B2545] truncate">
                {profile?.businessName || 'SmartVyapaar'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3.5">
            <div
              role="group"
              aria-label="Preferred Language"
              className="inline-flex rounded-xl border border-slate-300 bg-slate-50 p-1"
            >
              {(['en', 'hi', 'mr'] as SupportedLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  aria-pressed={language === lang}
                  className={`px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-bold rounded-lg transition ${
                    language === lang
                      ? 'bg-[#0B2545] text-white shadow-sm'
                      : 'text-slate-700 hover:text-[#0B2545]'
                  }`}
                >
                  {LANGUAGE_META[lang].nativeLabel}
                </button>
              ))}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((o) => !o)}
                aria-label={`Alert center, ${unreadCount} unread alerts`}
                aria-expanded={alertsOpen}
                className="relative p-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center px-1">
                    {unreadCount}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div
                  role="region"
                  aria-label="Alert and Notification Center"
                  className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-[#0B2545] text-white">
                    <span className="text-sm font-bold">{strings.alertCenterTitle}</span>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      aria-label="Close alerts"
                      className="p-1 rounded hover:bg-white/10"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-sm text-slate-600 text-center">{strings.noActiveAlerts}</p>
                    ) : (
                      notifications.slice(0, 8).map((alert) => {
                        const localized = localizeNotification(alert, language);
                        return (
                          <div
                            key={alert.id}
                            className={`p-3.5 text-sm space-y-1.5 ${
                              alert.read ? 'bg-slate-50/70 opacity-75' : 'bg-white'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-slate-900">{localized.title}</p>
                              <Badge
                                tone={
                                  alert.severity === 'critical'
                                    ? 'critical'
                                    : alert.severity === 'warning'
                                      ? 'warning'
                                      : alert.severity === 'success'
                                        ? 'emerald'
                                        : 'info'
                                }
                              >
                                {localizeSeverity(alert.severity, language)}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-600">{localized.message}</p>
                            <div className="flex items-center justify-between pt-1">
                              {alert.actionHref ? (
                                <Link
                                  href={alert.actionHref}
                                  onClick={() => setAlertsOpen(false)}
                                  className="text-xs font-semibold text-[#15803D] hover:underline"
                                >
                                  {strings.takeActionArrow}
                                </Link>
                              ) : (
                                <span />
                              )}
                              {!alert.read && (
                                <button
                                  type="button"
                                  onClick={() => void dismissAlert(alert.id)}
                                  className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-800"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  {strings.markRead}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="hidden md:block text-right">
                <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                <p className="text-xs text-slate-600">
                  {user.mode === 'google'
                    ? strings.accountGoogle
                    : user.mode === 'local'
                      ? strings.accountLocal
                      : strings.accountDemo}
                </p>
              </div>
              {hasSecurityPin && !pinLocked && (
                <button
                  type="button"
                  onClick={() => void lockCounter()}
                  aria-label="Lock Counter Terminal"
                  title="Lock Counter Terminal"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 transition"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Lock</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  void logout().then(() => router.push('/'));
                }}
                aria-label={strings.signOut}
                title={strings.signOut}
                className="p-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-5 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {hasSecurityPin && pinLocked ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
              Counter terminal is locked. Enter your Security PIN to view store inventory and insights.
            </div>
          ) : (
            children
          )}
        </main>
        {!(hasSecurityPin && pinLocked) && <VyapaarAssistant />}
        {hasSecurityPin && pinLocked && (
          <PinLockOverlay
            businessName={profile?.businessName || 'SmartVyapaar Store'}
            onUnlocked={async () => {
              setPinStatus(true, false);
              await refreshWorkspace(false);
            }}
            onLogout={async () => {
              await logout();
              router.push('/');
            }}
          />
        )}
      </div>
    </div>
  );
}
