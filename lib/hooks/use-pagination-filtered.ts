"use client";

import { useState, useMemo, useCallback } from "react";

export interface PaginationOptions<T> {
  data: T[];
  pageSize?: number;
  initialPage?: number;
  filterFn?: (item: T, query: string) => boolean;
  sortFn?: (a: T, b: T) => number;
}

export interface PaginationResult<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  goToPage: (page: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  firstPage: () => void;
  lastPage: () => void;
  setPageSize: (size: number) => void;
  setFilter: (query: string) => void;
  setSort: (sortFn: ((a: T, b: T) => number) | null) => void;
  reset: () => void;
  pageSize: number;
  filter: string;
}

export function usePaginationFiltered<T>(options: PaginationOptions<T>): PaginationResult<T> {
  const {
    data,
    pageSize: initialPageSize = 10,
    initialPage = 1,
    filterFn,
    sortFn: initialSortFn,
  } = options;

  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [filter, setFilterState] = useState("");
  const [sortFn, setSortFnState] = useState<((a: T, b: T) => number) | null>(
    () => initialSortFn || null
  );

  const filteredAndSortedData = useMemo(() => {
    let result = [...data];

    // Apply filter
    if (filter && filterFn) {
      result = result.filter((item) => filterFn(item, filter));
    }

    // Apply sort
    if (sortFn) {
      result.sort(sortFn);
    }

    return result;
  }, [data, filter, filterFn, sortFn]);

  const totalItems = filteredAndSortedData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const items = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    const end = start + pageSize;
    return filteredAndSortedData.slice(start, end);
  }, [filteredAndSortedData, validCurrentPage, pageSize]);

  const goToPage = useCallback((page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  }, [totalPages]);

  const nextPage = useCallback(() => {
    goToPage(currentPage + 1);
  }, [currentPage, goToPage]);

  const prevPage = useCallback(() => {
    goToPage(currentPage - 1);
  }, [currentPage, goToPage]);

  const firstPage = useCallback(() => {
    goToPage(1);
  }, [goToPage]);

  const lastPage = useCallback(() => {
    goToPage(totalPages);
  }, [goToPage, totalPages]);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setCurrentPage(1);
  }, []);

  const setFilter = useCallback((query: string) => {
    setFilterState(query);
    setCurrentPage(1);
  }, []);

  const setSort = useCallback((newSortFn: ((a: T, b: T) => number) | null) => {
    setSortFnState(() => newSortFn);
    setCurrentPage(1);
  }, []);

  const reset = useCallback(() => {
    setCurrentPage(initialPage);
    setPageSizeState(initialPageSize);
    setFilterState("");
    setSortFnState(() => initialSortFn || null);
  }, [initialPage, initialPageSize, initialSortFn]);

  return {
    items,
    currentPage: validCurrentPage,
    totalPages,
    totalItems,
    hasNextPage: validCurrentPage < totalPages,
    hasPrevPage: validCurrentPage > 1,
    goToPage,
    nextPage,
    prevPage,
    firstPage,
    lastPage,
    setPageSize,
    setFilter,
    setSort,
    reset,
    pageSize,
    filter,
  };
}
