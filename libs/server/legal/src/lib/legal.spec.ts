import { LEGAL_DOCUMENTS } from './legal.service';

describe('legal documents', () => {
  it('includes the methodology document', () => {
    expect(LEGAL_DOCUMENTS.methodology.title).toContain('Methodology');
  });
});
