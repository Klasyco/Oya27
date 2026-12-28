import 'server-only'
import type { WrappedEnergy, WrappedSurvived } from './wrapped'

// The last two options in each group also suit a year marked by loss or illness.
const byEnergy: Record<WrappedEnergy, string[]> = {
  'Soft Life': [
    'Soft Life Loading', 'Minister of Enjoyment', 'Small Chops, Big Comfort',
    'Less Wahala, More Enjoyment', 'Soft Life on Purpose',
    'Making Room for Ease', 'Choosing a Gentler Pace',
  ],
  Focus: [
    'Eyes on the Prize', 'Distractions on Mute', 'Locked In for 2027',
    'One Goal, Full Chest', 'Head Down, Standards High',
    'One Thing at a Time', 'Clearer About What Matters',
  ],
  Money: [
    'Money Mindset Loading', 'Steady Money Moves', 'Credit Alert Enthusiast',
    'Budget With Big Ambitions', 'More Commas, Less Drama',
    'Building a Safety Net', 'Saving for Tomorrow',
  ],
  Peace: [
    'Peace Is My Portion', 'Chief Peace Officer', 'Wahala on Silent',
    'My Peace Has Security', 'Calm Looks Good on Me',
    'Finding My Quiet Corner', 'Peace at My Pace',
  ],
  'No Gree': [
    'No Gree For 2027', 'Pressure Met Its Match', 'Full Chest Activated',
    'Omo, I Still Stand', 'Comeback With Receipts',
    'Keeping My Head Up', 'Quiet Courage, Steady Steps',
  ],
  Love: [
    'Love Looks Good Here', 'Heart Open for Business', 'Lover Era Loading',
    'Love With Full Chest', 'Butterflies With Standards',
    'Letting Love In', 'Held by My People',
  ],
  Health: [
    'Health Is My Wealth', 'My Wellbeing Comes First', 'More Sleep, More Life',
    'Stronger at My Pace', 'Taking Care of Me',
    'Listening to My Body', 'Small Steps Toward Balance',
  ],
  Adventure: [
    'Passport Ready, Bags Packed', 'Outside With a Plan', 'New Roads Calling',
    'Chief Explorer of Enjoyment', 'Next Stop, Somewhere New',
    'Finding Wonder Close to Home', 'Open to New Paths',
  ],
  Faith: [
    'Grace Found Me', 'God Carried Me', 'Faith With Full Chest',
    'Walking Into My Testimony', 'Powered by Prayer',
    'Grace for Each Day', 'Holding On to Faith',
  ],
  Discipline: [
    'Small Small, Every Day', 'Chairperson of Consistency', 'Routine With Receipts',
    'Less Talk, More Practice', 'Showing Up on Schedule',
    'Steady Through the Seasons', 'One Habit at a Time',
  ],
  'Bold Moves': [
    'Audacity With a Plan', 'Big Moves Loading', 'Courage Took the Mic',
    'Main Character With Receipts', 'Betting on Myself',
    'Brave Enough to Begin', 'Ready for Another Step',
  ],
  Rest: [
    'Booked for Bedtime', 'Do Not Disturb Season', 'National Treasure on Leave',
    'Siesta Hall of Fame', 'Rest Is on Schedule',
    'Giving Myself a Break', 'Room to Breathe Again',
  ],
  Gratitude: [
    'Thankful With Full Chest', 'Counting My Blessings', 'Grateful for the Little Things',
    'Reasons to Say Thank You', 'Joy in the Details',
    'Thankful for My People', 'Holding the Good Close',
  ],
  Legacy: [
    'Building Beyond Myself', 'My Name, My Story', 'Making the Ancestors Proud',
    'Big Dreams, Deep Roots', 'Writing Tomorrow’s History',
    'Carrying the Good Forward', 'Planting Seeds for Tomorrow',
  ],
}

