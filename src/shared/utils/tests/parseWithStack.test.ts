import { describe, expect, it } from 'vitest'
import { z, ZodError } from 'zod/v4'

import { parseWithStack } from '~/shared/utils/parseWithStack'

describe('parseWithStack', () => {
  it('returns the transformed schema output', () => {
    const schema = z.string().transform((value) => value.length)

    expect(parseWithStack(schema, 'food')).toBe(4)
  })

  it('includes nested validation issues in a standard Error', () => {
    const schema = z.object({ weights: z.array(z.number()) })

    try {
      parseWithStack(schema, { weights: ['invalid'] })
      expect.fail('Expected validation to fail')
    } catch (error) {
      expect(error).toBeInstanceOf(Error)
      expect(error).not.toBeInstanceOf(ZodError)
      expect(error).toMatchObject({
        issues: [
          expect.objectContaining({
            code: 'invalid_type',
            path: ['weights', 0],
          }),
        ],
      })
    }
  })

  it('preserves the original Zod message, stack and issues', () => {
    const originalError = new ZodError([
      {
        code: 'custom',
        path: ['name'],
        message: 'Name is required',
        input: undefined,
      },
    ])
    originalError.stack = 'original validation stack'
    const schema = z.preprocess(() => {
      throw originalError
    }, z.string())

    try {
      parseWithStack(schema, null)
      expect.fail('Expected validation to fail')
    } catch (error) {
      expect(error).toBeInstanceOf(Error)
      expect(error).not.toBeInstanceOf(ZodError)
      expect(error).not.toBe(originalError)
      expect(error).toMatchObject({
        message: originalError.message,
        stack: originalError.stack,
        issues: originalError.issues,
      })
    }
  })

  it('rethrows non-Zod errors unchanged', () => {
    const originalError = new Error('Transform failed')
    const schema = z.string().transform(() => {
      throw originalError
    })

    try {
      parseWithStack(schema, 'food')
      expect.fail('Expected transform to fail')
    } catch (error) {
      expect(error).toBe(originalError)
    }
  })
})
