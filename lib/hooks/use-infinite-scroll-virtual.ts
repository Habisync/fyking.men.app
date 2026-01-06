"use client";

import { useState, useCallback, useRef, useEffect } from "react";

export interface InfiniteScrollOptions<T> {
  fetchData: (page: number, pageSize: number) => Promise<{ items: T[]; hasMore: boolean }>;
  pageSize?: number;
  threshold?: number;
  initialData?: T[];
}

export interface InfiniteScrollResult<T> {
  items: T[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
  reset: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
}

export function useInfiniteScrollVirtual<T>(
  options: InfiniteScrollOptions<T>
): InfiniteScrollResult<T> {
  const { fetchData, pageSize = 20, threshold = 100, initialData = [] } = options;

  const [items, setItems] = useState<T[]>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const result = await fetchData(page + 1, pageSize);
      setItems((prev) => [...prev, ...result.items]);
      setHasMore(result.hasMore);
      setPage((prev) => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load more items");
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [fetchData, page, pageSize, hasMore]);

  const refresh = useCallback(async () => {
    setItems([]);
    setPage(0);
    setHasMore(true);
    setError(null);

    loadingRef.current = true;
    setLoading(true);

    try {
      const result = await fetchData(1, pageSize);
      setItems(result.items);
      setHasMore(result.hasMore);
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh");
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [fetchData, pageSize]);

  const reset = useCallback(() => {
    setItems(initialData);
    setPage(0);
    setHasMore(true);
    setError(null);
    setLoading(false);
    loadingRef.current = false;
  }, [initialData]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingRef.current) {
          loadMore();
        }
      },
      {
        root: containerRef.current,
        rootMargin: `${threshold}px`,
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore, hasMore, threshold]);

  // Initial load
  useEffect(() => {
    if (items.length === 0 && initialData.length === 0) {
      refresh();
    }
  }, []);

  return {
    items,
    loading,
    error,
    hasMore,
    loadMore,
    refresh,
    reset,
    containerRef,
    sentinelRef,
  };
}
