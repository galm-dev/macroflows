import { describe, expect, it } from 'vitest'

import { isPrereleaseVersion, toStableUrl } from '~/shared/config/stableVersion'

describe('isPrereleaseVersion', () => {
  it.each([
    'v0.16.0-rc.502',
    'v0.16.0-canary.1',
    'v0.16.0-dev.502.3+issue1455',
  ])('accepts %s', (version) => {
    expect(isPrereleaseVersion(version)).toBe(true)
  })

  it('rejects a stable release', () => {
    expect(isPrereleaseVersion('v0.15.0')).toBe(false)
  })
})

describe('toStableUrl', () => {
  it('keeps the path and query', () => {
    const current = new URL('https://macroflows.vercel.app/diet?day=2027-01-02')

    expect(toStableUrl(current)).toBe(
      'https://macroflows-stable.vercel.app/diet?day=2027-01-02',
    )
  })

  it('does not carry the session tokens a login leaves in the hash', () => {
    const current = new URL(
      'https://macroflows.vercel.app/#access_token=a&refresh_token=b',
    )

    expect(toStableUrl(current)).toBe('https://macroflows-stable.vercel.app/')
  })

  it('never leaves the stable host, even for a path that looks like one', () => {
    const current = new URL('https://macroflows.vercel.app//example.com/diet')

    expect(new URL(toStableUrl(current)).host).toBe(
      'macroflows-stable.vercel.app',
    )
  })
})
