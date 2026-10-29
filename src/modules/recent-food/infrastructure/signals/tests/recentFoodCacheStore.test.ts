import { beforeEach, describe, expect, it } from 'vitest'

import { type RecentFood } from '~/modules/recent-food/domain/recentFood'
import { recentFoodCacheStore } from '~/modules/recent-food/infrastructure/signals/recentFoodCacheStore'

function recentFoodAt(id: number, date: string): RecentFood {
  return {
    id,
    user_id: 'test-user',
    type: 'food',
    reference_id: id,
    last_used: new Date(date),
    times_used: 1,
    __type: 'RecentFood',
  }
}

describe('recentFoodCacheStore', () => {
  beforeEach(() => recentFoodCacheStore.clearCache())

  it.each([
    [1, '2023-01-03'],
    [2, '2022-12-31'],
  ] as const)('reorders an updated last use for food %s', (id, date) => {
    const original = Object.freeze([
      recentFoodAt(2, '2023-01-02'),
      recentFoodAt(1, '2023-01-01'),
    ])
    recentFoodCacheStore.setRecentFoods(original)
    const updated = recentFoodAt(id, date)

    recentFoodCacheStore.upsertToCache(updated)

    const foods = recentFoodCacheStore.recentFoods()
    expect(foods.map((food) => food.id)).toEqual([1, 2])
    expect(foods.find((food) => food.id === id)).toBe(updated)
    expect(original.map((food) => food.id)).toEqual([2, 1])
    expect(original.map((food) => food.last_used.toISOString())).toEqual([
      '2023-01-02T00:00:00.000Z',
      '2023-01-01T00:00:00.000Z',
    ])
  })

  it('inserts a new food with the most recent first', () => {
    recentFoodCacheStore.upsertToCache(recentFoodAt(1, '2023-01-01'))
    recentFoodCacheStore.upsertToCache(recentFoodAt(2, '2023-01-03'))
    recentFoodCacheStore.upsertToCache(recentFoodAt(3, '2023-01-02'))

    expect(recentFoodCacheStore.recentFoods().map((food) => food.id)).toEqual([
      2, 3, 1,
    ])
  })
})
