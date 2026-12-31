import type { ListedCategory } from './categories.ts'

/** Gives sorting something to go on before anything was sorted by hand. */
export const STARTER_EXAMPLES: Record<ListedCategory, string[]> = {
  Exercise: ['stretched', 'did situps', '30 pushups', 'went for a run', 'bike ride', 'gym', 'hike'],
  'Self-care': ['meditated', 'journaling', 'therapy', 'took time to rest', 'gratitude list', 'nap'],
  Reading: ['read a book', 'read 20 pages', 'finished the novel', 'read the newspaper', 'comics'],
  Coding: [
    'fixed a bug',
    'built a new feature for the app',
    'worked on the website',
    'deployed the app',
    'redesigned the settings page',
    'added an animation to the button',
    'wrote tests',
    'updated the sidebar layout',
    'set up a github repo',
    'wrote a claude skill',
    'new icon for the app'
  ],
  'Misc computer': [
    'organized files on the computer',
    'answered email',
    'backed up my hard drive',
    'data annotation',
    'installed software updates',
    'canceled a subscription online',
    'changed passwords'
  ],
  'Job search': [
    'applied for a job',
    'updated my resume',
    'wrote a cover letter',
    'job interview',
    'emailed a recruiter',
    'worked on my portfolio',
    'coding challenge for an interview'
  ],
  Consulting: [
    'consulting call',
    'consulting work',
    'advised a client on their strategy',
    'prepared slides for a consulting client',
    'consulting check-in'
  ],
  Freelance: [
    'freelance project',
    'freelance work for a client',
    'built a site for a client',
    'sent a freelance invoice',
    'wrote a freelance proposal'
  ],
  Volunteer: [
    'volunteered',
    'volunteer shift',
    'volunteered at the school',
    'helped at the food bank',
    'community cleanup',
    'volunteer meeting'
  ],
  Posting: [
    'posted on linkedin',
    'wrote a bluesky post',
    'posted a video',
    'published a blog post',
    'replied to comments on my post',
    'wrote a newsletter'
  ],
  Home: [
    'did the dishes',
    'cleaned the kitchen',
    'cooked dinner',
    'took out the trash',
    'repaired the shelf',
    'worked in the garden',
    'fed the cat',
    'vacuumed'
  ],
  Errands: [
    'went to the store',
    'food shopping',
    'post office',
    'picked up a prescription',
    'dropped off a package',
    'got gas',
    'car to the mechanic',
    'went to the bank'
  ],
  Appointment: [
    'doctor appointment',
    'dentist appointment',
    'made an appointment',
    'got my hair cut',
    'physical therapy visit',
    'vet appointment'
  ],
  People: [
    'dinner with friends',
    'called my sister',
    'coffee with a friend',
    'visited my parents',
    'party',
    'texted an old friend'
  ],
  // The word "kid" is a rule of its own. Examples here would pull in school and
  // play that had nothing to do with them.
  Kids: []
}
