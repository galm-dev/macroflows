import { describe, expect, it, vi } from 'vitest'

import { createTestContainer } from '~/di/container'
import { createCreateBlankDay } from '~/modules/diet/day-diet/application/usecases/createBlankDay'
import { createDayUseCases } from '~/modules/diet/day-diet/application/usecases/dayUseCases'
import { createCopyDayOperations } from '~/modules/diet/day-diet/application/usecases/useCopyDayOperations'
import {
  createNewDayDiet,
  type DayDiet,
  promoteDayDiet,
} from '~/modules/diet/day-diet/domain/dayDiet'
import { type DayGateway } from '~/modules/diet/day-diet/domain/dayDietGateway'
import { createDayDietRepository } from '~/modules/diet/day-diet/infrastructure/dayDietRepository'

vi.mock('~/shared/config/env', () => ({
  default: {},
  isDevelopment: () => false,
}))

vi.mock('~/shared/supabase/supabase', () => ({
  supabase: {},
  registerSubapabaseRealtimeCallback: vi.fn(),
}))

const USER_ID = 'user-1'
const TARGET_DAY = '2026-01-02'

const newDay = createNewDayDiet({
  user_id: USER_ID,
  target_day: TARGET_DAY,
  meals: [],
})

function setup(insertDayDiet: DayGateway['insertDayDiet']) {
  const gateway: DayGateway = {
    fetchDayDietByUserIdAndTargetDay: vi.fn(async () => null),
    fetchDayDietsByUserIdBeforeDate: vi.fn(async () => []),
    fetchDayDietById: vi.fn(async () => null),
    insertDayDiet,
    updateDayDietById: vi.fn(async () => null),
    deleteDayDietById: vi.fn(async () => undefined),
  }

  return createDayUseCases({
    authUseCases: () => createTestContainer().authUseCases(),
    dayRepository: createDayDietRepository({ supabaseDayGateway: gateway }),
    createDayDietRealtimeService: () => ({
      initializeDayDietRealtime: vi.fn(),
    }),
  })
}

describe('insertDayDiet', () => {
  it('returns the inserted day and caches it', async () => {
    const inserted: DayDiet = promoteDayDiet(newDay, { id: 7 })
    const dayUseCases = setup(async () => inserted)
    dayUseCases.setTargetDay(TARGET_DAY)

    await expect(dayUseCases.insertDayDiet(newDay)).resolves.toEqual(inserted)
    expect(dayUseCases.currentDayDiet()).toEqual(inserted)
  })

  describe('when the gateway fails', () => {
    const failure = new Error('insert failed')
    const failingUseCases = () =>
      setup(async () => {
        throw failure
      })

    it('rejects and leaves the cache untouched', async () => {
      const dayUseCases = failingUseCases()
      dayUseCases.setTargetDay(TARGET_DAY)

      await expect(dayUseCases.insertDayDiet(newDay)).rejects.toBe(failure)
      expect(dayUseCases.currentDayDiet()).toBeNull()
    })

    it('makes createBlankDay reject', async () => {
      const dayUseCases = failingUseCases()
      const createBlankDay = createCreateBlankDay({
        dayUseCases: () => dayUseCases,
      })

      await expect(createBlankDay(USER_ID, TARGET_DAY)).rejects.toBe(failure)
    })

    it('makes copyDay reject', async () => {
      const dayUseCases = failingUseCases()
      const { copyDay } = createCopyDayOperations({
        dayUseCases: () => dayUseCases,
      })
      const previousDay = promoteDayDiet(
        { ...newDay, target_day: '2026-01-01' },
        { id: 6 },
      )

      await expect(
        copyDay({
          fromDay: '2026-01-01',
          toDay: TARGET_DAY,
          previousDays: [previousDay],
        }),
      ).rejects.toBe(failure)
    })
  })
})
