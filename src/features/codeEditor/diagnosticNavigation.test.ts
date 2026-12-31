import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getSourceLineRange } from './diagnosticNavigation';

describe('Code editor diagnostic navigation', () => {
  it('resolves the selected line range across LF and CRLF source', () => {
    assert.deepEqual(getSourceLineRange('first\nbroken line\nlast', 2), {
      line: 2,
      start: 6,
      end: 17,
    });
    assert.deepEqual(getSourceLineRange('first\r\nsecond\r\n', 2), {
      line: 2,
      start: 7,
      end: 13,
    });
  });

  it('clamps out-of-range and non-finite line requests', () => {
    assert.deepEqual(getSourceLineRange('one\ntwo', 99), { line: 2, start: 4, end: 7 });
    assert.deepEqual(getSourceLineRange('one', Number.NaN), { line: 1, start: 0, end: 3 });
  });
});
