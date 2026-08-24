// Tokens formatted by selecting a single part from Intl.DateTimeFormat.formatToParts.
// Extra fields in the options help Intl produce the right form (e.g. a padded minute
// needs an hour present), and the unwanted parts are discarded.
interface PartTokens {
  [key: string]: {
    options: Intl.DateTimeFormatOptions
    part: Intl.DateTimeFormatPartTypes
  }
}

export const partTokens: PartTokens = {
  mm: {
    options: { hour: 'numeric', minute: '2-digit' },
    part: 'minute'
  },
  ss: {
    options: { minute: 'numeric', second: '2-digit' },
    part: 'second'
  },
  a: {
    options: { hour: 'numeric', hour12: true },
    part: 'dayPeriod'
  }
}
