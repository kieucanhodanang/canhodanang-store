// Keep the article-level pins in automatic mode. A manual list is authoritative.
export function newsPinPool(articles, config) {
  const published = articles.filter(a => a.data.status === 'published');
  const marked = published.filter(a => a.data.featured === true);
  if (config.customNews === true) {
    const byId = new Map(marked.map(a => [a.id, a]));
    return (Array.isArray(config.news) ? config.news : []).map(row => byId.get(row?.article)).filter(Boolean);
  }
  const pinned = published.filter(a => a.data.newsHubFeatured === true)
    .sort((a,b) => (a.data.newsHubOrder ?? 999) - (b.data.newsHubOrder ?? 999) || b.data.date - a.data.date);
  return [...pinned, ...marked];
}
