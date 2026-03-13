import { parseMimeList } from './app-config.service';

describe('core helpers', () => {
  it('parses configured mime lists', () => {
    expect(parseMimeList('application/pdf, image/png ,, image/jpeg')).toEqual([
      'application/pdf',
      'image/png',
      'image/jpeg',
    ]);
  });
});
