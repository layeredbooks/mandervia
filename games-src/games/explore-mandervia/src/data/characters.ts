import { WORLD_SCALE } from '../world/geography.ts';

export type QuizCategory = 'general' | 'book';

export interface CharacterQuiz {
  category: QuizCategory;
  categoryLabel: string;
  question: string;
  options: readonly [string, string, string, string];
  correctIndex: number;
  correctReply: string;
  wrongReply: string;
}

export interface CharacterAppearance {
  coatColor: number;
  trouserColor: number;
  hairColor: number;
  skinColor: number;
  accentColor: number;
  badgeColor: string;
}

export interface CharacterDefinition {
  id: string;
  name: string;
  role: string;
  locationName: string;
  /** World [x, y, z] position (y = 0 on ground) */
  position: readonly [number, number, number];
  /** Optional rigged Meshy/Blender .glb model path; replaces procedural avatar when present */
  modelUrl?: string;
  modelScale?: number;
  appearance: CharacterAppearance;
  greeting: string;
  quiz: CharacterQuiz;
}

// Mander City center matches manderCity.ts (CX = 78 * 3, CZ = -34 * 3)
const CX = 78 * WORLD_SCALE;
const CZ = -34 * WORLD_SCALE;
const cityPos = (
  lx: number,
  lz: number,
  offsetX = 0,
  offsetZ = 0
): readonly [number, number, number] => [
  CX + lx * WORLD_SCALE + offsetX,
  0,
  CZ + lz * WORLD_SCALE + offsetZ,
];

/**
 * Eight characters from Unreliable Machines stationed across Mander City and Leiden Island.
 * Half ask general-knowledge questions tied to the book's themes (Hansa history, control theory,
 * machine learning, DNA/CRISPR), and half ask reader-only questions straight from the novel.
 */
