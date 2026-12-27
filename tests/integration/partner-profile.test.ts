import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import PartnerProfile from '@/components/partners/profile';

const render = (url: string | null) =>
  renderToStaticMarkup(
    createElement(PartnerProfile, {
      path: 'merchants',
      name: 'Merchant',
      partner: { name: 'McGyver', slug: 'mcgyver', about: null, url },
      contact: 'merchant@postdonate.com',
      numbers: [],
    }),
  );

it('links to a partner’s site only when it has an address', () => {
  expect(render('mcgyver.example')).toContain('href="https://mcgyver.example"');
  expect(render(null)).not.toContain('Visit site');
});
