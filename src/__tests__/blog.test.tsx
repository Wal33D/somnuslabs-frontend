import { render, screen } from '@testing-library/react';
import BlogIndex, { metadata } from '@/app/blog/page';
import { liveProducts } from '@/lib/products';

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
