import { useCallback, useContext, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Building2,
  LayoutDashboard,
  Menu,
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
  const [navOpen, setNavOpen] = useState(false);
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
    setNavOpen(false);
    window.scrollTo({ top: 0 });
  };

  const refresh = async () => {
    try {
      await store.refresh();
      toast('success', 'Data refreshed from dbo.ComponentsPOC.');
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

  const sidebar = (
    <nav aria-label="Main" className="flex h-full flex-col bg-chrome text-chrome-foreground">
      <div className="px-400 pb-400 pt-500">
        <div className="text-300 font-bold tracking-tight">GE Vernova</div>
        <div className="text-200 opacity-75">Component Intelligence</div>
      </div>
      <ul className="flex-1 space-y-[2px] px-200">
        {NAV.map(({ page: p, label, icon: Icon }) => (
          <li key={p}>
            <button
              type="button"
              onClick={() => go(p)}
              aria-current={page === p ? 'page' : undefined}
              className={cn(
                'flex w-full items-center gap-300 rounded-md px-300 py-200 text-300 font-medium outline-none focus-visible:outline-2 focus-visible:outline-chrome-foreground',
                page === p ? 'bg-chrome-active text-white shadow-[inset_3px_0_0_#8dbf6a]' : 'opacity-80 hover:bg-chrome-active/60 hover:opacity-100'
              )}
            >
              <Icon className="icon-size-200" />
              {label}
            </button>
          </li>
        ))}
      </ul>
      <div className="m-300 rounded-md border border-chrome-active px-300 py-200 text-100 opacity-80">
        Proof of Concept · Synthetic Data
      </div>
    </nav>
  );

  return (
    <ToastContext.Provider value={toast}>
      <div className="min-h-full bg-background lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-screen lg:block">{sidebar}</aside>
        {navOpen ? (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div className="w-[248px]">{sidebar}</div>
            <button type="button" className="flex-1 bg-chrome/40" aria-label="Close menu" onClick={() => setNavOpen(false)} />
          </div>
        ) : null}

        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b border-border bg-card">
            <div className="flex items-center gap-300 px-400 py-200 lg:px-600">
              <button type="button" className="rounded-md p-200 hover:bg-hover lg:hidden" onClick={() => setNavOpen(true)} aria-label="Open menu">
                <Menu className="icon-size-300" />
              </button>
              <div className="min-w-0">
                <div className="truncate text-300 font-semibold">
                  GE Vernova <span className="font-normal text-muted-foreground">|</span> Component Intelligence
                </div>
                <div className="hidden truncate text-100 text-muted-foreground sm:block">Global Procurement &amp; Supply Risk Management</div>
              </div>
              <form
                className="relative ml-auto hidden w-full max-w-[320px] md:block"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  go('components', query.trim() ? { search: query.trim() } : {});
                }}
              >
                <Search className="pointer-events-none absolute left-200 top-1/2 icon-size-200 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search components…"
                  aria-label="Global search"
                  className="w-full rounded-md border border-input bg-secondary py-[6px] pl-700 pr-200 text-200 outline-none focus:border-ring focus:bg-card"
                />
              </form>
              <span className="ml-auto hidden whitespace-nowrap rounded-sm border border-warn px-200 py-[2px] text-100 font-semibold text-warn sm:inline md:ml-0">
                POC · Synthetic Data
              </span>
              <Button variant="ghost" onClick={refresh} disabled={store.refreshing} aria-label="Refresh data" className="ml-auto sm:ml-0">
                <RefreshCw className={cn('icon-size-200', store.refreshing && 'animate-spin')} />
              </Button>
              <div className="flex items-center gap-200" title={user || 'Signed-in user'}>
                <span className="flex size-[30px] items-center justify-center rounded-full bg-primary text-100 font-bold text-primary-foreground" aria-hidden="true">
                  {initials}
                </span>
                <span className="hidden max-w-[200px] truncate text-200 xl:inline">{user || 'Signed in'}</span>
              </div>
            </div>
          </header>

          <main className="px-400 pb-800 pt-500 lg:px-600">
            <div className="mb-400">
              <h1 className="text-[length:var(--text-600)] font-semibold leading-tight">{current.label}</h1>
              <p className="text-200 text-muted-foreground">
                {store.status === 'ready'
                  ? `${store.items.length} components · live from dbo.ComponentsPOC${store.lastLoaded ? ` · refreshed ${store.lastLoaded.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}` : ''}`
                  : store.status === 'loading'
                    ? 'Loading from dbo.ComponentsPOC…'
                    : 'Fabric SQL is unreachable'}
              </p>
            </div>

            {store.status === 'loading' ? (
              <div className="space-y-300" aria-busy="true" aria-label="Loading">
                <div className="grid grid-cols-2 gap-300 md:grid-cols-3 xl:grid-cols-6">
                  {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-[84px] animate-pulse rounded-lg bg-muted" />)}
                </div>
                <div className="h-[280px] animate-pulse rounded-lg bg-muted" />
              </div>
            ) : store.status === 'error' ? (
              <div role="alert" className="rounded-lg border border-destructive bg-crit-soft p-500">
                <h2 className="text-400 font-semibold text-crit">Could not read dbo.ComponentsPOC</h2>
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
                  <div role="alert" className="mb-300 rounded-md border border-warn bg-warn-soft px-300 py-200 text-200">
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
              removed from dbo.ComponentsPOC. This cannot be undone.
            </p>
          </Modal>
        ) : null}

        <ToastHost toasts={toasts} dismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      </div>
    </ToastContext.Provider>
  );
}
