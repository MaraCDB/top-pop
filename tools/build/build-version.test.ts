import { describe, expect, it } from 'vitest';
import { formatBuildVersion } from './build-version';

describe('formatBuildVersion', () => {
  const buildDate = new Date('2027-01-02');

  it('joins the short hash and the build date', () => {
    expect(formatBuildVersion('abc1234\n', buildDate)).toBe('abc1234 2027-01-02');
  });

  it('falls back to dev when git does not answer', () => {
    expect(formatBuildVersion(null, buildDate)).toMatch(/^dev /);
    expect(formatBuildVersion('  \n', buildDate)).toMatch(/^dev /);
  });
});
