import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import guide from '../data/field-guide.json';
import { validateFieldGuide } from './validate';

const ok = { slug: 'test-design', plate: 1, name: 'Test card' };
const fam = { id: 'fam', name: 'Family' };
const sys = { id: 'orca', name: 'ORCA', region: 'Puget Sound' };
const errorsFor = (...designs: unknown[]) => validateFieldGuide({ system: sys, series: [fam], designs });

describe('validateFieldGuide', () => {
  it('accepts the real Field Guide', () => {
    const photoExists = (path: string) => existsSync(`public${path}`);
    expect(validateFieldGuide(guide, { photoExists })).toEqual([]);
  });

  it('accepts a minimal entry (slug, plate, name) and a full entry', () => {
    expect(errorsFor(ok)).toEqual([]);
    expect(
      errorsFor({
        ...ok,
        series: 'fam',
        latin: 'Orcinus transitus',
        abundance: 3,
        year: 2023,
        retired: 2024,
        artist: 'Someone',
        editionSize: 100,
        description: 'Words.',
        sourceUrl: 'https://example.org/card',
      }),
    ).toEqual([]);
  });

  it('rejects the wrong top-level shape', () => {
    expect(validateFieldGuide([])).toHaveLength(1);
    expect(validateFieldGuide({ system: sys, designs: [] })).toHaveLength(1);
    expect(validateFieldGuide({ system: sys, series: [], designs: [], extra: 1 })).toHaveLength(1);
    expect(validateFieldGuide({ series: [], designs: [] })).toHaveLength(1);
    expect(validateFieldGuide({ system: { ...sys, id: 'ORCA' }, series: [], designs: [] })).toHaveLength(1);
  });

  it('rejects duplicate slugs', () => {
    const errors = errorsFor(ok, { ...ok, plate: 2, name: 'Other' });
    expect(errors).toEqual([expect.stringMatching(/Entry 1 \(test-design\): duplicate slug/)]);
  });

  it('rejects duplicate and invalid plate numbers', () => {
    expect(errorsFor(ok, { ...ok, slug: 'other' })).toEqual([
      expect.stringMatching(/Entry 1 \(other\): duplicate plate number/),
    ]);
    for (const plate of [0, -1, 1.5, '1', 10000, undefined]) {
      expect(errorsFor({ ...ok, plate }), String(plate)).toHaveLength(1);
    }
  });

  it.each(['Test-Design', 'test_design', 'test--design', '-test', 'test-', '', 'a'.repeat(25), 'orca-test', 'test-card'])(
    'rejects bad slug %j',
    (slug) => {
      expect(errorsFor({ ...ok, slug })).toHaveLength(1);
    },
  );

  it('requires slug and name', () => {
    expect(errorsFor({ plate: 1, name: 'x' })).toHaveLength(1);
    expect(errorsFor({ slug: 'x', plate: 1 })).toHaveLength(1);
    expect(errorsFor({ ...ok, name: '  ' })).toHaveLength(1);
  });

  it('requires an https source when one is given', () => {
    expect(errorsFor({ ...ok, sourceUrl: 'http://example.org' })).toHaveLength(1);
    expect(errorsFor({ ...ok, sourceUrl: 'not a url' })).toHaveLength(1);
  });

  it('checks optional field types', () => {
    expect(errorsFor({ ...ok, year: 1999 })).toHaveLength(1);
    expect(errorsFor({ ...ok, year: '2023' })).toHaveLength(1);
    expect(errorsFor({ ...ok, year: 2023.5 })).toHaveLength(1);
    expect(errorsFor({ ...ok, editionSize: 0 })).toHaveLength(1);
    expect(errorsFor({ ...ok, artist: '' })).toHaveLength(1);
    expect(errorsFor({ ...ok, latin: '' })).toHaveLength(1);
    expect(errorsFor({ ...ok, description: 3 })).toHaveLength(1);
    expect(errorsFor({ ...ok, abundance: 0 })).toHaveLength(1);
    expect(errorsFor({ ...ok, abundance: 5 })).toHaveLength(1);
    expect(errorsFor({ ...ok, year: 2022, retired: 2020 })).toHaveLength(1);
  });

  it('checks photos', () => {
    const photo = { photo: '/card.png', photoAlt: 'Front of the test card.' };
    expect(errorsFor({ ...ok, ...photo })).toEqual([]);
    expect(errorsFor({ ...ok, photo: '/card.png' })).toEqual([expect.stringContaining('photoAlt')]);
    expect(errorsFor({ ...ok, photoAlt: 'x' })).toEqual([expect.stringContaining('photo is not')]);
    for (const bad of ['card.png', '/card.gif', 'https://x.org/card.png', '/../secret.png']) {
      expect(errorsFor({ ...ok, ...photo, photo: bad }), bad).toHaveLength(1);
    }
    const missing = validateFieldGuide(
      { system: sys, series: [], designs: [{ ...ok, ...photo }] },
      { photoExists: () => false },
    );
    expect(missing).toEqual([expect.stringContaining('not found in public/')]);
  });

  it('requires series to reference a defined series', () => {
    expect(errorsFor({ ...ok, series: 'nope' })).toHaveLength(1);
  });

  it('checks the series list', () => {
    expect(validateFieldGuide({ system: sys, series: [fam, fam], designs: [] })).toEqual([
      expect.stringContaining('duplicate id'),
    ]);
    expect(validateFieldGuide({ system: sys, series: [{ id: 'Bad Id', name: 'x' }], designs: [] })).toHaveLength(1);
    expect(validateFieldGuide({ system: sys, series: [{ id: 'x' }], designs: [] })).toHaveLength(1);
  });

  it('rejects unknown fields, catching typos', () => {
    expect(errorsFor({ ...ok, artsit: 'Someone' })).toEqual([
      expect.stringContaining('unknown field "artsit"'),
    ]);
  });

  it.each(['ORCA LIFT card', 'Regional Reduced Fare Permit', 'Senior ORCA', 'Youth ORCA', 'Personalized card'])(
    'rejects restricted card %j (safety rule 3)',
    (name) => {
      expect(errorsFor({ ...ok, name })).toEqual([expect.stringContaining('safety rule 3')]);
    },
  );
});
