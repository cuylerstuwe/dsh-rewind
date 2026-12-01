import { describe, expect, it } from 'vitest'
import { CLIENT_DICTS } from '../src/client/locales.ts'

describe('client copy', () => {
  it('ships only the English dictionary', () => {
    expect(Object.keys(CLIENT_DICTS)).toEqual(['en'])
    expect(Object.values(CLIENT_DICTS.en).every(label => label.trim().length > 0)).toBe(true)
    expect(CLIENT_DICTS.en['popover.impact.restore']).toContain('{path}')
  })
})
