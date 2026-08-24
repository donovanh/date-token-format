import { tokens } from './lib/tokens'
import { partTokens } from './lib/partTokens'

type Segment = { type: 'token'; key: string } | { type: 'literal'; text: string }

const allTokenKeys = Object.keys(tokens)
// Keys containing non-letter characters (e.g. 'h:mm a', 'date_short') are matched as a whole
const compoundKeys = allTokenKeys.filter((key) => /[^a-zA-Z]/.test(key)).sort((a, b) => b.length - a.length)
// Pure-letter keys are matched by decomposing runs of letters
const letterKeys = allTokenKeys.filter((key) => !/[^a-zA-Z]/.test(key)).sort((a, b) => b.length - a.length)

function isAsciiLetter(char: string): boolean {
  return /[a-zA-Z]/.test(char)
}

function matchCompoundAt(str: string, index: number): string | undefined {
  if (index > 0 && isAsciiLetter(str[index - 1])) {
    return undefined
  }
  return compoundKeys.find((key) => {
    if (!str.startsWith(key, index)) {
      return false
    }
    const next = str[index + key.length]
    return next === undefined || !isAsciiLetter(next)
  })
}

// Split a run of letters into a sequence of token keys, or return undefined
// if the run is not entirely made of tokens (so 'MMMM' matches but 'March' does not)
function decomposeRun(run: string): string[] | undefined {
  if (run === '') {
    return []
  }
  for (const key of letterKeys) {
    if (run.startsWith(key)) {
      const rest = decomposeRun(run.slice(key.length))
      if (rest) {
        return [key, ...rest]
      }
    }
  }
  return undefined
}

function tokenize(formatStr: string): Segment[] {
  const segments: Segment[] = []
  let literal = ''
  const flushLiteral = () => {
    if (literal) {
      segments.push({ type: 'literal', text: literal })
      literal = ''
    }
  }
  let i = 0
  while (i < formatStr.length) {
    const compound = matchCompoundAt(formatStr, i)
    if (compound) {
      flushLiteral()
      segments.push({ type: 'token', key: compound })
      i += compound.length
      continue
    }
    if (isAsciiLetter(formatStr[i])) {
      let j = i
      while (j < formatStr.length && isAsciiLetter(formatStr[j])) {
        j++
      }
      const run = formatStr.slice(i, j)
      const decomposed = decomposeRun(run)
      if (decomposed) {
        flushLiteral()
        for (const key of decomposed) {
          segments.push({ type: 'token', key })
        }
      } else {
        literal += run
      }
      i = j
      continue
    }
    literal += formatStr[i]
    i++
  }
  flushLiteral()
  return segments
}

function processDate(
  date: Date,
  options: Intl.DateTimeFormatOptions,
  locale: string,
  timeZoneName?: 'long' | 'short'
): string {
  return date.toLocaleString(locale, { ...options, timeZoneName })
}

// Format a single date field by picking the matching part from formatToParts,
// so surrounding fields and locale-specific literals are excluded
function processPartToken(
  date: Date,
  key: string,
  locale: string,
  timeZoneName?: 'long' | 'short'
): string {
  const { options, part } = partTokens[key]
  const parts = new Intl.DateTimeFormat(locale, { ...options, timeZoneName }).formatToParts(date)
  const value = parts.find((p) => p.type === part)
  const result = value ? value.value : ''
  if (timeZoneName) {
    const timeZonePart = parts.find((p) => p.type === 'timeZoneName')
    if (timeZonePart) {
      return `${result} ${timeZonePart.value}`
    }
  }
  return result
}

function processTokenString(
  dateObj: Date,
  formatStr: string,
  locale: string,
  timeZoneName?: 'long' | 'short'
): string {
  const segments = tokenize(formatStr)
  const tokenSegments = segments.filter((segment) => segment.type === 'token')
  if (!tokenSegments.length) {
    return formatStr
  }
  const lastTokenIndex = segments.lastIndexOf(tokenSegments[tokenSegments.length - 1])
  return segments
    .map((segment, index) => {
      if (segment.type === 'literal') {
        return segment.text
      }
      // Apply the time zone name once, to the final token only
      const segmentTimeZoneName = index === lastTokenIndex ? timeZoneName : undefined
      if (partTokens[segment.key]) {
        return processPartToken(dateObj, segment.key, locale, segmentTimeZoneName)
      }
      return processDate(dateObj, tokens[segment.key], locale, segmentTimeZoneName)
    })
    .join('')
}

type Format = (
  date: string | Date,
  formatting?: string | Intl.DateTimeFormatOptions,
  localeOverride?: string,
  timeZoneName?: 'long' | 'short'
) => string

export const format: Format = (date, formatting = 'date_short', localeOverride, timeZoneName) => {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  const locale = localeOverride ? localeOverride : typeof window !== 'undefined' ? window.navigator.language : 'en-US'
  if (typeof formatting === 'string') {
    return processTokenString(dateObj, formatting, locale, timeZoneName)
  }
  // Not a string, parse as DateTimeFormatOptions object
  return processDate(dateObj, formatting, locale, timeZoneName)
}

// Legacy
export const formatToken: Format = (date, formatting, localeOverride, timeZoneName) =>
  format(date, formatting, localeOverride, timeZoneName)
