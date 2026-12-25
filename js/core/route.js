// Pure hash router: '#/play/sums' -> { page: 'play', params: ['sums'] }. Hash routes work on GitHub Pages without server rewrites.
                                                                                                                   
                                                       

const PAGES                  = ['home', 'play', 'levels', 'result', 'transfer', 'import', 'help', 'privacy'];

export function parseRoute(hash        )        {
  const parts = hash.replace(/^#\/?/, '').split('?')[0] .split('/').filter(Boolean).map(decodeURIComponent);
  const [first, ...params] = parts;
  if (!first) return { page: 'home', params: [] };
  return PAGES.includes(first        ) ? { page: first        , params } : { page: 'notFound', params: [] };
}

export const href = (page      , ...params          )         =>
  page === 'home' ? '#/' : `#/${[page, ...params].map(encodeURIComponent).join('/')}`;
