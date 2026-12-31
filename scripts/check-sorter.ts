// Checks the sorter on invented entries with known answers. Needs Ollama with
// nomic-embed-text. Kids is left out: the word "kid" is a plain rule. Usage: node scripts/check-sorter.ts
import type { Category } from '../src/core/categories.ts'
import { guessCategories, ollamaEmbedder } from '../src/core/sorter.ts'

const EXAMPLES: [string, Category][] = [
  ['yoga with the morning video', 'Exercise'],
  ['walked 3 miles', 'Exercise'],
  ['pull ups', 'Exercise'],
  ['wrote in journal', 'Self-care'],
  ['breathing exercises before bed', 'Self-care'],
  ['therapy homework', 'Self-care'],
  ['two chapters of the space novel', 'Reading'],
  ['finished graphic novel', 'Reading'],
  ['read article on sleep', 'Reading'],
  ['fixed drag bug on the board view', 'Coding'],
  ['new empty state for garden app', 'Coding'],
  ['smoother zoom on map', 'Coding'],
  ['set up CI for the api', 'Coding'],
  ['logo animation', 'Coding'],
  ['cleaned up my agent prompts', 'Coding'],
  ['backed up photos', 'Misc computer'],
  ['1 hour of data labeling', 'Misc computer'],
  ['cleared out inbox', 'Misc computer'],
  ['updated laptop', 'Misc computer'],
  ['applied to 3 places', 'Job search'],
  ['call with recruiter', 'Job search'],
  ['rewrote resume summary', 'Job search'],
  ['take home for the shoe company', 'Job search'],
  ['linkedin post about the launch', 'Posting'],
  ['posted clip to bluesky', 'Posting'],
  ['drafted blog entry', 'Posting'],
  ['advisory session with the startup', 'Consulting'],
  ['consulting notes for Acme', 'Consulting'],
  ['landing page for the florist, paid gig', 'Freelance'],
  ['freelance invoice', 'Freelance'],
  ['sorted donations at the shelter', 'Volunteer'],
  ['volunteer orientation', 'Volunteer'],
  ['laundry', 'Home'],
  ['made soup', 'Home'],
  ['fixed leaky tap', 'Home'],
  ['watered plants', 'Home'],
  ['groceries', 'Errands'],
  ['returned package', 'Errands'],
  ['oil change', 'Errands'],
  ['dentist', 'Appointment'],
  ['booked eye exam', 'Appointment'],
  ['haircut', 'Appointment'],
  ['lunch with Sam', 'People'],
  ['called mom', 'People'],
  ['game night', 'People']
]

const guesses = await guessCategories(
  EXAMPLES.map(([text]) => text),
  [],
  ollamaEmbedder('http://127.0.0.1:11434')
)
const right = guesses.filter(({ category }, i) => category === EXAMPLES[i]![1])
const sure = guesses.filter((guess) => guess.sure)
console.log(`${right.length} of ${EXAMPLES.length} right`)
console.log(`${right.filter((guess) => guess.sure).length} of the ${sure.length} sure ones right`)
EXAMPLES.forEach(([text, category], i) => {
  const guess = guesses[i]!
  if (guess.category !== category) {
    console.log(`  ${text}: ${guess.category}${guess.sure ? '' : ' (unsure)'}, not ${category}`)
  }
})
