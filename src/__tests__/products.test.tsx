import { render, screen, within } from '@testing-library/react';
import Home from '@/app/page';
import { ProductArticle } from '@/components/site/ProductArticle';
import { catalog, getProduct, liveProducts, productPath } from '@/lib/products';

describe('product pages', () => {
  test.each(catalog)(
    '$name has an on-site page and an off-site call to action',
    product => {
      render(<ProductArticle product={product} />);

      expect(
        screen.getByRole('heading', { level: 1, name: product.name }),
      ).toBeInTheDocument();
      expect(screen.getByText(product.description)).toBeInTheDocument();
      product.bullets.forEach(point => {
        expect(screen.getByText(point)).toBeInTheDocument();
      });

      const visit = screen.getByRole('link', {
        name: new RegExp(product.primaryCta),
      });
      expect(visit).toHaveAttribute('href', product.href);
      expect(visit).toHaveAttribute('target', '_blank');
      expect(visit).toHaveAttribute('rel', 'noopener noreferrer');

      expect(
        screen.getByRole('link', { name: 'Ask a question' }),
      ).toHaveAttribute('href', `/contact?product=${product.slug}`);
    },
  );

  test('an unknown slug is not in the catalog', () => {
    expect(getProduct('not-a-product')).toBeUndefined();
  });
});

describe('home product links stay on this site', () => {
  test('the first headline names every live product', () => {
    render(<Home />);
    const headline = screen.getByRole('heading', { level: 1 });

    liveProducts.forEach(product => {
      expect(headline).toHaveTextContent(product.name);
    });
    expect(headline).not.toHaveTextContent('OBD-Droid');
    expect(headline).not.toHaveTextContent(/ship faster/i);
  });

  test('chips, titles, and the footer open the product page', () => {
    render(<Home />);

    catalog.forEach(product => {
      const links = screen.getAllByRole('link', { name: product.name });
      expect(links.length).toBeGreaterThanOrEqual(2);
      links.forEach(link => {
        expect(link).toHaveAttribute('href', productPath(product));
      });
    });

    expect(
      screen.getByRole('link', { name: /Visit Deskwork/ }),
    ).toHaveAttribute('href', 'https://deskworkapp.com');
    expect(screen.getAllByRole('link', { name: 'Details' })).toHaveLength(
      catalog.length,
    );

    const products = screen.getByRole('region', {
      name: 'One studio, six live products',
    });
    expect(
      within(products).getByRole('link', { name: 'Deskwork' }),
    ).toBeInTheDocument();
    expect(
      within(products).getByRole('link', { name: 'PromptNexus' }),
    ).toBeInTheDocument();
    expect(
      within(products).getByRole('link', { name: /Visit PromptNexus/ }),
    ).toHaveAttribute('href', 'https://promptnexus.ai');
    expect(
      within(products).queryByRole('link', { name: 'OBD-Droid' }),
    ).not.toBeInTheDocument();
    const openSource = screen.getByRole('region', {
      name: 'Free to use, not a signup',
    });
    expect(
      within(openSource).getByRole('link', { name: 'OBD-Droid' }),
    ).toBeInTheDocument();
  });

  test('coming-soon cards show the logos already in public/images', () => {
    render(<Home />);

    expect(
      screen.getByRole('img', { name: 'ListingPhoto logo' }),
    ).toHaveAttribute('src', expect.stringContaining('listingphoto-logo.png'));
    expect(
      screen.getByRole('img', { name: 'ListingReels logo' }),
    ).toHaveAttribute('src', expect.stringContaining('listingreels-logo.png'));
  });
});
