import { format, formatToken, Presets } from '.'

describe('format', () => {
  const date = new Date('2021-08-27T12:34:56')
  const originalLanguage = window.navigator.language
  let languageGetter: jest.SpyInstance
  let windowSpy: jest.SpyInstance

  beforeEach(() => {
    languageGetter = jest.spyOn(window.navigator, 'language', 'get')
    windowSpy = jest.spyOn(window, 'window', 'get')
  })

  afterEach(() => {
    languageGetter.mockReturnValue(originalLanguage)
    windowSpy.mockRestore()
  })

  describe('date strings', () => {
    it('should accept a valid date string', () => {
      expect(format('2021-08-27', 'EEEE', 'en-US')).toEqual('Friday')
    })

    it('should handle an invalid date string', () => {
      expect(format('Last Tuesday', 'EEEE', 'en-US')).toEqual('Invalid Date')
    })
  })

  describe('presets', () => {
    it('should handle preset date', () => {
      expect(format(date, Presets.DATE_SHORT)).toEqual('8/27/2021')
    })

    it('should handle preset time', () => {
      expect(format(date, Presets.TIME)).toEqual('12:34 PM')
    })

    it('should handle preset datetime', () => {
      expect(format(date, Presets.DATETIME_SHORT)).toEqual('8/27/2021, 12:34 PM')
    })

    it('should display a time zone', () => {
      expect(format(date, Presets.DATE_SHORT, 'en-US', 'short')).toEqual('8/27/2021, UTC')
    })
  })

  describe('DateTimeFormat options', () => {
    it('should accept options', () => {
      expect(format(date, { weekday: 'long' })).toEqual('Friday')
    })
  })

  describe('tokens', () => {
    it('should handle no format being given', () => {
      expect(format(date)).toEqual('8/27/2021')
    })

    it('should return the string unchanged when no tokens are found', () => {
      expect(format(date, 'foo')).toEqual('foo')
    })

    it('should leave literal words containing token letters untouched', () => {
      expect(format(date, 'Meeting at h:mm a', 'en-US')).toEqual('Meeting at 12:34 PM')
    })

    it('should not treat underscores or dots as wildcards in tokens', () => {
      expect(format(date, 'h:mm:ss_SSS', 'en-US')).toEqual('12:34:56 PM_000')
    })

    it('should format with a single token', () => {
      const token = 'EEE'
      expect(format(date, token)).toEqual('Fri')
    })

    it('should format with multiple tokens', () => {
      const token = 'EEE dd'
      expect(format(date, token)).toEqual('Fri 27')
    })

    it('should format with multiple tokens including other text', () => {
      const token = 'MMMM, EEEE'
      expect(format(date, token)).toEqual('August, Friday')
    })

    it('should format with more than 9 tokens', () => {
      const token = 'yy yyyy MMMM MMM MM M dd d EEEE EEE EE HH H h mm m ss s a yyyy'
      expect(format(date, token)).toEqual('21 2021 August Aug 08 8 27 27 Friday Fri F 12 12 12 PM 34 34 56 56 PM 2021')
    })
  })

  // Locales
  describe('locales', () => {
    it('should use the browser locale if no locale given', () => {
      languageGetter.mockReturnValue('fr')
      const token = 'EEE'
      expect(format(date, token)).toEqual('ven.')
    })

    it('should use the default locale if no browser locale given', () => {
      languageGetter.mockReturnValue(undefined)
      const token = 'EEE'
      expect(format(date, token)).toEqual('Fri')
    })

    it('should use the default locale if no window defined', () => {
      windowSpy.mockImplementation(undefined)
      const token = 'EEE'
      expect(format(date, token)).toEqual('Fri')
    })

    it('should format token by locale', () => {
      const token = 'MMMM'
      expect(format(date, token, 'fr-FR')).toEqual('août')
    })

    it('should format multiple tokens by locale', () => {
      const token = 'EEEE dd MMMM'
      expect(format(date, token, 'fr-FR')).toEqual('vendredi 27 août')
    })

    it('should format single digit hours with locale', () => {
      const token = 'h'
      expect(format(new Date('2021-08-27T08:34:56'), token, 'en-GB')).toEqual('8 am')
      expect(format(new Date('2021-08-27T14:34:56'), token, 'en-GB')).toEqual('2 pm')
    })

    it('should format hours with 2 digits by locale', () => {
      const token = 'HH'
      expect(format(new Date('2021-08-27T08:34:06'), token, 'ar-EG')).toEqual('٠٨')
    })

    it('should format minutes with 2 digits by locale', () => {
      const token = 'mm'
      expect(format(new Date('2021-08-27T08:04:06'), token, 'ar-EG')).toEqual('٠٤')
    })

    it('should format seconds with 2 digits by locale', () => {
      const token = 'ss'
      expect(format(new Date('2021-08-27T08:04:06'), token, 'ar-EG')).toEqual('٠٦')
    })

    it('should format hours as 00 at midnight', () => {
      expect(format(new Date('2021-08-27T00:30:00'), 'H', 'en-US')).toEqual('00')
      expect(format(new Date('2021-08-27T00:30:00'), 'HH', 'en-US')).toEqual('00')
    })
  })

  // am / pm
  describe('am / pm', () => {
    it('should format am/pm by ko locale', () => {
      const token = 'a'
      expect(format(date, token, 'ko')).toEqual('오후')
    })

    it('should format am/pm by ar locale', () => {
      const token = 'a'
      expect(format(date, token, 'ar')).toEqual('م')
    })

    it('should format am/pm by unknown locale', () => {
      const token = 'a'
      expect(format(date, token, 'cn')).toEqual('PM')
    })

    it('should format am/pm by fa locale', () => {
      const token = 'a'
      expect(format(date, token, 'fa')).toEqual('بعدازظهر')
    })

    it('should format am/pm by af locale', () => {
      const token = 'a'
      expect(format(date, token, 'af')).toEqual('nm.')
    })

    it('should format am/pm by en-GB locale', () => {
      const token = 'a'
      expect(format(date, token, 'en-GB')).toEqual('pm')
    })

    it('should format am/pm by en-GB locale', () => {
      const token = 'a'
      expect(format(date, token, 'bo-CN')).toEqual('ཕྱི་དྲོ་')
    })

    it('should present am/pm am/pm by ja-JP locale', () => {
      const token = 'a'
      expect(format(date, token, 'ja-JP')).toEqual('午後')
    })
  })

  describe('with timeZoneName', () => {
    it('displays a short time zone', () => {
      expect(format(date, 'h:mm:ss', 'en-US', 'short')).toEqual('12:34:56 PM UTC')
      expect(format(date, 'EEE', 'en-US', 'short')).toEqual('Fri, UTC')
    })

    it('displays a long time zone', () => {
      expect(format(date, 'h:mm:ss', 'en-US', 'long')).toEqual('12:34:56 PM Coordinated Universal Time')
      expect(format(date, 'EEE', 'en-US', 'long')).toEqual('Fri, Coordinated Universal Time')
    })

    it('displays the time zone once for multi-token strings', () => {
      expect(format(date, 'd MMM h:mm', 'en-US', 'short')).toEqual('27 Aug 12:34 PM UTC')
    })
  })

  // All the formats
  describe('all formats', () => {
    const allFormatsTestDate = new Date('2021-08-07T02:04:06.789')
    const tokens = {
      date_short: '8/7/2021',
      yyyy: '2021',
      yy: '21',
      MMMM: 'August',
      MMM: 'Aug',
      MM: '08',
      M: '8',
      dd: '07',
      d: '7',
      EEEE: 'Saturday',
      EEE: 'Sat',
      EE: 'S',
      'HH:mm': '02:04',
      'h:mm': '2:04 AM',
      'hh:mm a': '2:04 AM',
      'h:mm a': '2:04 AM',
      'HH:mm:ss': '02:04:06',
      'H:mm:ss': '02:04:06',
      'h:mm:ss': '2:04:06 AM',
      'h:mm:ss.SSS': '2:04:06.789 AM',
      'h:mm:ss.SS': '2:04:06.78 AM',
      'h:mm:ss.S': '2:04:06.7 AM',
      HH: '02',
      H: '02',
      h: '2 AM',
      mm: '04',
      m: '4',
      ss: '06',
      s: '6',
      SSS: '789',
      SS: '78',
      S: '7',
      a: 'AM'
    }

    for (const [token, expectedValue] of Object.entries(tokens)) {
      it(`should format ${token}`, () => {
        expect(format(allFormatsTestDate, token)).toEqual(expectedValue)
      })
    }
  })
})

describe('formatToken', () => {
  const date = new Date('2021-08-27T12:34:56')

  it('should run via format', () => {
    const token = 'EEE'
    expect(formatToken(date, token)).toEqual('Fri')
  })
})
