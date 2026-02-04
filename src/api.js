export async function fetchData({ pageParam = 0 }) {
  const PAGE_SIZE = 20;
  const MAX_PAGES = 10;

  const response = await fetch(`https://jsonplaceholder.typicode.com/photos?_page=${pageParam+1}&_limit=${PAGE_SIZE}`);
  if (!response.ok) {
    throw new Error("Network response was not ok");
  }
  const data = await response.json();

  return {
    cursor: pageParam,
    nextCursor: pageParam < MAX_PAGES ? pageParam + 1 : null,
    messages: data.map((item) => ({
      id: `${pageParam}-${item.id}`,
      title: item.title,
      thumbnailUrl: item.thumbnailUrl,
    })),
  };
}
