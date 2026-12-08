/** @jest-environment node */
import { posts } from '@/lib/posts';
import { LEGAL_PAGES } from '@/lib/legal';
import {
  catalog,
  getProduct,
  liveProducts,
  productDescription,
  productPath,
  productTitle,
} from '@/lib/products';
import {
  CONTACT_DESCRIPTION,
  CONTACT_TITLE,
  HOME_DESCRIPTION,
  HOME_TITLE,
  SITE_URL,
  siteProducts,
} from '@/lib/site';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

const pages = [
  { name: 'home', title: HOME_TITLE, description: HOME_DESCRIPTION },
  ...posts.map(post => ({
    name: post.slug,
    title: post.ogTitle || post.title,
    description: post.ogDescription || post.description,
  })),
  ...LEGAL_PAGES.map(page => ({
    name: page.path,
    title: page.title,
    description: page.description,
  })),
  ...catalog.map(product => ({
    name: productPath(product),
    title: productTitle(product),
    description: productDescription(product),
  })),
  {
    name: '/contact',
    title: CONTACT_TITLE,
    description: CONTACT_DESCRIPTION,
  },
];

describe('titles and descriptions', () => {
  test.each(pages)('$name: title <= 60, description <= 160', page => {
    expect(page.title.length).toBeLessThanOrEqual(60);
    expect(page.description.length).toBeLessThanOrEqual(160);
    expect(page.description.length).toBeGreaterThan(50);
  });

  test('titles and descriptions are unique', () => {
    expect(new Set(pages.map(p => p.title)).size).toBe(pages.length);
    expect(new Set(pages.map(p => p.description)).size).toBe(pages.length);
  });
});

describe('robots.txt', () => {
  test('does not block /_next/ and names the sitemap', () => {
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    rules.forEach(rule => {
      expect([rule.disallow ?? []].flat()).not.toContain('/_next/');
    });
    expect(result.sitemap).toBe('https://www.somnuslabs.com/sitemap.xml');
  });
});

describe('sitemap.xml', () => {
  test('every entry has a real lastmod date, not the build time', () => {
    const entries = sitemap();
    expect(entries.length).toBe(
      posts.length + 3 + LEGAL_PAGES.length + catalog.length,
    );
    expect(entries.map(entry => entry.url)).toEqual(
      expect.arrayContaining([
        `${SITE_URL}/privacy`,
        `${SITE_URL}/terms`,
        `${SITE_URL}/sms`,
        `${SITE_URL}/contact`,
        ...catalog.map(product => `${SITE_URL}${productPath(product)}`),
      ]),
    );
    entries.forEach(entry => {
      expect(String(entry.lastModified)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});

describe('content', () => {
  test('no post mentions the retired PlantVision.ai domain', () => {
    expect(JSON.stringify(posts)).not.toMatch(/plantvision\.ai/i);
  });

  test('PlantVision no longer promises WhatsApp', () => {
    const product = getProduct('plantvision');
    expect(product?.summary).not.toMatch(/whatsapp/i);
    expect(product?.description).not.toMatch(/whatsapp/i);
    const post = posts.find(item => item.slug.startsWith('plantvision'));
    expect(JSON.stringify(post)).not.toMatch(/whatsapp/i);
  });

  test('the live products are listed with their own sites', () => {
    expect(siteProducts.map(p => p.href)).toEqual([
      'https://deskworkapp.com',
      'https://magicreply.ai',
      'https://cmaforge.com',
      'https://arvanalyzer.com',
      'https://plantvisionapp.com',
      'https://promptnexus.ai',
    ]);
  });

  test('every live product has a blog post on the same site', () => {
    liveProducts.forEach(product => {
      const post = posts.find(item => item.productUrl === product.href);
      expect(post?.productUrl).toBe(product.href);
      expect(post?.cta?.href.startsWith(product.href)).toBe(true);
    });
  });

  test('the PromptNexus post and the product list name the same site', () => {
    const product = getProduct('promptnexus');
    const post = posts.find(item => item.slug.includes('promptnexus'));
    expect(product?.badge).toBe('Beta');
    expect(product?.href).toBe('https://promptnexus.ai');
    expect(post?.productUrl).toBe(product?.href);
    expect(post?.cta?.href).toBe(product?.href);
    expect(JSON.stringify(post)).toMatch(/open beta/i);
  });
});
