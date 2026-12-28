import { describe, expect, it } from 'vitest';
import { RELEASES, allNews, newsSince, type Release } from './news';
import { APP_VERSION } from './version';

const release = (version: string): Release => ({ version, title: version, sections: [] });
const all = ['0.3.0', '0.2.1', '0.2.0'].map(release);
const told = (seen: string, now: string) => newsSince(seen, now, all).map((r) => r.version);

describe('what is new', () => {
  it('tells of every release since, patches included', () => {
    expect(told('0.2.0', '0.2.1')).toEqual(['0.2.1']);
    expect(told('0.1.3', '0.2.0')).toEqual(['0.2.0']);
    expect(told('0.1.3', '0.3.0')).toEqual(['0.3.0', '0.2.1', '0.2.0']);
    expect(told('0.2.0', '0.3.0')).toEqual(['0.3.0', '0.2.1']);
    // Saves from before versions have none.
    expect(told('', '0.2.0')).toEqual(['0.2.0']);
  });

  it('stays quiet for a patch without a note and for a version already seen', () => {
    expect(told('0.2.1', '0.2.4')).toEqual([]);
    expect(told('0.2.0', '0.2.0')).toEqual([]);
    expect(told('0.3.0', '0.2.0')).toEqual([]);
  });

  it('shows on request every version up to the current one', () => {
    const shown = (now: string) => allNews(now, all).map((r) => r.version);
    expect(shown('0.2.0')).toEqual(['0.2.0']);
    // A patch without a note of its own.
    expect(shown('0.2.4')).toEqual(['0.2.1', '0.2.0']);
    expect(shown('0.3.0')).toEqual(['0.3.0', '0.2.1', '0.2.0']);
  });

  it('has a note for the current minor version', () => {
    expect(RELEASES.some((r) => r.version.split('.')[1] === APP_VERSION.split('.')[1])).toBe(true);
  });
});