export const CHARACTERS: readonly CharacterDefinition[] = [
  {
    id: 'alex',
    name: 'Alex Canderville',
    role: 'Control & Software Engineer',
    locationName: 'Rehmer Park & Hansa Tower',
    position: cityPos(-1, 7.8, 4.2, 2.5),
    appearance: {
      coatColor: 0x35506b,
      trouserColor: 0x2b313a,
      hairColor: 0x4a3525,
      skinColor: 0xecc7a8,
      accentColor: 0x9bb7d4,
      badgeColor: '#35506b',
    },
    greeting:
      'Funny running into you by Rehmer Park. Every time I glance up at Hansa Tower, I still think about flight stability—and how fragile control software can be.',
    quiz: {
      category: 'general',
      categoryLabel: 'General Knowledge · Control Theory',
      question:
        'In control theory, what typically happens when a feedback loop has too much gain or delay in the wrong phase?',
      options: [
        'The aircraft slows to a gentle hover',
        'Unstable oscillations that can grow out of control',
        'The sensors automatically recalibrate themselves',
        'Air resistance drops to zero',
      ],
      correctIndex: 1,
      correctReply:
        'Exactly—unstable oscillations. Too much gain or phase lag turns a smooth flight loop into a runaway wobble.',
      wrongReply:
        'Not quite! Too much gain or delay in a feedback loop triggers unstable oscillations—the classic nightmare for any drone engineer.',
    },
  },
  {
    id: 'cara',
    name: 'Cara Alden',
    role: 'Researcher at Crawlerware',
    locationName: 'Magdalen Church & City Centre',
    position: cityPos(-8.0, -20.5, 5.5, 3.8),
    appearance: {
      coatColor: 0x8b3a3a,
      trouserColor: 0x2c2b30,
      hairColor: 0x6b3e26,
      skinColor: 0xf1ceb2,
      accentColor: 0xe6d3b3,
      badgeColor: '#8b3a3a',
    },
    greeting:
      'I love this corner by Magdalen Church. My apartment is just around the bend, in an old second-floor flat preserved by the council for its Hanseatic architecture.',
    quiz: {
      category: 'book',
      categoryLabel: 'For Book Readers',
      question:
        'On which street near Magdalen Church does Cara Alden rent her preserved Hanseatic apartment?',
      options: [
        'Dowgate Street',
        'Rostock Street',
        'Walbrook Street',
        'Heisenberg Street',
      ],
      correctIndex: 0,
      correctReply:
        'Dowgate Street—spot on! You must have read closely to remember the exact street name.',
      wrongReply:
        'It’s Dowgate Street—just around the corner from Magdalen Church.',
    },
  },
  {
    id: 'myra',
    name: 'Myra Weatherway',
    role: 'Mander City Resident',
    locationName: 'Steelyard Road & Hansa Museum',
    position: cityPos(15.5, -6.2, -5.2, 2.5),
    appearance: {
      coatColor: 0x2f6d6a,
      trouserColor: 0x2a2f36,
      hairColor: 0x3b2a22,
      skinColor: 0xedc8ac,
      accentColor: 0xe8b95b,
      badgeColor: '#2f6d6a',
    },
    greeting:
      'My mother used to bring me to the Hansa Museum all the time. Even our street names here trace back to the Hanseatic League’s centuries of Baltic trade with England.',
    quiz: {
      category: 'general',
      categoryLabel: 'General Knowledge · Hanseatic History',
      question:
        'What was the name of the Hanseatic League’s famous medieval trading enclave in London, right beside the River Thames?',
      options: [
        'The Steelyard',
        'The Mint House',
        'The Guild Wharf',
        'The East India Dock',
      ],
      correctIndex: 0,
      correctReply:
        'The Steelyard! It stood right near the old Walbrook stream—which is why Mander City has both Steelyard Road and Walbrook Street.',
      wrongReply:
        'It was the Steelyard—located by the Thames and the underground Walbrook river, inspiring Steelyard Road and Walbrook Street right here.',
    },
  },
  {
    id: 'louise',
    name: 'Louise Danrey',
    role: 'Drone Systems Engineer',
    locationName: 'Reiner Street & Brewer District',
    position: cityPos(-8.5, 14.5, 0, 6.2),
    appearance: {
      coatColor: 0x4b6a44,
      trouserColor: 0x2d3238,
      hairColor: 0xa06b3b,
      skinColor: 0xf0cdb1,
      accentColor: 0xd9a74a,
      badgeColor: '#4b6a44',
    },
    greeting:
      'Walking down Reiner Street always brings back memories of our very first successful drone flight trial—and the celebration afterward.',
    quiz: {
      category: 'book',
      categoryLabel: 'For Book Readers',
      question:
        'What is the name of the pub on Reiner Street where the Unmannedcraft team celebrated their first successful flight trial?',
      options: [
        'The Albertine',
        'The Lucky Barrel',
        'Bernehof Inn',
        'The Copper Spire',
      ],
      correctIndex: 1,
      correctReply:
        'The Lucky Barrel! Uneven wooden tables, cold rounds of beer, and plenty of optimism back then.',
      wrongReply:
        'It was The Lucky Barrel—an old pub right along Reiner Street where we toasted that first flight trial.',
    },
  },
  {
    id: 'arthur',
    name: 'Arthur Covington',
    role: 'Scholar & Library Regular',
    locationName: 'The Albertine & Kantzow Library',
    position: cityPos(-22.5, 0.4, 5.6, 3.2),
    appearance: {
      coatColor: 0x6d5642,
      trouserColor: 0x3a342e,
      hairColor: 0xb9b4ac,
      skinColor: 0xeac5a6,
      accentColor: 0xc29e68,
      badgeColor: '#6d5642',
    },
    greeting:
      'A wonderfully quiet quarter near Kantzow Library. Lately I’ve been reading everything I can about modern genetics and CRISPR—fascinating, and a little unsettling.',
    quiz: {
      category: 'general',
      categoryLabel: 'General Knowledge · Genetics & DNA',
      question:
        'In CRISPR gene editing, what is the role of the guide RNA (gRNA)?',
      options: [
        'It powers the electron microscope used to view chromosomes',
        'It directs the cutting enzyme to a specific matching DNA sequence',
        'It dissolves the cell membrane during division',
        'It stores a full backup copy of the genome',
      ],
      correctIndex: 1,
      correctReply:
        'Precisely—the guide RNA leads the enzyme to a matching DNA sequence. Which is why even a tiny off-target match matters enormously.',
      wrongReply:
        'The guide RNA steers the cutting enzyme to a specific DNA sequence—and if it matches somewhere unintended, serious trouble can follow.',
    },
  },
  {
    id: 'patrice',
    name: 'Patrice Garloin',
    role: 'Senior Developer at Crawlerware',
    locationName: 'Port of Mander & Marina Bay',
    position: cityPos(8.0, -25.2, 0, -2.0),
    appearance: {
      coatColor: 0x3b3f4a,
      trouserColor: 0x22262e,
      hairColor: 0x2e2a27,
      skinColor: 0xe8c1a2,
      accentColor: 0x628ea8,
      badgeColor: '#3b3f4a',
    },
    greeting:
      'Nothing clears the head after a long day of training models at Crawlerware like a walk along Marina Bay.',
    quiz: {
      category: 'general',
      categoryLabel: 'General Knowledge · Machine Learning',
      question: 'In machine learning, what does "overfitting" mean?',
      options: [
        'Running a neural network on too many GPUs at once',
        'Memorizing training data so performance drops on new, unseen inputs',
        'Compressing model weights to run inside a web browser',
        'Training a classifier for fewer than ten iterations',
      ],
      correctIndex: 1,
      correctReply:
        'Spot on! A classifier can boast 99.99% accuracy on training data yet fail catastrophically on real-world edge cases.',
      wrongReply:
        'Overfitting happens when a model memorizes training examples instead of generalizing—making it fragile the moment real-world data shifts.',
    },
  },
  {
    id: 'windermeer',
    name: 'Dr Abraham Windermeer',
    role: 'Physician at Colebrooke Clinic',
    locationName: 'Sastrow Street & Colebrooke Clinic',
    position: cityPos(-15.5, -28.5, 0, 6.5),
    appearance: {
      coatColor: 0xeeeae0,
      trouserColor: 0x343a44,
      hairColor: 0x8d8882,
      skinColor: 0xeac4a4,
      accentColor: 0xc93b33,
      badgeColor: '#5c6b78',
    },
    greeting:
      'Good day. You have arrived right outside the Colebrooke Clinic along Sastrow Street. Young visitors sometimes remark on my green eyes.',
    quiz: {
      category: 'book',
      categoryLabel: 'For Book Readers',
      question:
        'Which film does Olivia Alden think of when she sees Dr Windermeer’s green eyes?',
      options: [
        'Sleepless in Seattle',
        'You’ve Got Mail',
        'When Harry Met Sally',
        'Notting Hill',
      ],
      correctIndex: 0,
      correctReply:
        'Sleepless in Seattle! She remembers the boy and his green-eyed father racing up the stairs of the tall building just before the lift doors close.',
      wrongReply:
        'It’s Sleepless in Seattle—Olivia recalls her mother saying all good actors have green eyes while watching the father and son race to the top floor.',
    },
  },
  {
    id: 'jarvis',
    name: 'Henry Jarvis',
    role: 'Resident of Leiden Island',
    locationName: 'Leiden Island Jetty',
    position: [56.5 * WORLD_SCALE, 0, -79.5 * WORLD_SCALE],
    appearance: {
      coatColor: 0x4f6478,
      trouserColor: 0x3a3228,
      hairColor: 0xc2bcb3,
      skinColor: 0xe7bfa0,
      accentColor: 0xd8a84e,
      badgeColor: '#4f6478',
    },
    greeting:
      'Well now—you made it across the water to Leiden Island! Amberia and I love the quiet out here, especially Friday evenings around the living room table.',
    quiz: {
      category: 'book',
      categoryLabel: 'For Book Readers',
      question:
        'What homemade treat does Mrs Amberia Jarvis serve with coffee on Leiden Island while watching a virus-outbreak film with Alex?',
      options: [
        'Apple strudel',
        'Cinnamon rolls',
        'Cardamom buns',
        'Scones and jam',
      ],
      correctIndex: 1,
      correctReply:
        'Amberia’s homemade cinnamon rolls! The best reward on Leiden Island after a long week at Crawlerware.',
      wrongReply:
        'Amberia’s homemade cinnamon rolls—you’ll have to drop by our living room table next time!',
    },
  },
];