const bySurvived: Record<WrappedSurvived, string[]> = {
  Sapa: [
    'Certified Sapa Survivor', 'Sapa Met Its Match', 'Budget Stretching Champion',
    'Small Change, Big Plans', 'Sapa School Graduate',
    'Made It on a Budget', 'Resourceful Under Pressure',
  ],
  NEPA: [
    'National Power Bank Ambassador', 'NEPA Tried, I Shone', 'Full Charge by Grace',
    'Candlelight Hall of Fame', 'Up NEPA Veteran',
    'Powered Through the Blackouts', 'Still Glowing After Dark',
  ],
  Heartbreak: [
    'Back on My Feet', 'My Heart, My Pace', 'Choosing Myself Again',
    'From Heartbreak to Hope', 'A Little More Whole',
    'Learning to Trust Again', 'Making Space for Healing',
  ],
  School: [
    'Semester Survival Specialist', 'Assignment Deadline Acrobat', 'Book Smart, Street Ready',
    'Group Project Peacekeeper', 'Distinction in Showing Up',
    'Learning Beyond the Classroom', 'One Semester Wiser',
  ],
  Work: [
    'Deadline Day Hero', 'Survived Another Quick Call', 'Keeper of the Spreadsheets',
    'Inbox Zero in Spirit', 'Meeting Marathon Medalist',
    'More Than My Job', 'Clocked In, Levelled Up',
  ],
  'All of the above': [
    'Plot Twist Champion', 'Omo, What a Year', 'Survived the Full Package',
    'All Round Survival Specialist', 'The Entire Syllabus Covered',
    'Still Here, Still Going', 'Made It Through Everything',
  ],
  Traffic: [
    'Go Slow Grandmaster', 'Traffic Jam Disc Jockey', 'Roadside Gala Connoisseur',
    'Car Karaoke Champion', 'Bumper to Bumper Veteran',
    'Patience in Every Lane', 'Found My Own Route',
  ],
  'Family Pressure': [
    'Family Meeting Survivor', 'Still on My Own Clock', 'Boundary Setting Specialist',
    'Family Group Chat Diplomat', 'Chief Deflector of Questions',
    'Growing on My Timeline', 'Writing My Own Rules',
  ],
  Health: [
    'One Day at a Time', 'Taking My Time', 'Learning to Rest',
    'My Body, My Pace', 'Quiet Strength Counts Too',
    'Care Over Pressure', 'Gentle With Myself',
  ],
  Business: [
    'Chief Everything Officer', 'Invoices and Ingenuity', 'Turned Ideas Into Action',
    'Hustle With a Plan', 'Founder With Full Chest',
    'Building Through Uncertainty', 'Lessons From the Shop Floor',
  ],
  Loss: [
    'Carrying Love Forward', 'Giving Grief Its Time', 'Love Stays With Me',
    'Holding Memories Close', 'Remembering With Love',
    'Finding My Feet Again', 'Living With the Memories',
  ],
  'Long Distance': [
    'Love Across Time Zones', 'Video Call Veteran', 'Data Bundle Romantic',
    'Closer Than the Miles', 'Goodnight in Two Time Zones',
    'Finding Ways to Stay Close', 'Connection Across the Miles',
  ],
  'Growing Up': [
    'Adulting in Progress', 'Bills and Big Dreams', 'Graduate of Figuring It Out',
    'Cooking Without Calling Home', 'Adulting With Training Wheels',
    'Finding My Own Way', 'Getting to Know Myself',
  ],
}

const general = [
  'My Year in Full', 'Another Chapter Written', 'Still Becoming Myself',
  'Lessons I’m Taking Forward', 'The Story So Far', 'Looking Back, Moving Forward',
  'A Year of Becoming', 'Taking It Day by Day',
]

const combinations: Partial<Record<WrappedSurvived, Partial<Record<WrappedEnergy, string>>>> = {
  Sapa: { 'Soft Life': 'Sapa Graduate, Soft Life Loading', Money: 'From Sapa to Steady Money' },
  NEPA: { 'No Gree': 'Power Cut, Still Shining', Focus: 'Fully Charged and Focused' },
  Heartbreak: { Love: 'Healed and Ready for Love', Peace: 'Peace After the Plot Twist' },
  School: { Discipline: 'First Class in Consistency', Rest: 'Semester Over, Pillow Ready' },
  Work: { Rest: 'Out of Office Champion', 'Bold Moves': 'From Payslip to Power Moves' },
  'All of the above': { 'No Gree': 'No Gree Survivor 2027', Faith: 'Grace Through Every Plot Twist' },
  Traffic: { Peace: 'Zen Master of Go Slow', Adventure: 'Next Exit, Open Road' },
  'Family Pressure': { Focus: 'My Timeline, My Target', Peace: 'Boundaries With Respect' },
  Health: { Rest: 'Rest at My Own Pace', Gratitude: 'Grateful for the Small Steps' },
  Business: { Legacy: 'Building Beyond the Hustle', 'Bold Moves': 'Small Business, Big Audacity' },
  Loss: { Love: 'Love That Stays With Me', Faith: 'Held by Grace' },
  'Long Distance': { Love: 'Miles Apart, Hearts Together', Adventure: 'Next Stop, Your City' },
  'Growing Up': { 'Soft Life': 'Adulting With Small Enjoyment', Discipline: 'Adulting on a Schedule' },
}

// Only validated options enter the map. Keep a short history per pair on this server.
const recent = new Map<string, string[]>()

export function fallbackWrappedTitle(survived: string, energy: string): string {
  const challenge = Object.hasOwn(bySurvived, survived) ? survived as WrappedSurvived : undefined
  const mood = Object.hasOwn(byEnergy, energy) ? energy as WrappedEnergy : undefined
  const key = JSON.stringify([challenge, mood])
  const previous = recent.get(key) ?? []
  const gentle = challenge === 'Loss' || challenge === 'Health'
  const energyTitles = mood ? byEnergy[mood] : []
  const special = challenge && mood ? combinations[challenge]?.[mood] : undefined
  const preferred = special ?? (mood === 'Money' && !gentle ? 'Money Mindset Loading' : undefined)
  const choices = [
    ...(special ? [special] : []),
    ...(gentle ? energyTitles.slice(-2) : energyTitles),
    ...(challenge ? bySurvived[challenge] : []),
    ...general,
  ].filter(title => !previous.includes(title))

  const title = (!previous.length && preferred) || choices[Math.floor(Math.random() * choices.length)] || general[0]
  recent.set(key, [...previous.slice(-5), title])
  return title
}
