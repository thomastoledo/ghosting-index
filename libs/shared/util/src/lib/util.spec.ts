import { containsLikelyPersonalData, median, paginate, slugify } from './util';

describe('shared util', () => {
  it('slugifies company names', () => {
    expect(slugify('  ACME France SAS  ')).toBe('acme-france-sas');
  });

  it('computes medians for even-length series', () => {
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it('builds pagination metadata', () => {
    const result = paginate(['a', 'b'], 11, { page: 2, pageSize: 5 });

    expect(result.meta.totalPages).toBe(3);
    expect(result.meta.page).toBe(2);
  });

  it('detects likely personal data markers', () => {
    expect(containsLikelyPersonalData('Contact me at person@example.com')).toBe(
      true,
    );
    expect(
      containsLikelyPersonalData('Structured note with no contact details'),
    ).toBe(false);
  });
});
