// Entirely synthetic. These records test rules, never corroborate source facts.
export function syntheticCatalogue() {
  return {
    version: 1,
    locations: [{ id: 'elsewhere', name: 'Synthetic place', coverage: 'Synthetic incomplete selection', timeZone: 'Europe/London' }],
    sources: [{ id: 'test:source', title: 'Synthetic evidence', publisher: 'Test authority', url: 'https://example.org/evidence', locator: 'Test section', published: '2025-01-08', checked: '2026-11-01', reuse: 'Synthetic fixture; not source evidence' }],
    participation: [{ id: 'test:invitation', title: 'Town priorities', organiser: 'Test authority', request: 'Ideas for town priorities', deadline: '2026-11-30', checked: '2026-11-01', invitationUrl: 'https://example.org/invitation', responseUrl: 'https://example.org/response', availability: 'unverified', sources: ['test:source'] }],
    records: [{
      id: 'test:proposal', siteId: 'test:site', locationId: 'elsewhere', name: 'Synthetic proposal', kind: 'proposal',
      applications: [{ authority: 'test:authority', reference: 'PL/24/0173' }],
      summary: { text: 'Synthetic proposal only', sources: ['test:source'] },
      permission: { text: 'Issued permission in synthetic evidence; completion unknown', sources: ['test:source'], eventDate: '2024-04-24' },
      delivery: { state: 'unverified', text: 'Delivery unverified', eventDate: null, sources: ['test:source'] },
      timing: null,
      category: { original: 'UNMAPPED', interpretation: 'No mapping supplied', sources: ['test:source'] },
      uncertainty: [{ text: 'Current delivery unknown', sources: ['test:source'] }],
      history: [{ id: 'test:original', date: '2024-04-24', text: 'Synthetic original permission', sources: ['test:source'], follows: null, relationship: 'original' }],
      participationId: 'test:invitation', participationContext: 'No scheme-specific route verified.',
      geometry: null,
    }],
  };
}
