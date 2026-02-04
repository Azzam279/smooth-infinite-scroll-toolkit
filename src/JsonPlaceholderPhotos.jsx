import {
  VariableSizeList as List
} from "react-window";
import {
  useRef,
  useEffect,
  useLayoutEffect,
  memo
} from "react";
import { useWindowedInfiniteRow } from "./useWindowedInfiniteRow";
import { fetchData } from "./api";

const PAGE_SIZE = 20;
const DEFAULT_ROW_HEIGHT = 56;

export default function ChatList() {
  const listRef = useRef(null);
  const sizeMapRef = useRef(new Map());

  const {
    messages,
    pages,
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
    touchPage,
    hasPage,
    hasCachedPage,
    insertCachedPage,
  } = useWindowedInfiniteRow({
    queryKey: ["photosData"],
    queryFn: fetchData,
    maxPages: 5,
  });

  function getItemSize(index) {
    const id = messages[index]?.id;
    return sizeMapRef.current.get(id) ?? DEFAULT_ROW_HEIGHT;
  }

  // Scroll to top on first load
  const didInitialScrollRef = useRef(false);
  useEffect(() => {
    if (listRef.current && messages.length && !didInitialScrollRef.current) {
      didInitialScrollRef.current = true;
      listRef.current.scrollToItem(0, "start");
    }
  }, [messages.length]);

  function preserveScrollOnPrepend(loadFn) {
    const outer = listRef.current?._outerRef;
    if (!outer) return;

    const prevHeight = outer.scrollHeight;

    loadFn().then(() => {
      requestAnimationFrame(() => {
        const newHeight = outer.scrollHeight;
        outer.scrollTop += newHeight - prevHeight;
      });
    });
  }

  const Row = memo(({ index, style }) => {
    const ref = useRef(null);
    const message = messages[index];

    useLayoutEffect(() => {
      if (!ref.current || !message) return;

      const height = ref.current.getBoundingClientRect().height;
      if (sizeMapRef.current.get(message.id) !== height) {
        sizeMapRef.current.set(message.id, height);
        listRef.current.resetAfterIndex(index);
      }
    }, [index, message]);

    if (!message) return null;

    return (
      <div
        ref={ref}
        style={{
          ...style,
          padding: 8,
          whiteSpace: "normal",
        }}
      >
        <b>({message.id}) {message.thumbnailUrl}</b>: {message.title}
      </div>
    );
  });

  return (
    <List
      ref={listRef}
      height={500}
      width="100%"
      itemCount={messages.length}
      itemSize={getItemSize}
      onItemsRendered={({ visibleStartIndex, visibleStopIndex }) => {
        const pageIndex = Math.floor(visibleStartIndex / PAGE_SIZE);
        const page = pages[pageIndex];
        if (page) {
          touchPage(page.cursor);
        }

        // When scrolled to top, prepend older pages and keep scroll position
        const firstCursor = pages[0]?.cursor ?? 0;
        const previousCursor = firstCursor > 0 ? firstCursor - 1 : null;
        if (
          visibleStartIndex === 0 &&
          previousCursor !== null &&
          !isFetchingPreviousPage &&
          !isFetchingNextPage
        ) {
          if (!hasPage(previousCursor) && hasCachedPage(previousCursor)) {
            preserveScrollOnPrepend(() => {
              insertCachedPage(previousCursor, "start");
              return Promise.resolve();
            });
          } else if (hasPreviousPage) {
            preserveScrollOnPrepend(fetchPreviousPage);
          }
        } else {
          // When scrolled near bottom, load more (append)
          const lastCursor = pages[pages.length - 1]?.cursor ?? 0;
          const nextCursor = lastCursor + 1;
          const nearBottomThreshold = 1;
          if (
            visibleStopIndex >= messages.length - 1 - nearBottomThreshold &&
            hasNextPage &&
            !isFetchingNextPage &&
            !isFetchingPreviousPage
          ) {
            if (!hasPage(nextCursor) && hasCachedPage(nextCursor)) {
              insertCachedPage(nextCursor, "end");
            } else {
              fetchNextPage();
            }
          }
        }
      }}
    >
      {Row}
    </List>
  );
}
