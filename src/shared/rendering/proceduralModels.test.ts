import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildProceduralAtom, buildProceduralDnaHelix } from './proceduralModels';

describe('Additional procedural models', () => {
  it('builds and animates the DNA helix strands and base-pair rungs', () => {
    const model = buildProceduralDnaHelix();
    assert.equal(model.name, 'procedural_dna_helix_group');
    assert.equal(model.children.length, 1);
    assert.equal(model.children[0].children.length, 21);
    assert.doesNotThrow(() => model.userData.updateProcedural(1.25));
    assert.equal(model.children[0].rotation.y, 1.25 * 0.32);
    assert.equal(model.rotation.y, 0);
  });

  it('builds and animates an atom nucleus with three electron orbits', () => {
    const model = buildProceduralAtom();
    assert.equal(model.name, 'procedural_atom_group');
    assert.equal(model.children.length, 10);
    assert.doesNotThrow(() => model.userData.updateProcedural(2));
    const electronPositions = model.children.slice(-3).map((orbitGroup) => {
      const electron = orbitGroup.children[1];
      return electron.position.toArray();
    });
    assert.equal(new Set(electronPositions.map((position) => position.join(','))).size, 3);
  });
});
