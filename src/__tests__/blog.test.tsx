import { render, screen } from '@testing-library/react';
import BlogIndex, { metadata } from '@/app/blog/page';
import { liveProducts } from '@/lib/products';
import { formatPostDate, posts } from '@/lib/posts';

describe('blog index', () => {
  test('names every live product, including Deskwork and ARV Analyzer', () => {
    render(<BlogIndex />);

    const intro = screen.getByText(/Posts about/);
    const description = String(metadata.description);
    const keywords = [metadata.keywords ?? []].flat().map(String);

    liveProducts.forEach(product => {
      expect(intro).toHaveTextContent(product.name);
      expect(description).toEqual(expect.stringContaining(product.name));
      expect(keywords).toContain(product.name);
    });

    expect(description.length).toBeGreaterThan(50);
    expect(description.length).toBeLessThanOrEqual(160);
  });
});

describe('blog dates', () => {
  const originalTZ = process.env.TZ;

  beforeEach(() => {
    // West of UTC, a date-only string read as local time lands on the previous day.
    process.env.TZ = 'America/Los_Angeles';
  });

  afterEach(() => {
    process.env.TZ = originalTZ;
  });

  test('formats a YYYY-MM-DD date as that calendar day', () => {
    expect(formatPostDate('2026-12-08')).toBe('Dec 8, 2026');
    expect(formatPostDate('2024-01-01')).toBe('Jan 1, 2024');
  });

  test('the blog index shows each post on its own date', () => {
    render(<BlogIndex />);

    const deskwork = posts.find(
      post => post.slug === 'deskwork-back-office-for-brokerages',
    );
    expect(deskwork?.date).toBe('2026-12-08');
    expect(screen.getAllByText('Dec 8, 2026').length).toBeGreaterThan(0);
    expect(screen.queryByText('Dec 7, 2026')).not.toBeInTheDocument();
  });
});
