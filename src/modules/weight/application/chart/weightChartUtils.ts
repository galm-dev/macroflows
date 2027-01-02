// Application-level chart utilities for weight evolution
import { type OHLC } from '~/modules/measure/domain/ohlc'
import { type Weight } from '~/modules/weight/domain/weight/weight'
import { WeightsExt } from '~/modules/weight/domain/weight/weightsExt'

/**
 * Type for chart data with OHLC and date, used in buildChartData.
 */
export type WeightChartOHLC = OHLC & { date: string; isInterpolated?: boolean }

/**
 * Interpolates gaps only between periods with recorded weights.
 * @param weightsByPeriod - Record of period label to weights
 * @returns Array of WeightChartOHLC
 */
export function buildChartData(
  weightsByPeriod: Record<string, Weight[]>,
): WeightChartOHLC[] {
  const points: WeightChartOHLC[] = []
  const gaps: string[] = []

  for (const [date, weights] of Object.entries(weightsByPeriod)) {
    const values = WeightsExt.sortedByDate(weights).map((w) => w.weight)
    const open = values[0]
    const close = values.at(-1)
    const previous = points.at(-1)

    if (open === undefined || close === undefined) {
      if (previous) gaps.push(date)
      continue
    }

    // Only fill a gap once a measurement bounds it on the right.
    if (previous && gaps.length > 0) {
      gaps.forEach((gap, index) => {
        const value =
          previous.close +
          ((open - previous.close) * (index + 1)) / (gaps.length + 1)
        points.push({
          date: gap,
          open: value,
          high: value,
          low: value,
          close: value,
          isInterpolated: true,
        })
      })
      gaps.length = 0
    }

    points.push({
      date,
      open,
      high: Math.max(...values),
      low: Math.min(...values),
      close,
    })
  }

  return points
}

/**
 * Returns y-axis config for chart based on min/max values.
 * @param min - Minimum value
 * @param max - Maximum value
 * @returns Y-axis config object
 */
export function getYAxisConfig(min: number, max: number) {
  const diff = max - min + 2
  if (diff <= 2)
    return {
      tickAmount: Math.round(diff * 10),
      decimalsInFloat: 2,
      tickInterval: 0.1,
    }
  if (diff < 4)
    return {
      tickAmount: Math.round(diff * 4),
      decimalsInFloat: 2,
      tickInterval: 0.25,
    }
  if (diff < 10)
    return {
      tickAmount: Math.round(diff * 2),
      decimalsInFloat: 1,
      tickInterval: 0.5,
    }
  if (diff < 20)
    return { tickAmount: Math.ceil(diff), decimalsInFloat: 0, tickInterval: 1 }
  if (diff < 40) {
    return {
      tickAmount: Math.ceil(diff / 2),
      decimalsInFloat: 0,
      tickInterval: 2,
    }
  }
  if (diff < 60) {
    return {
      tickAmount: Math.ceil(diff / 4),
      decimalsInFloat: 0,
      tickInterval: 4,
    }
  }
  return { tickAmount: undefined, decimalsInFloat: 0, tickInterval: undefined }
}
