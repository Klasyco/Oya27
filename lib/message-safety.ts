export const phone = /\+?\p{Nd}(?:[\s()./\p{Pd}]*\p{Nd}){9}/u
export const abuse = /\b(?:nigg(?:er|a)s?|fagg?ots?|kikes?|chinks?|spics?|trann(?:y|ies)|retards?|cunts?|bitch(?:es)?|motherfuckers?|fuck(?:ing|ed|ers?)?|assholes?|whores?|sluts?)\b/i
export const explicit = /\b(?:porn(?:o|ography)?|xxx videos?|blowjobs?|handjobs?|anal sex|oral sex|sex tapes?|sexting|(?:send|sell|buy|share|leak)(?: me| your| my)? nudes?)\b/i
export const threat = /\b(?:kill yourself|go die|kys|(?:kill|shoot|stab|rape|murder|bomb) (?:you|your family)|i(?:'ll| will| am going to| am gonna| want to) (?:kill|shoot|stab|rape|murder|bomb) \w+|(?:i'll|i will|i'm going to|i'm gonna) hurt you|you(?:'ll| will) die)\b/i
export const wishLimit = 240

export function wishError(text: string) {
  const value = text.normalize('NFKC').replace(/\p{Cf}/gu, '').trim()
  if (!value) return 'Write a wish before making your card.'
  if (Array.from(value).length > wishLimit) return 'Keep your wish to 240 characters.'
  if (phone.test(value)) return 'Please remove phone numbers from your wish.'
  const words = value.replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
  if (abuse.test(words) || explicit.test(words) || threat.test(words)) return 'Please rephrase your wish before sharing.'
  return ''
}

