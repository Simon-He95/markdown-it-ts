import type { StockAstBuilder } from '../src/experimental'
import { describe, expect, it } from 'vitest'
import { tryParseStockAst } from '../src/experimental'

const builder: StockAstBuilder<string, string[]> = {
  text: s => s,
  strong: s => 'strong ' + s,
  emphasis: s => 'em ' + s,
  code: s => 'code ' + s,
  heading: (level, _, children) => [String(level), ...children],
  paragraph: (_, children) => children,
}

describe('direct stock AST', () => {
  it('builds caller-owned blocks without a token representation', () => {
    expect(tryParseStockAst('## Title ##\n你好 **Vue** and *more*\n\nUse `x`\n', builder)).toEqual([
      ['2', 'Title'],
      ['你好 ', 'strong Vue', ' and ', 'em more'],
      ['Use ', 'code x'],
    ])
    expect(tryParseStockAst('', builder)).toEqual([])
  })

  it.each(['a\nb', 'a\n\n- b', 'x **open', '***nested***', 'a *b*c', 'x [a](b)', 'a &amp;', '    code', 'x\r\n', 'a\n# header'])('declines %j', (s) => {
    expect(tryParseStockAst(s, builder)).toBeNull()
  })
})
