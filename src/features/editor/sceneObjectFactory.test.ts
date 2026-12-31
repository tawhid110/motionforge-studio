import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { create3DLayerObject, createTextLayerObject } from './sceneObjectFactory';

describe('Editor scene object factories', () => {
  it('creates text layers with a valid text track and bounded default duration', () => {
    const text = createTextLayerObject('text-1', 0.2, 'highlight', 'Title', 'Hello');

    assert.equal(text.id, 'text-1');
    assert.equal(text.kind, 'text');
    assert.equal(text.trackId, 'track_text');
    assert.equal(text.duration, 1.5);
    assert.equal(text.text, 'Hello');
    assert.deepEqual(text.highlightWords, ['KEY', 'MOTION']);
  });

  it('creates procedural 3D layers and preserves an optional local asset reference', () => {
    const model = create3DLayerObject('model-1', 6, 'procedural_dna_helix', 'DNA', 'asset-1');

    assert.equal(model.id, 'model-1');
    assert.equal(model.kind, 'model3d');
    assert.equal(model.trackId, 'track_3d');
    assert.equal(model.modelKind, 'procedural_dna_helix');
    assert.equal(model.assetId, 'asset-1');
    assert.equal(model.duration, 6);
  });
});
