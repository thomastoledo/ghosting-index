import { sanitizeCompanyResponseBody } from './companies.service';

describe('companies service helpers', () => {
  it('sanitizes response bodies to controlled plain text', () => {
    expect(
      sanitizeCompanyResponseBody(
        '<b>We acknowledge the dispute.</b>\nWe will review the process.',
      ),
    ).toBe('We acknowledge the dispute. We will review the process.');
  });
});
