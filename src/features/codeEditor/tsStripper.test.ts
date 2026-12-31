import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { stripBasicTypeScriptSyntax } from './tsStripper.ts';

describe('Lightweight TypeScript Stripper for Sandbox Scripts', () => {
  it('strips interfaces, type aliases, variable annotations, param types, and as assertions cleanly', () => {
    const ts = `interface SceneSpec {
  title: string;
  duration: number;
}
type Aspect = '16:9' | '9:16';
const cfg: SceneSpec = { title: 'Optics', duration: 5 };
const fmt = '16:9' as Aspect;
const helper = (name: string, sec: number): string => name + ':' + sec;
`;

    const js = stripBasicTypeScriptSyntax(ts);
    assert.equal(js.includes('interface SceneSpec'), false);
    assert.equal(js.includes('type Aspect'), false);
    assert.equal(js.includes(': SceneSpec'), false);
    assert.equal(js.includes('as Aspect'), false);

    // Verify resulting JS compiles and runs accurately
    const fn = new Function(`${js}\nreturn { cfg, fmt, res: helper(cfg.title, cfg.duration) };`);
    const out = fn() as { cfg: { title: string; duration: number }; fmt: string; res: string };
    assert.equal(out.cfg.title, 'Optics');
    assert.equal(out.fmt, '16:9');
    assert.equal(out.res, 'Optics:5');
  });
});
