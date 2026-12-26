// Shared wish links use the positions of these options. Append new entries to preserve old links.
export const closings: Record<string, string> = {
  Friend: 'So glad we get another year of friendship.',
  Mum: 'Thank you for always showing up for me.',
  Dad: 'Thank you for always having my back.',
  Boss: 'Thank you for your guidance this year.',
  'Babe / Boyfriend': 'Here’s to another year of us.',
  Sibling: 'Here’s to more memories together.',
}

export const wishes: Record<string, string[]> = {
  Sweet: [
    'May 2027 be gentle with you and generous with the things that make you smile.',
    'Here’s to slow mornings, loud laughter, and good news that finds you right on time.',
    'May this new year bring more of the people, places, and little moments that feel like home.',
    'May all the love you give come back to you in ways you never expected.',
  ],
  Funny: [
    'In 2027, may your account balance have more commas than your excuses.',
    'May your light stay on, your data last, and your “I’m five minutes away” finally be true.',
    'New year, same us. But this time, let’s actually use those gym memberships.',
    'May your favorite meal turn out perfectly and your group chat plans finally happen.',
  ],
  Prayerful: [
    'May God order your steps, steady your heart, and open the right doors for you in 2027.',
    'May your home know peace, your work bear fruit, and your days be filled with grace.',
    'May you be protected on every journey and held close through every change.',
    'May the prayers you whispered in 2026 become the testimonies you share in 2027.',
  ],
}

export function localWish(tone: string, relationship: string, previous: string) {
  const options = wishes[tone].map(message => message + ' ' + closings[relationship])
  const choices = options.filter(message => message !== previous)
  return choices[Math.floor(Math.random() * choices.length)] ?? options[0]
}

export type SpotType = 'Church' | 'Fireworks' | 'Party' | 'Other'
export const spotTypes: SpotType[] = ['Church', 'Fireworks', 'Party', 'Other']

export const categories = ['Confess', 'Forgive', 'Drop'] as const
export type Category = typeof categories[number]
export type Post = { id: string; category: Category; text: string; local?: boolean }
const entries = [
  'I’m leaving the idea that rest is something I have to earn.',
  'I forgive myself for taking the long way to get here.',
  'I still have half the voice notes I said I’d delete.',
  'Goodbye to saying yes just to keep the peace.',
  'I forgive the friend I never got closure from. I hope we’re both okay.',
  'I told everyone I was journaling. It was actually five drafts in my Notes app.',
  'Dropping the pressure to have the next five years figured out.',
  'I forgive myself for not knowing sooner what I know now.',
  'I was grateful and tired at the same time. Both were true.',
  'Leaving the group chat plans that never leave the group chat.',
  'I forgive the version of me that didn’t ask for help.',
  'I didn’t finish my reading list. I did learn a new favorite recipe.',
  'No more measuring a good day only by how productive it was.',
  'I’m making peace with the plans that changed.',
  'I celebrated the little wins in private. Next year I’m telling my people.',
]
export const samplePosts: Post[] = entries.map((text, index) => ({ id: `sample-${index}`, text, category: (['Drop', 'Forgive', 'Confess'] as const)[index % 3] }))
