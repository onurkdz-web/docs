/**
 * Quote dataset for the generator engine.
 *
 * Each quote has:
 *   - id:       stable unique identifier
 *   - text:     the quote body
 *   - author:   attributed author ("Unknown" when not known)
 *   - category: a single high-level bucket (motivation, wisdom, ...)
 *   - tags:     free-form labels used for filtering
 *   - weight:   relative selection weight (default 1). Higher = more likely.
 */
export const quotes = [
  {
    id: 'q001',
    text: 'The only way to do great work is to love what you do.',
    author: 'Steve Jobs',
    category: 'motivation',
    tags: ['work', 'passion', 'success'],
    weight: 3,
  },
  {
    id: 'q002',
    text: 'Life is what happens when you are busy making other plans.',
    author: 'John Lennon',
    category: 'life',
    tags: ['life', 'planning'],
    weight: 2,
  },
  {
    id: 'q003',
    text: 'The future belongs to those who believe in the beauty of their dreams.',
    author: 'Eleanor Roosevelt',
    category: 'motivation',
    tags: ['dreams', 'future', 'hope'],
    weight: 2,
  },
  {
    id: 'q004',
    text: 'It does not matter how slowly you go as long as you do not stop.',
    author: 'Confucius',
    category: 'perseverance',
    tags: ['persistence', 'progress'],
    weight: 2,
  },
  {
    id: 'q005',
    text: 'Success is not final, failure is not fatal: it is the courage to continue that counts.',
    author: 'Winston Churchill',
    category: 'perseverance',
    tags: ['success', 'failure', 'courage'],
    weight: 3,
  },
  {
    id: 'q006',
    text: 'Believe you can and you are halfway there.',
    author: 'Theodore Roosevelt',
    category: 'motivation',
    tags: ['belief', 'confidence'],
    weight: 1,
  },
  {
    id: 'q007',
    text: 'The mind is everything. What you think you become.',
    author: 'Buddha',
    category: 'wisdom',
    tags: ['mind', 'thought'],
    weight: 2,
  },
  {
    id: 'q008',
    text: 'The best time to plant a tree was 20 years ago. The second best time is now.',
    author: 'Chinese Proverb',
    category: 'wisdom',
    tags: ['time', 'action', 'growth'],
    weight: 2,
  },
  {
    id: 'q009',
    text: 'An unexamined life is not worth living.',
    author: 'Socrates',
    category: 'wisdom',
    tags: ['life', 'philosophy'],
    weight: 1,
  },
  {
    id: 'q010',
    text: 'Whether you think you can or you think you cannot, you are right.',
    author: 'Henry Ford',
    category: 'motivation',
    tags: ['belief', 'mindset'],
    weight: 2,
  },
  {
    id: 'q011',
    text: 'Do not watch the clock; do what it does. Keep going.',
    author: 'Sam Levenson',
    category: 'perseverance',
    tags: ['time', 'persistence'],
    weight: 1,
  },
  {
    id: 'q012',
    text: 'Everything you have ever wanted is on the other side of fear.',
    author: 'George Addair',
    category: 'motivation',
    tags: ['fear', 'courage', 'growth'],
    weight: 1,
  },
  {
    id: 'q013',
    text: 'Happiness is not something ready made. It comes from your own actions.',
    author: 'Dalai Lama',
    category: 'happiness',
    tags: ['happiness', 'action'],
    weight: 2,
  },
  {
    id: 'q014',
    text: 'In the middle of difficulty lies opportunity.',
    author: 'Albert Einstein',
    category: 'wisdom',
    tags: ['opportunity', 'adversity'],
    weight: 3,
  },
  {
    id: 'q015',
    text: 'What we think, we become.',
    author: 'Buddha',
    category: 'wisdom',
    tags: ['mind', 'thought'],
    weight: 1,
  },
  {
    id: 'q016',
    text: 'The journey of a thousand miles begins with one step.',
    author: 'Lao Tzu',
    category: 'perseverance',
    tags: ['journey', 'action', 'beginning'],
    weight: 2,
  },
  {
    id: 'q017',
    text: 'Creativity is intelligence having fun.',
    author: 'Albert Einstein',
    category: 'creativity',
    tags: ['creativity', 'intelligence'],
    weight: 2,
  },
  {
    id: 'q018',
    text: 'You miss 100 percent of the shots you do not take.',
    author: 'Wayne Gretzky',
    category: 'motivation',
    tags: ['action', 'risk', 'opportunity'],
    weight: 2,
  },
  {
    id: 'q019',
    text: 'Simplicity is the ultimate sophistication.',
    author: 'Leonardo da Vinci',
    category: 'creativity',
    tags: ['simplicity', 'design'],
    weight: 1,
  },
  {
    id: 'q020',
    text: 'If you want to lift yourself up, lift up someone else.',
    author: 'Booker T. Washington',
    category: 'happiness',
    tags: ['kindness', 'service'],
    weight: 1,
  },
];

export default quotes;
