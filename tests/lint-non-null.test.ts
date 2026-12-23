import { describe, expect, it } from 'vitest'
import { ESLint } from 'eslint'

// The builder rules (spec/STANDARD.md) forbid non-null assertions in the code Qwen writes; the lint holds src/ to it.
const lint = async (filePath: string, code: string) => {
  const [result] = await new ESLint().lintText(code, { filePath })
  return result.messages.filter((m) => m.ruleId === '@typescript-eslint/no-non-null-assertion')
}

describe('the non-null assertion rule', () => {
  it('fails a file under src/ that uses x!', async () => {
    const found = await lint('src/planner/sample.ts', 'export const first = (xs: number[]) => xs.find((x) => x > 1)!\n')
    expect(found).toHaveLength(1)
    expect(found[0].severity).toBe(2)
  })

  it('passes the same file written with a check', async () => {
    const found = await lint('src/planner/sample.ts', 'export const first = (xs: number[]) => xs.find((x) => x > 1) ?? 0\n')
    expect(found).toHaveLength(0)
  })
})
