import { describe, expect, it } from 'vitest';
import { parseRequirements, referencedIds } from './trace.mjs';

describe('trace', () => {
  it('[NFR-MAINT-001] parses functional requirement headings with status and release', () => {
    const md = [
      '### FR-AUTH-002 – Sign in with e-mail link',
      '| Status | Priority | Release |',
      '| ------ | -------- | ------- |',
      '| Approved | Must | MVP |',
    ].join('\n');
    expect(parseRequirements(md).get('FR-AUTH-002')).toEqual({ status: 'Approved', release: 'MVP' });
  });

  it('[NFR-MAINT-001] tolerates a blank line between heading and table (Prettier style)', () => {
    const md = '### FR-AUTH-001 – Login\n\n| Status | Priority | Release |\n| --- | --- | --- |\n| Draft | Must | v1 |';
    expect(parseRequirements(md).get('FR-AUTH-001')).toEqual({ status: 'Draft', release: 'v1' });
  });

  it('[NFR-MAINT-001] parses NFR and BR table rows', () => {
    const md = [
      '| NFR-SEC-001 | Security | OWASP | Must | Approved |',
      '| BR-006 | Max sessions per user | N = 3 | Proposed |',
    ].join('\n');
    const reqs = parseRequirements(md);
    expect(reqs.get('NFR-SEC-001')?.status).toBe('Approved');
    expect(reqs.get('BR-006')?.status).toBe('Proposed');
  });

  it('[NFR-MAINT-001] finds requirement IDs in test sources', () => {
    expect([...referencedIds("it('[FR-AUTH-002] x'); -- [BR-004] y; NFR-SEC-002")]).toEqual([
      'FR-AUTH-002',
      'BR-004',
      'NFR-SEC-002',
    ]);
  });
});
