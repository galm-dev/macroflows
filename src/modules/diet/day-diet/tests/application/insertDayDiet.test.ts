import { beforeEach, describe, expect, it, vi } from 'vitest'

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
import { registerToast } from '~/modules/toast/application/toastQueue'

vi.mock('~/shared/config/env', () => ({
  default: {},
  isDevelopment: () => false,
}))

vi.mock('~/shared/supabase/supabase', () => ({
  supabase: {},
  registerSubapabaseRealtimeCallback: vi.fn(),
}))

vi.mock('~/modules/toast/application/toastQueue', () => ({
  registerToast: vi.fn(),
  killToast: vi.fn(),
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
    // Stays pending so the cache-management fetch cannot race the insert
    fetchDayDietByUserIdAndTargetDay: () => new Promise(() => {}),
    fetchDayDietsByUserIdBeforeDate: vi.fn(async () => []),
    fetchDayDietById: vi.fn(async () => null),
    insertDayDiet,
    updateDayDietById: vi.fn(async () => null),
    deleteDayDietById: vi.fn(async () => undefined),
  }

  const authUseCases = createTestContainer().authUseCases()

  return createDayUseCases({
    authUseCases: () => authUseCases,
    dayRepository: createDayDietRepository({ supabaseDayGateway: gateway }),
    createDayDietRealtimeService: () => ({
      initializeDayDietRealtime: vi.fn(),
    }),
  })
}

const errorToasts = () =>
  vi
    .mocked(registerToast)
    .mock.calls.filter(([toast]) => toast.options.type === 'error')

beforeEach(() => {
  vi.mocked(registerToast).mockClear()
})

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
      expect(errorToasts()).toHaveLength(1)
    })
  })
})

describe('copyDay', () => {
  const sourceDay = promoteDayDiet(
    { ...newDay, target_day: '2026-01-01' },
    { id: 6 },
  )

  it.each([
    { reason: 'the source day is missing', previousDays: [] },
    {
      reason: 'the source day is invalid',
      previousDays: [Object.assign({}, sourceDay, { meals: null })],
    },
  ])('shows one error toast when $reason', async ({ previousDays }) => {
    const insertDayDiet = vi.fn<DayGateway['insertDayDiet']>()
    const dayUseCases = setup(insertDayDiet)
    const { copyDay } = createCopyDayOperations({
      dayUseCases: () => dayUseCases,
    })

    await expect(
      copyDay({ fromDay: '2026-01-01', toDay: TARGET_DAY, previousDays }),
    ).rejects.toThrow()
    expect(errorToasts()).toHaveLength(1)
    expect(insertDayDiet).not.toHaveBeenCalled()
  })
})
