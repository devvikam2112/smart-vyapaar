'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { EN_STRINGS, loadLocaleStrings, type UIStrings } from '@/lib/i18n/labels';
import type { AnalyticsBreakdown } from '@/lib/triage/engine';
import type {
  ActivityLog,
  CustomBundle,
  DashboardMetrics,
  InventoryItem,
  MerchantProfile,
  NotificationItem,
  SessionUser,
  SupportedLanguage,
  TriageReport,
} from '@/lib/types/domain';

interface SessionCapabilities {
  googleOAuthConfigured: boolean;
  geminiConfigured: boolean;
  firestoreConfigured: boolean;
}

interface WorkspaceState {
  loading: boolean;
  authenticated: boolean;
  user: SessionUser | null;
  capabilities: SessionCapabilities;
  profile: MerchantProfile | null;
  items: InventoryItem[];
  customBundles: CustomBundle[];
  metrics: DashboardMetrics | null;
  analytics: AnalyticsBreakdown | null;
  activities: ActivityLog[];
  notifications: NotificationItem[];
  triage: TriageReport | null;
  language: SupportedLanguage;
  strings: UIStrings;
  hasSecurityPin: boolean;
  pinLocked: boolean;
  setLanguage: (lang: SupportedLanguage) => void;
  setPinStatus: (hasPin: boolean, locked: boolean) => void;
  lockCounter: () => Promise<void>;
  refreshWorkspace: (showSpinner?: boolean) => Promise<void>;
  refreshTriage: (useAi?: boolean) => Promise<TriageReport | null>;
  enterDemoMode: (reset?: boolean) => Promise<boolean>;
  loadSampleData: () => Promise<{ ok: boolean; message: string }>;
  logout: () => Promise<void>;
  dismissAlert: (id: string) => Promise<void>;
}

