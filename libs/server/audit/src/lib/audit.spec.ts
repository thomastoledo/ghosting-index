import { buildAuditMetadata } from './audit.service';

describe('audit metadata', () => {
  it('drops undefined fields before persistence', () => {
    expect(
      buildAuditMetadata({ one: 1, two: undefined, three: null }),
    ).toEqual({ one: 1, three: null });
  });
});
