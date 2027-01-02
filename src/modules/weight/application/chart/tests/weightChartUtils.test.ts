import { describe, expect, it } from 'vitest'

import { buildChartData } from '~/modules/weight/application/chart/weightChartUtils'
import { groupWeightsByPeriod } from '~/modules/weight/domain/chart/weightEvolutionDomain'
import { type Weight } from '~/modules/weight/domain/weight/weight'

function measurement(weight: number, day = 1): Weight {
  return {
    __type: 'Weight',
    id: day,
    user_id: 'test-user',
    weight,
    target_timestamp: new Date(Date.UTC(2025, 0, day, 12)),
  }
}

describe('buildChartData', () => {
  it.each([false, true])(
    'plots a single measurement only once for all history (mobile: %s)',
    (isMobile) => {
      const periods = groupWeightsByPeriod([measurement(21)], 'all', isMobile)

      expect(buildChartData(periods)).toEqual([
        expect.objectContaining({ open: 21, high: 21, low: 21, close: 21 }),
      ])
    },
  )

  it.each([false, true])(
    'keeps both measurements twelve days apart in all history (mobile: %s)',
    (isMobile) => {
      const periods = groupWeightsByPeriod(
        [measurement(71, 1), measurement(73, 13)],
        'all',
        isMobile,
      )
      const points = buildChartData(periods)

      expect(points[0]?.open).toBe(71)
      expect(points.at(-1)?.close).toBe(73)
    },
  )

  it('interpolates only between the previous close and the next open', () => {
    const data = buildChartData({
      before: [],
      first: [measurement(72, 2), measurement(71, 1)],
      gap1: [],
      gap2: [],
      last: [measurement(74, 6), measurement(75, 5)],
      after: [],
    })

    expect(data).toEqual([
      { date: 'first', open: 71, high: 72, low: 71, close: 72 },
      {
        date: 'gap1',
        open: 73,
        high: 73,
        low: 73,
        close: 73,
        isInterpolated: true,
      },
      {
        date: 'gap2',
        open: 74,
        high: 74,
        low: 74,
        close: 74,
        isInterpolated: true,
      },
      { date: 'last', open: 75, high: 75, low: 74, close: 74 },
    ])
  })

  it('returns no points without measurements', () => {
    expect(buildChartData({})).toEqual([])
    expect(buildChartData({ first: [], last: [] })).toEqual([])
  })
})