const LANG_STORAGE_KEY = 'sv_preferred_language';
const WorkspaceContext = createContext<WorkspaceState | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [capabilities, setCapabilities] = useState<SessionCapabilities>({
    googleOAuthConfigured: false,
    geminiConfigured: false,
    firestoreConfigured: false,
  });
  const [profile, setProfile] = useState<MerchantProfile | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [customBundles, setCustomBundles] = useState<CustomBundle[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsBreakdown | null>(null);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [triage, setTriage] = useState<TriageReport | null>(null);
  const [language, setLanguageState] = useState<SupportedLanguage>('en');
  const [strings, setStrings] = useState<UIStrings>(EN_STRINGS);
  const [hasSecurityPin, setHasSecurityPin] = useState(false);
  const [pinLocked, setPinLocked] = useState(false);

  useEffect(() => {
    try {
      document.documentElement.lang = language;
    } catch {
      // Ignore SSR
    }
    let cancelled = false;
    void loadLocaleStrings(language).then((loaded) => {
      if (!cancelled) setStrings(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [language]);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
    void fetch('/api/merchant', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preferredLanguage: lang }),
    }).catch(() => undefined);
  }, []);

  const setPinStatus = useCallback((hasPin: boolean, locked: boolean) => {
    setHasSecurityPin(hasPin);
    setPinLocked(locked);
  }, []);

  const lockCounter = useCallback(async () => {
    setPinLocked(true);
    await fetch('/api/auth/pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'lock' }),
    }).catch(() => undefined);
  }, []);

  const refreshTriage = useCallback(async (useAi = false): Promise<TriageReport | null> => {
    try {
      const res = await fetch('/api/intelligence', {
        method: useAi ? 'POST' : 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { report: TriageReport };
      setTriage(data.report);
      return data.report;
    } catch {
      return null;
    }
  }, []);

  const refreshWorkspace = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const sessionRes = await fetch('/api/auth/session', { cache: 'no-store' });
      const sessionData = (await sessionRes.json()) as {
        authenticated: boolean;
        user: SessionUser | null;
        capabilities: SessionCapabilities;
      };

      setCapabilities(sessionData.capabilities);
      setAuthenticated(sessionData.authenticated);
      setUser(sessionData.user);

      if (!sessionData.authenticated) {
        setProfile(null);
        setItems([]);
        setCustomBundles([]);
        setMetrics(null);
        setAnalytics(null);
        setActivities([]);
        setNotifications([]);
        setTriage(null);
        setHasSecurityPin(false);
        setPinLocked(false);
        return;
      }

      const invRes = await fetch('/api/inventory', { cache: 'no-store' });
      if (invRes.ok) {
        const inv = (await invRes.json()) as {
          profile: MerchantProfile;
          items: InventoryItem[];
          customBundles?: CustomBundle[];
          metrics: DashboardMetrics;
          analytics: AnalyticsBreakdown;
          activities: ActivityLog[];
          notifications: NotificationItem[];
          triage?: TriageReport;
          hasSecurityPin?: boolean;
          pinLocked?: boolean;
        };
        setProfile(inv.profile);
        setItems(inv.items);
        setCustomBundles(inv.customBundles ?? []);
        setMetrics(inv.metrics);
        setAnalytics(inv.analytics);
        setActivities(inv.activities);
        setNotifications(inv.notifications);
        if (inv.triage) setTriage(inv.triage);
        setHasSecurityPin(Boolean(inv.hasSecurityPin));
        setPinLocked(Boolean(inv.pinLocked));

        try {
          const localLang = window.localStorage.getItem(LANG_STORAGE_KEY);
          if (!localLang && inv.profile?.preferredLanguage) {
            setLanguageState(inv.profile.preferredLanguage);
          }
        } catch {
          if (inv.profile?.preferredLanguage) {
            setLanguageState(inv.profile.preferredLanguage);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => {
      try {
        const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
        if (saved === 'en' || saved === 'hi' || saved === 'mr') {
          setLanguageState(saved);
        }
      } catch {
        // Ignore storage errors
      }
      void refreshWorkspace();
    });
  }, [refreshWorkspace]);

  const enterDemoMode = useCallback(
    async (reset = false) => {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset }),
      });
      if (!res.ok) return false;
      await refreshWorkspace();
      return true;
    },
    [refreshWorkspace]
  );

  const loadSampleData = useCallback(async () => {
    try {
      const res = await fetch('/api/inventory/sample', { method: 'POST' });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        return { ok: false, message: data.error || 'Could not load sample products.' };
      }
      await refreshWorkspace(false);
      return { ok: true, message: data.message || 'Sample products loaded.' };
    } catch {
      return { ok: false, message: 'Network error while loading sample products.' };
    }
  }, [refreshWorkspace]);

  const logout = useCallback(async () => {
    await fetch('/api/auth/session', { method: 'DELETE' });
    await refreshWorkspace();
  }, [refreshWorkspace]);

  const dismissAlert = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await fetch('/api/merchant', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dismissNotificationId: id }),
    });
  }, []);

  const value = useMemo<WorkspaceState>(
    () => ({
      loading,
      authenticated,
      user,
      capabilities,
      profile,
      items,
      customBundles,
      metrics,
      analytics,
      activities,
      notifications,
      triage,
      language,
      strings,
      hasSecurityPin,
      pinLocked,
      setLanguage,
      setPinStatus,
      lockCounter,
      refreshWorkspace,
      refreshTriage,
      enterDemoMode,
      loadSampleData,
      logout,
      dismissAlert,
    }),
    [
      loading,
      authenticated,
      user,
      capabilities,
      profile,
      items,
      customBundles,
      metrics,
      analytics,
      activities,
      notifications,
      triage,
      language,
      strings,
      hasSecurityPin,
      pinLocked,
      setLanguage,
      setPinStatus,
      lockCounter,
      refreshWorkspace,
      refreshTriage,
      enterDemoMode,
      loadSampleData,
      logout,
      dismissAlert,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider.');
  }
  return ctx;
}
