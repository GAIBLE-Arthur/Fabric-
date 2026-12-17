import { useCallback, useEffect, useRef, useState } from 'react';

import {
  createComponent,
  deleteComponent,
  listComponents,
  updateComponent,
  type Component,
  type ComponentInput,
} from '@/services/components.service';

export type LoadStatus = 'loading' | 'ready' | 'error';

function message(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}

/**
 * Loads dbo.ComponentsPOC and exposes CRUD. Writes are not optimistic:
 * each mutation runs against SQL, then the table is re-read so the screen
 * only ever shows what the database actually holds.
 */
export function useComponents() {
  const [items, setItems] = useState<Component[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const rows = await listComponents();
      if (!alive.current) return;
      setItems(rows);
      setStatus('ready');
      setError(null);
      setLastLoaded(new Date());
    } catch (e) {
      if (!alive.current) return;
      setError(message(e));
      setStatus((s) => (s === 'ready' ? s : 'error'));
      throw e;
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    listComponents().then(
      (rows) => {
        if (!alive.current) return;
        setItems(rows);
        setStatus('ready');
        setLastLoaded(new Date());
      },
      (e: unknown) => {
        if (!alive.current) return;
        setError(message(e));
        setStatus('error');
      }
    );
    return () => {
      alive.current = false;
    };
  }, []);

  const create = useCallback(
    async (input: ComponentInput) => {
      const created = await createComponent(input);
      await refresh().catch(() => undefined);
      return created;
    },
    [refresh]
  );
  const update = useCallback(
    async (id: number, patch: Partial<ComponentInput>) => {
      const saved = await updateComponent(id, patch);
      await refresh().catch(() => undefined);
      return saved;
    },
    [refresh]
  );
  const remove = useCallback(
    async (id: number) => {
      await deleteComponent(id);
      await refresh().catch(() => undefined);
    },
    [refresh]
  );

  return { items, status, error, refreshing, lastLoaded, refresh, create, update, remove };
}

export type ComponentsStore = ReturnType<typeof useComponents>;
