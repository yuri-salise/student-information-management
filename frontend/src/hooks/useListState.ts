import { useEffect, useState } from 'react';

export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Search, sorting and paging for a server-side list. Any change of filter returns to page 1. */
export function useListState(options: {
  sortBy: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}) {
  const [search, setSearchValue] = useState(options.search ?? '');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [sortBy, setSortBy] = useState(options.sortBy);
  const [sortOrder, setSortOrder] = useState(options.sortOrder ?? 'asc');
  const debouncedSearch = useDebounced(search.trim());

  const resetPage = () => setPage(1);

  return {
    search,
    setSearch: (value: string) => {
      setSearchValue(value);
      resetPage();
    },
    resetPage,
    query: { page, limit, sortBy, sortOrder, search: debouncedSearch || undefined },
    sorting: {
      sortBy,
      sortOrder,
      onSort: (key: string, order: 'asc' | 'desc') => {
        setSortBy(key);
        setSortOrder(order);
        resetPage();
      },
    },
    paging: {
      onPageChange: setPage,
      onLimitChange: (value: number) => {
        setLimit(value);
        resetPage();
      },
    },
  };
}
