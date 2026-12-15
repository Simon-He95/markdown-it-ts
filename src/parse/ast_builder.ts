import { stockAtxHeading, stockParagraphContent } from './stock_block'

export interface StockAstBuilder<Inline, Block> {
  text: (content: string) => Inline
  strong: (content: string) => Inline
  emphasis: (content: string) => Inline
  code: (content: string) => Inline
  paragraph: (content: string, children: Inline[]) => Block
  heading: (level: number, content: string, children: Inline[]) => Block
}

const plain = /^[\p{L}\p{N} ，。！？、；：]+$/u

function inlineNodes<I, B>(content: string, builder: StockAstBuilder<I, B>): I[] | null {
  if (plain.test(content))
    return [builder.text(content)]

  const children: I[] = []
  let start = 0
  for (const match of content.matchAll(/(\*\*?|\x60)([\p{L}\p{N}]+(?: [\p{L}\p{N}]+)*)\1/gu)) {
    const end = match.index
    const next = end + match[0].length
    if ((end && content[end - 1] !== ' ') || (next < content.length && content[next] !== ' '))
      return null
    if (end > start) {
      const text = content.slice(start, end)
      if (!plain.test(text))
        return null
      children.push(builder.text(text))
    }
    const [, marker, value] = match
    children.push(marker === '**' ? builder.strong(value) : marker === '*' ? builder.emphasis(value) : builder.code(value))
    start = next
  }
  if (start < content.length) {
    const text = content.slice(start)
    if (!plain.test(text))
      return null
    children.push(builder.text(text))
  }
  return children
}

/**
 * Build single-line paragraphs and ATX headings without tokens or JSON.
 * This stock grammar does not run plugins. Use pure callbacks since a later
 * unsupported block can still cause the entire result to be discarded.
 */
export function tryParseStockAst<I, B>(source: string, builder: StockAstBuilder<I, B>): B[] | null {
  // Reject common unsupported constructs before allocating a long prefix.
  if (source.includes('[') || source.includes('<') || source.includes('```') || source.includes('\r'))
    return null

  const blocks: B[] = []
  let pos = 0
  while (pos < source.length) {
    if (source[pos] === '\n') {
      pos++
      continue
    }
    const newline = source.indexOf('\n', pos)
    const end = newline < 0 ? source.length : newline
    const heading = source[pos] === '#' ? stockAtxHeading(source, pos, end) : null
    if (!heading && (source[pos] === ' ' || (end + 1 < source.length && source[end + 1] !== '\n')))
      return null
    const content = heading ? heading.content : stockParagraphContent(source, pos, end)
    const children = inlineNodes(content, builder)
    if (!children)
      return null
    blocks.push(heading ? builder.heading(heading.level, content, children) : builder.paragraph(content, children))
    pos = end + 1
  }
  return blocks
}
