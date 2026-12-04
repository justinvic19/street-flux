// Original synthetic test artwork. The fixture author permits local StreetFlux
// display and test redistribution. It depicts no actual place or project.
const pavilionSha256 = '087155299184172c861688b3a768bff690196c9ca7637ae5136aff8c9333d659';

export const syntheticDesignContext = {
  sourceId: 'test:source',
  sourceLinkLabel: 'Synthetic proposal design report',
  locator: 'Test section',
  depiction: 'Proposal visualisation',
  version: 'Synthetic pavilion revision B',
  caption: 'Synthetic example: the proposal shows a pavilion beside a path.',
  limits: 'Synthetic example only. The design does not establish construction or a boundary.',
  eventDate: '2025-01-07',
  evidenceRecorded: '2026-12-02',
  image: {
    path: '/tests/browser/fixtures/synthetic-pavilion.png',
    alt: 'A blue synthetic pavilion beside a pale path.',
    credit: 'StreetFlux test fixture author',
    verifiedAsset: {
      path: '/tests/browser/fixtures/synthetic-pavilion.png',
      sha256: pavilionSha256,
      depiction: 'Proposal visualisation',
      version: 'Synthetic pavilion revision B',
    },
    reuse: {
      streetFluxDisplayPermitted: true,
      assetSha256: pavilionSha256,
      reference: 'https://example.org/evidence#reuse',
      terms: 'Synthetic fixture permitted for local StreetFlux display and test redistribution.',
      checked: '2026-12-03',
    },
  },
};
