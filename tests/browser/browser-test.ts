import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export const osmTileUrl = /^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/;

// Independently drawn context for exercising contrast and layer ordering.
const syntheticTile = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <path fill="#f2ece1" d="M0 0h256v256H0z"/>
  <path fill="#dbe6d0" d="M0 0h82l41 71-69 35L0 81z"/>
  <path fill="none" stroke="#d2be9d" stroke-width="15" d="M-8 155L75 120l90 5 99-50M111-8l53 133 35 139"/>
  <path fill="none" stroke="#fffaf1" stroke-width="12" d="M-8 155L75 120l90 5 99-50M111-8l53 133 35 139"/>
  <text x="14" y="199" fill="#626054" font-size="13" font-family="sans-serif">Synthetic street</text>
</svg>`;

export const test = base.extend<{ tileMode: 'available' | 'partial' | 'unavailable' }>({
  tileMode: ['available', { option: true }],
  context: async ({ context, tileMode }, use) => {
    await context.route(url => !['data:', 'blob:'].includes(url.protocol) &&
      !(url.protocol === 'http:' && url.hostname === '127.0.0.1'), async route => {
      const url = route.request().url();
      if (!osmTileUrl.test(url) || route.request().resourceType() !== 'image') {
        await route.abort('blockedbyclient');
      } else if (tileMode === 'unavailable' || (tileMode === 'partial' && Number(url.split('/').at(-2)) % 2 === 0)) {
        await route.abort('internetdisconnected');
      } else {
        await route.fulfill({ contentType: 'image/svg+xml', body: syntheticTile });
      }
    });
    await use(context);
  },
});
