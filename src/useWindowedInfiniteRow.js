import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { PageLRU } from "./PageLRU";

export function useWindowedInfiniteRow({
  queryKey,
  queryFn,
  maxPages = 5,
}) {
  const queryClient = useQueryClient();
  const lruRef = useRef(new PageLRU(maxPages));
  const pageCacheRef = useRef(new Map());

  const query = useInfiniteQuery({
    queryKey,
    queryFn,
    getNextPageParam: last => last.nextCursor,
    getPreviousPageParam: first =>
      first?.cursor > 0 ? first.cursor - 1 : null,
  });

  const pages = useMemo(() => query.data?.pages ?? [], [query.data?.pages]);
  const messages = useMemo(() => pages.flatMap(p => p.messages), [pages]);

  useEffect(() => {
    for (const page of pages) {
      pageCacheRef.current.set(page.cursor, page);
    }
  }, [pages]);

  function touchPage(cursor) {
    const evicted = lruRef.current.touch(cursor);

    if (evicted !== null) {
      queryClient.setQueryData(queryKey, old => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.filter(p => p.cursor !== evicted),
          pageParams: old.pageParams.filter(p => p !== evicted),
        };
      });
    }
  }

  function hasPage(cursor) {
    return pages.some(p => p.cursor === cursor);
  }

  function hasCachedPage(cursor) {
    return pageCacheRef.current.has(cursor);
  }

  function insertCachedPage(cursor, position) {
    const cached = pageCacheRef.current.get(cursor);
    if (!cached) return false;

    const existing = queryClient.getQueryData(queryKey);
    if (!existing || existing.pages.some(p => p.cursor === cursor)) {
      return false;
    }

    queryClient.setQueryData(queryKey, old => {
      if (!old || old.pages.some(p => p.cursor === cursor)) return old;
      const pages = position === "start"
        ? [cached, ...old.pages]
        : [...old.pages, cached];
      const pageParams = position === "start"
        ? [cursor, ...old.pageParams]
        : [...old.pageParams, cursor];
      return { ...old, pages, pageParams };
    });
    return true;
  }

  return {
    ...query,
    pages,
    messages,
    touchPage,
    hasPage,
    hasCachedPage,
    insertCachedPage,
  };
}
