import { describe, expect, it } from 'vitest'

import { createWeightCacheStore } from '~/modules/weight/application/weight/store/weightCacheStore'
import { type Weight } from '~/modules/weight/domain/weight/weight'

function weightAt(id: number, date: string): Weight {
  return {
    id,
    user_id: 'test-user',
    weight: 70,
    target_timestamp: new Date(date),
    __type: 'Weight',
  }
}

describe('weightCacheStore', () => {
  it.each([
    [1, '2023-01-03'],
    [2, '2022-12-31'],
  ] as const)('reorders an updated timestamp for weight %s', (id, date) => {
    const store = createWeightCacheStore()
    const original = Object.freeze([
      weightAt(1, '2023-01-01'),
      weightAt(2, '2023-01-02'),
    ])
    store.setWeights(original)
    const updated = weightAt(id, date)

    store.upsertToCache(updated)

    expect(store.weights().map((weight) => weight.id)).toEqual([2, 1])
    expect(store.weights().find((weight) => weight.id === id)).toBe(updated)
    expect(original.map((weight) => weight.id)).toEqual([1, 2])
    expect(
      original.map((weight) => weight.target_timestamp.toISOString()),
    ).toEqual(['2023-01-01T00:00:00.000Z', '2023-01-02T00:00:00.000Z'])
  })

  it('inserts a new weight in chronological order', () => {
    const store = createWeightCacheStore()
    store.upsertToCache(weightAt(1, '2023-01-03'))
    store.upsertToCache(weightAt(2, '2023-01-01'))
    store.upsertToCache(weightAt(3, '2023-01-02'))

    expect(store.weights().map((weight) => weight.id)).toEqual([2, 3, 1])
  })
})
