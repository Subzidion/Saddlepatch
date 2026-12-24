import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import guide from '../data/orca.json';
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
        abundance: 3,
        released: '2023-03-20',
        retired: 2024,
        agency: 'Sound Transit',
        artist: 'Someone',
        editionSize: 100,
        distributed: 40,
        generation: 1,
        available: false,
        distribution: 'By mail',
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
    for (const released of ['1999', 2023, '2023-13', '2023-02-30', '2023-2-1', '23-02-01', '2023-02-01T00:00']) {
      expect(errorsFor({ ...ok, released }), String(released)).toHaveLength(1);
    }
    for (const released of ['2023', '2023-02', '2024-02-29']) expect(errorsFor({ ...ok, released })).toEqual([]);
    expect(errorsFor({ ...ok, editionSize: 0 })).toHaveLength(1);
    expect(errorsFor({ ...ok, artist: '' })).toHaveLength(1);
    expect(errorsFor({ ...ok, agency: '' })).toHaveLength(1);
    expect(errorsFor({ ...ok, distributed: 0 })).toHaveLength(1);
    expect(errorsFor({ ...ok, editionSize: 100, distributed: 101 })).toHaveLength(1);
    expect(errorsFor({ ...ok, generation: 3 })).toHaveLength(1);
    expect(errorsFor({ ...ok, distribution: '' })).toHaveLength(1);
    expect(errorsFor({ ...ok, available: '' })).toHaveLength(1);
    expect(errorsFor({ ...ok, available: 1 })).toHaveLength(1);
    expect(errorsFor({ ...ok, available: 'Occasionally available at select ORCA events' })).toEqual([]);
    expect(errorsFor({ ...ok, latin: 'Orcinus transitus' })).toHaveLength(1);
    expect(errorsFor({ ...ok, description: 3 })).toHaveLength(1);
    expect(errorsFor({ ...ok, abundance: 0 })).toHaveLength(1);
    expect(errorsFor({ ...ok, abundance: 7 })).toHaveLength(1);
    expect(errorsFor({ ...ok, released: '2022-10-05', retired: 2020 })).toHaveLength(1);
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

  it('requires plates to follow release dates, with undated cards last', () => {
    const d = (slug: string, plate: number, released?: string) => ({ ...ok, slug, plate, ...(released && { released }) });
    expect(errorsFor(d('a', 1, '2024-04-27'), d('b', 2, '2024-04-27'), d('c', 3, '2026'), d('e', 4, '2026-05-28'), d('f', 5))).toEqual([]);
    expect(errorsFor(d('a', 1, '2025-01-01'), d('b', 2, '2024-12-31'))).toEqual([expect.stringMatching(/plates follow release dates/)]);
    expect(errorsFor(d('a', 1), d('b', 2, '2024'))).toEqual([expect.stringMatching(/undated cards go last/)]);
  });
});
