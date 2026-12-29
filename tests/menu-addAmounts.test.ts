import { describe, expect, it } from 'vitest'
import { addAmounts } from '../src/menu/addAmounts.ts'

describe('addAmounts', () => {
  it('adds amounts in the same unit, however it is written', () => {
    expect(addAmounts(['2 tbsp', '2 tbsp', '2 tbsp'])).toEqual(['6 tbsp'])
    expect(addAmounts(['600 g', '400g', '50 grams'])).toEqual(['1050 g'])
    expect(addAmounts(['1 cup', '1 cup'])).toEqual(['2 cups'])
    expect(addAmounts(['1 bunch', '2 bunches'])).toEqual(['3 bunches'])
    expect(addAmounts(['2', '3'])).toEqual(['5'])
    expect(addAmounts(['1 tablespoon', '1 tbs', '1 tbsp'])).toEqual(['3 tbsp'])
  })
  it('adds halves and quarters', () => {
    expect(addAmounts(['1/2 cup', '1 1/4 cups'])).toEqual(['1 3/4 cups'])
    expect(addAmounts(['½ cup', '1½ cups'])).toEqual(['2 cups'])
    expect(addAmounts(['1/3 cup', '1/3 cup'])).toEqual(['2/3 cup'])
    expect(addAmounts(['0.5 kg', '1 kg'])).toEqual(['1.5 kg'])
  })
  it('keeps different units apart, and leaves what it cannot add as typed', () => {
    expect(addAmounts(['600 g', '1 kg', '400 g'])).toEqual(['1000 g', '1 kg'])
    expect(addAmounts(['a handful', '2 x 400 g tins', '2 x 400 g tins', '1 tin'])).toEqual(['a handful', '2 x 400 g tins', '2 x 400 g tins', '1 tin'])
    expect(addAmounts(['1 Large'])).toEqual(['1 Large'])
    expect(addAmounts(['1-2 cloves', '1/0 cup'])).toEqual(['1-2 cloves', '1/0 cup'])
    expect(addAmounts(['2 large', '1 large'])).toEqual(['2 large', '1 large'])
    expect(addAmounts(['1 T', '1 t'])).toEqual(['1 T', '1 t'])
    expect(addAmounts(['4 oz', '4 oz'])).toEqual(['8 oz'])
    expect(addAmounts(['1 box', '2 boxes'])).toEqual(['3 boxes'])
    expect(addAmounts([])).toEqual([])
  })
})
