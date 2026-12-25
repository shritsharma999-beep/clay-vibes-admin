import type { ProductCategory } from '../data/catalog';

export type PageRoute =
  | { page: 'home' }
  | { page: 'shop'; category?: 'All' | ProductCategory }
  | { page: 'product'; productId: string }
  | { page: 'bestsellers' }
  | { page: 'build-box' }
  | { page: 'combos' }
  | { page: 'our-craft' }
  | { page: 'care-guide' }
  | { page: 'track-orders' };

export function parseHashRoute(hash: string, _pathname = ''): PageRoute {
  const cleaned = hash.replace(/^#/, '').trim();

  if (!cleaned || cleaned === '/' || cleaned === '/home') {
    return { page: 'home' };
  }

  const [pathPart, queryPart] = cleaned.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;

  if (path === '/shop') {
    if (queryPart) {
      const params = new URLSearchParams(queryPart);
      const cat = params.get('category')?.trim();
      if (cat) {
        return { page: 'shop', category: cat };
      }
    }
    return { page: 'shop' };
  }

  if (path.startsWith('/product/')) {
    const productId = decodeURIComponent(path.slice('/product/'.length)).trim();
    if (productId) {
      return { page: 'product', productId };
    }
  }

  if (path === '/bestsellers') {
    return { page: 'bestsellers' };
  }

  if (path === '/build-box') {
    return { page: 'build-box' };
  }

  if (path === '/combos') {
    return { page: 'combos' };
  }

  if (path === '/our-craft') {
    return { page: 'our-craft' };
  }

  if (path === '/care-guide') {
    return { page: 'care-guide' };
  }

  if (path === '/track-orders') {
    return { page: 'track-orders' };
  }

  return { page: 'home' };
}

export function buildRouteHash(route: PageRoute): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'shop':
      if (route.category && route.category !== 'All') {
        return `#/shop?category=${encodeURIComponent(route.category)}`;
      }
      return '#/shop';
    case 'product':
      return `#/product/${encodeURIComponent(route.productId)}`;
    case 'bestsellers':
      return '#/bestsellers';
    case 'build-box':
      return '#/build-box';
    case 'combos':
      return '#/combos';
    case 'our-craft':
      return '#/our-craft';
    case 'care-guide':
      return '#/care-guide';
    case 'track-orders':
      return '#/track-orders';
  }
}
