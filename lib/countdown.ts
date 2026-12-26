export const target = '2027-01-01T00:00:00+01:00'
export const secondsLeft = (now = Date.now()) => Math.max(0, Math.ceil((Date.parse(target) - now) / 1000))
