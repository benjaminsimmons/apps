import { describe, expect, it } from 'vitest'
import { STOP_WORDS, ingredientKey, matchItem, nameWords, singular } from '../src/menu/match.ts'

const WEEK = ['beef mince', 'spaghetti', 'tinned tomato', 'chicken thigh', 'broccoli', 'rice', 'cos lettuce', 'cherry tomato', 'frozen fish fillet', 'oven chip']

describe('menu match', () => {
  it('singular', () => {
    expect(singular('tomatoes')).toBe('tomato')
    expect(singular('potatoes')).toBe('potato')
    expect(singular('berries')).toBe('berry')
    expect(singular('thighs')).toBe('thigh')
    expect(singular('eggs')).toBe('egg')
    expect(singular('cos')).toBe('cos')
    expect(singular('glass')).toBe('glass')
    expect(singular('rice')).toBe('rice')
    expect(singular('pies')).toBe('pie')
  })
  it('words', () => {
    expect(STOP_WORDS).toEqual(['a', 'an', 'the', 'of', 'some', 'and', 'pack', 'packet', 'bag', 'tin', 'fresh'])
    expect(nameWords(' Leg of LAMB ')).toEqual(['leg', 'lamb'])
    expect(nameWords('Cherry tomatoes')).toEqual(['cherry', 'tomato'])
    expect(nameWords('Stir-fry')).toEqual(['stir', 'fry'])
    expect(nameWords('A bag of fresh spinach')).toEqual(['spinach'])
    expect(nameWords('2 minute noodles')).toEqual(['2', 'minute', 'noodle'])
  })
  it('key', () => {
    expect(ingredientKey('Chicken  Thighs')).toBe('chicken thigh')
    expect(ingredientKey('Beef mince')).toBe('beef mince')
    expect(ingredientKey('Cos lettuce')).toBe('cos lettuce')
    expect(ingredientKey(' The ')).toBe('the')
  })
  it('match-exact', () => {
    expect(matchItem('chicken thighs', ['chicken thigh', 'chicken stock'])).toBe('chicken thigh')
    expect(matchItem('Cherry Tomatoes', WEEK)).toBe('cherry tomato')
  })
  it('match-words', () => {
    expect(matchItem('mince meat', ['beef mince', 'cos lettuce'])).toBe('beef mince')
    expect(matchItem('mince meat', WEEK)).toBe('beef mince')
    expect(matchItem('chicken', WEEK)).toBe('chicken thigh')
    expect(matchItem('lettuce', WEEK)).toBe('cos lettuce')
    expect(matchItem('the fish', WEEK)).toBe('frozen fish fillet')
    expect(matchItem('tinned tomatoes', WEEK)).toBe('tinned tomato')
  })
  it('match-none', () => {
    expect(matchItem('tomatoes', WEEK)).toBeNull()
    expect(matchItem('milk', ['beef mince'])).toBeNull()
    expect(matchItem('the', WEEK)).toBeNull()
    expect(matchItem('chicken', ['chicken thigh', 'chicken stock'])).toBeNull()
    expect(matchItem('chicken', [])).toBeNull()
  })
})
