import { useCallback, useContext, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Building2,
  LayoutDashboard,
  RefreshCw,
  Search,
  Settings,
} from 'lucide-react';

import { AuthContext } from '@/hooks/auth.context';
import { useTheme } from '@/hooks/theme.context';
import { cn } from '@/lib/utils';
import type { Component, ComponentInput } from '@/services/components.service';
import { ComponentPanel, type PanelMode } from './gv/ComponentPanel';
import { ComponentsPage } from './gv/ComponentsPage';
import { Analytics, Dashboard } from './gv/Insights';
import type { ComponentFilters, Page } from './gv/nav';
import { RisksPage, SettingsPage, SuppliersPage } from './gv/Pages';
import { ToastContext, type Toast } from './gv/toast';
import { Button, Modal, ToastHost } from './gv/ui';
import { useComponents } from './gv/useComponents';

const NAV: { page: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'components', label: 'Components', icon: Boxes },
  { page: 'suppliers', label: 'Suppliers', icon: Building2 },
  { page: 'risks', label: 'Supply Risks', icon: AlertTriangle },
  { page: 'analytics', label: 'Analytics', icon: BarChart3 },
  { page: 'settings', label: 'Settings', icon: Settings },
];

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function ComponentsApp() {
  const store = useComponents();
  const { isDark, toggleTheme } = useTheme();
  const auth = useContext(AuthContext);
  const user = auth?.session?.user?.email ?? '';

  const [page, setPage] = useState<Page>('dashboard');
  const [filters, setFilters] = useState<ComponentFilters>({});
  const [filterKey, setFilterKey] = useState(0);
  const [query, setQuery] = useState('');
  const [panel, setPanel] = useState<PanelMode | null>(null);
  const [confirm, setConfirm] = useState<Component | null>(null);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextToast = useRef(1);

  const toast = useCallback((kind: Toast['kind'], text: string) => {
    const id = nextToast.current++;
    setToasts((t) => [...t, { id, kind, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 9000 : 4000);
  }, []);

  const go = (p: Page, f?: ComponentFilters) => {
    if (p === 'components') {
      setFilters(f ?? {});
      setFilterKey((k) => k + 1);
    }
    setPage(p);
    window.scrollTo({ top: 0 });
  };

  const refresh = async () => {
    try {
      await store.refresh();
      toast('success', 'Data refreshed from dbo.Components.');
    } catch (e) {
      toast('error', `Refresh failed: ${errorText(e)}`);
    }
  };

  const save = async (input: ComponentInput, id?: number) => {
    setBusy(true);
    try {
      if (id === undefined) {
        const created = await store.create(input);
        toast('success', `Component ${created.partNumber} created (ComponentID ${created.componentId}).`);
      } else {
        await store.update(id, input);
        toast('success', `Component ${input.partNumber} saved to SQL.`);
      }
      return true;
    } catch (e) {
      toast('error', `${id === undefined ? 'Create' : 'Update'} failed: ${errorText(e)}`);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await store.remove(confirm.componentId);
      toast('success', `Component ${confirm.partNumber} deleted.`);
      if (panel && panel.kind !== 'create' && panel.component.componentId === confirm.componentId) setPanel(null);
      setConfirm(null);
    } catch (e) {
      toast('error', `Delete failed: ${errorText(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const view = (c: Component) => setPanel({ kind: 'view', component: c });
  const current = NAV.find((n) => n.page === page)!;
  const initials = user
    ? user.split('@')[0].split(/[._-]/).map((p) => p[0]?.toUpperCase()).join('').slice(0, 2)
    : '?';

  return (
    <ToastContext.Provider value={toast}>
      <div className="min-h-full bg-background lg:grid lg:grid-cols-[58px_minmax(0,1fr)]">
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex h-[56px] items-center justify-around bg-chrome px-200 lg:sticky lg:inset-auto lg:top-0 lg:h-screen lg:flex-col lg:justify-start lg:gap-100 lg:px-0 lg:pt-500">
          <span className="mb-400 hidden size-[28px] items-end justify-center gap-[3px] lg:flex" aria-hidden="true">
            <i className="block h-[10px] w-[5px] bg-white" /><i className="block h-[18px] w-[5px] bg-white" /><i className="block h-[26px] w-[5px] bg-white" /><i className="block h-[14px] w-[5px] bg-white" />
          </span>
          {NAV.map(({ page: p, label, icon: Icon }) => (
            <button
              key={p}
              type="button"
              onClick={() => go(p)}
              aria-label={label}
              aria-current={page === p ? 'page' : undefined}
              title={label}
              className={cn(
                'group relative grid size-[40px] place-items-center rounded-[8px] text-chrome-foreground outline-none transition-colors hover:bg-chrome-active focus-visible:outline-2 focus-visible:outline-white',
                page === p && 'bg-white text-chrome'
              )}
            >
              <Icon className="icon-size-300" />
              <span className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-[3px] bg-foreground px-200 py-100 text-100 text-background opacity-0 shadow-[var(--shadow-lift)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 lg:block">
                {label}
              </span>
            </button>
          ))}
        </nav>

        <div className="min-w-0 pb-[56px] lg:pb-0">
          <header className="sticky top-0 z-30 bg-[#6e9bb0] text-white">
            <div className="flex flex-wrap items-center gap-x-500 gap-y-200 px-400 py-300 lg:min-h-[84px] lg:px-600">
              <div className="min-w-0">
                <div className="text-100 uppercase tracking-[0.16em] text-white/80">GE Vernova · Global Procurement &amp; Supply Risk</div>
                <div className="font-heading text-[length:var(--text-hero-900)] font-light leading-[1.2] tracking-[-0.01em] lg:text-[length:44px]">
                  Component Intelligence
                </div>
              </div>
              <h1 className="rounded-full bg-white/20 px-300 py-100 font-heading text-200 font-semibold">{current.label}</h1>
              <form
                className="relative ml-auto hidden w-full max-w-[260px] md:block"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  go('components', query.trim() ? { search: query.trim() } : {});
                }}
              >
                <Search className="pointer-events-none absolute left-200 top-1/2 icon-size-200 -translate-y-1/2 text-white/80" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search a component…"
                  aria-label="Global search"
                  className="w-full rounded-[3px] border-0 bg-white/20 py-200 pl-700 pr-200 text-200 text-white outline-none placeholder:text-white/70 focus:bg-white/30"
                />
              </form>
              <Button variant="ghost" onClick={refresh} disabled={store.refreshing} aria-label="Refresh data" className="ml-auto text-white hover:bg-white/20 md:ml-0">
                <RefreshCw className={cn('icon-size-200', store.refreshing && 'animate-spin')} />
              </Button>
              <span title={user || 'Signed-in user'} className="grid size-[32px] place-items-center rounded-full border border-white/70 text-100 font-semibold" aria-hidden="true">
                {initials}
              </span>
            </div>
          </header>

          <main className="px-400 pb-800 pt-400 lg:px-600">
            <p className="mb-400 text-200 text-muted-foreground">
              {store.status === 'ready'
                ? `${store.items.length} components · live from dbo.Components${store.lastLoaded ? ` · refreshed ${store.lastLoaded.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}` : ''}`
                : store.status === 'loading'
                  ? 'Loading from dbo.Components…'
                  : 'Fabric SQL is unreachable'}
            </p>

            {store.status === 'loading' ? (
              <div className="space-y-300" aria-busy="true" aria-label="Loading">
                <div className="grid grid-cols-2 gap-300 md:grid-cols-3 xl:grid-cols-6">
                  {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-[84px] ink-pulse rounded-[3px] bg-card" />)}
                </div>
                <div className="h-[280px] ink-pulse rounded-[3px] bg-card" />
              </div>
            ) : store.status === 'error' ? (
              <div role="alert" className="rounded-[12px] border-l-4 border-destructive bg-crit-soft p-500">
                <h2 className="font-heading text-500 font-normal text-crit">Could not read dbo.Components</h2>
                <p className="mt-100 break-words text-300">{store.error}</p>
                <p className="mt-200 text-200 text-muted-foreground">
                  No data is shown instead: Fabric SQL is the single source of truth. Check that the connector is added
                  (<code className="font-monospace">rayfin connector add … --name components</code>) and that your account can read the table, then retry.
                </p>
                <Button variant="primary" className="mt-300" onClick={refresh}>Retry</Button>
              </div>
            ) : (
              <>
                {store.error ? (
                  <div role="alert" className="mb-300 rounded-[6px] border-l-4 border-warn bg-warn-soft px-300 py-200 text-200">
                    Last refresh failed: {store.error}. The data below is the last version read from SQL.
                  </div>
                ) : null}
                {page === 'dashboard' && <Dashboard items={store.items} go={go} onView={view} />}
                {page === 'components' && (
                  <ComponentsPage
                    key={filterKey}
                    items={store.items}
                    initial={filters}
                    refreshing={store.refreshing}
                    onRefresh={refresh}
                    onAdd={() => setPanel({ kind: 'create' })}
                    onView={view}
                    onEdit={(c) => setPanel({ kind: 'edit', component: c })}
                    onDelete={setConfirm}
                  />
                )}
                {page === 'suppliers' && <SuppliersPage items={store.items} onView={view} />}
                {page === 'risks' && <RisksPage items={store.items} onView={view} />}
                {page === 'analytics' && <Analytics items={store.items} go={go} />}
                {page === 'settings' && (
                  <SettingsPage user={user} count={store.items.length} lastLoaded={store.lastLoaded} isDark={isDark} onToggleTheme={toggleTheme} />
                )}
              </>
            )}
          </main>
        </div>

        {panel ? (
          <ComponentPanel
            key={panel.kind === 'create' ? 'create' : `${panel.kind}-${panel.component.componentId}`}
            mode={panel}
            items={store.items}
            saving={busy}
            onClose={() => setPanel(null)}
            onEdit={(c) => setPanel({ kind: 'edit', component: c })}
            onSave={save}
          />
        ) : null}

        {confirm ? (
          <Modal
            title="Delete this component?"
            onClose={() => !busy && setConfirm(null)}
            footer={
              <>
                <Button onClick={() => setConfirm(null)} disabled={busy}>Cancel</Button>
                <Button variant="danger" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Delete permanently'}</Button>
              </>
            }
          >
            <p>
              <strong className="font-monospace text-foreground">{confirm.partNumber}</strong> (ComponentID {confirm.componentId}) will be
              removed from dbo.Components. This cannot be undone.
            </p>
          </Modal>
        ) : null}

        <ToastHost toasts={toasts} dismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      </div>
    </ToastContext.Provider>
  );
}
