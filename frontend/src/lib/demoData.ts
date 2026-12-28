import { Project, WordItem } from '../types'

function buildWords(text: string, start: number, end: number): WordItem[] {
  const tokens = text.split(' ')
  const step = (end - start) / Math.max(1, tokens.length)
  return tokens.map((word, idx) => ({
    word,
    start: Number((start + idx * step).toFixed(2)),
    end: Number((start + (idx + 1) * step).toFixed(2)),
    probability: 0.98,
  }))
}

export const DEMO_PROJECT: Project = {
  id: 'demo-deep-focus',
  title: 'Demo: The Craft of Deliberate Practice',
  source_type: 'demo',
  source_url: null,
  media_filename: null,
  media_url: null,
  duration: 42.4,
  paragraphs: [
    {
      id: 'p-1',
      start: 0.0,
      end: 19.2,
      sentences: [
        {
          id: 's-1',
          start: 0.0,
          end: 5.4,
          text: 'Real fluency never comes from passive listening alone.',
          words: buildWords('Real fluency never comes from passive listening alone.', 0.0, 5.4),
        },
        {
          id: 's-2',
          start: 5.8,
          end: 12.1,
          text: 'When you transcribe a sentence letter by letter, your brain notices every subtle link.',
          words: buildWords(
            'When you transcribe a sentence letter by letter, your brain notices every subtle link.',
            5.8,
            12.1
          ),
        },
        {
          id: 's-3',
          start: 12.6,
          end: 19.2,
          text: 'That friction is deliberate practice, and it turns unfamiliar sounds into instinct.',
          words: buildWords(
            'That friction is deliberate practice, and it turns unfamiliar sounds into instinct.',
            12.6,
            19.2
          ),
        },
      ],
    },
    {
      id: 'p-2',
      start: 21.0,
      end: 42.4,
      sentences: [
        {
          id: 's-4',
          start: 21.0,
          end: 27.6,
          text: 'Start slowly, embrace the pause button, and focus on clarity before speed.',
          words: buildWords(
            'Start slowly, embrace the pause button, and focus on clarity before speed.',
            21.0,
            27.6
          ),
        },
        {
          id: 's-5',
          start: 28.2,
          end: 34.8,
          text: 'Use hints sparingly so your memory builds stronger pathways with every attempt.',
          words: buildWords(
            'Use hints sparingly so your memory builds stronger pathways with every attempt.',
            28.2,
            34.8
          ),
        },
        {
          id: 's-6',
          start: 35.4,
          end: 42.4,
          text: 'Over time, rhythm and confidence become completely effortless.',
          words: buildWords(
            'Over time, rhythm and confidence become completely effortless.',
            35.4,
            42.4
          ),
        },
      ],
    },
  ],
  vocab_notes: {
    fluency: 'akıcılık',
    deliberate: 'bilinçli, kasıtlı',
    subtle: 'ince, zor fark edilen',
    sparingly: 'ölçülü bir şekilde, azar azar',
    effortless: 'zahmetsiz, kolayca',
  },
  typing_stats: {},
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}
