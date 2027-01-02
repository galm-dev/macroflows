import { expect, it, vi } from 'vitest'

import { buildChartData } from '~/modules/weight/application/chart/weightChartUtils'
import { type Weight } from '~/modules/weight/domain/weight/weight'
import { buildWeightChartOptions } from '~/sections/weight/components/WeightChartOptions'
import { buildWeightChartSeries } from '~/sections/weight/components/WeightChartSeries'

it('uses the plotted period for progress after leading gaps are omitted', () => {
  const today: Weight[] = [
    {
      __type: 'Weight',
      id: 1,
      user_id: 'test-user',
      weight: 72,
      target_timestamp: new Date(2025, 10, 28),
    },
  ]
  const weightsByPeriod = { yesterday: [], today }
  const polishedData = buildChartData(weightsByPeriod).map((point) => ({
    ...point,
    desiredWeight: 70,
    movingAverage: 72,
  }))
  const calculateWeightProgress = vi.fn(() => null)
  const options = buildWeightChartOptions({
    min: 70,
    max: 72,
    weightsByPeriod,
    polishedData,
    calculateWeightProgress,
    diet: 'cut',
  })

  options.tooltip.custom({
    dataPointIndex: 0,
    w: { config: { series: buildWeightChartSeries(polishedData) } },
  })

  expect(calculateWeightProgress).toHaveBeenCalledWith(today, 70, 'cut')
})
