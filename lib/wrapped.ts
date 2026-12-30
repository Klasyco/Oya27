export const creditOptions = ['Family', 'God', 'Friends', 'Myself', 'Work', 'A stranger', 'A pet', 'All of the above']

// Each row has a default title, a gentler one and a more ambitious one.
const titles = {
  Sapa: ['Certified Sapa Survivor', 'Soft Life on a Budget', 'From Sapa to Surplus'],
  NEPA: ['Powered Through the Blackouts', 'Candlelight and Calm', 'Full Power Ahead'],
  Heartbreak: ['Back on My Feet', 'My Heart Is Healing', 'My Comeback Era'],
  School: ['Grade-A Survivor', 'Finally on Break', 'Top of My Class'],
  Work: ['Out of Office, In My Era', 'Signed Out and Smiling', 'Ready for the Next Role'],
  'All of the above': ['Plot Twist Champion', 'Finally Catching My Breath', 'Still Here, Still Going'],
  Traffic: ['Traffic Survival Champion', 'Taking the Scenic Route', 'Finally in the Fast Lane'],
  'Family Pressure': ['Family Meeting Survivor', 'Protecting My Peace', 'Writing My Own Rules'],
  Health: ['One Day at a Time', 'Making Room for Rest', 'Stronger at My Own Pace'],
  Business: ['Kept the Doors Open', 'Finding Balance in Business', 'Building My Own Empire'],
  Loss: ['Carrying Love Forward', 'Giving Grief Its Time', 'Finding My Feet Again'],
  'Long Distance': ['Closer Than the Miles', 'Love Across Time Zones', 'Closing the Distance'],
  'Growing Up': ['Adulting in Progress', 'Growing at My Own Pace', 'Doing Life My Way'],
} as const

// Pick a column from the survival row or use an energy-specific title.
const energyRules = {
  'Soft Life': 1,
  Focus: 0,
  Money: 2,
  Peace: 1,
  'No Gree': 2,
  Love: 'Leading With Love',
  Health: 'Taking Care of Me',
  Adventure: 'Ready for the Unknown',
  Faith: 'Walking by Faith',
  Discipline: 'Showing Up Every Day',
  'Bold Moves': 2,
  Rest: 1,
  Gratitude: 'Counting My Blessings',
  Legacy: 'Building Something That Lasts',
} as const

export type WrappedSurvived = keyof typeof titles
export type WrappedEnergy = keyof typeof energyRules

export const survivedOptions = Object.keys(titles)
export const energyOptions = Object.keys(energyRules)

export function wrappedTitle(survived: string, energy: string) {
  if (!Object.hasOwn(titles, survived)) return survived === 'A setback' ? 'Still Standing' : 'Ready for What’s Next'
  const row = titles[survived as keyof typeof titles]
  const rule = Object.hasOwn(energyRules, energy) ? energyRules[energy as keyof typeof energyRules] : 0
  if (typeof rule === 'number') return row[rule]
  if (survived === 'Loss' || survived === 'Health') return row[0]
  return rule
}
