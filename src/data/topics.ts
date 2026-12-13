export interface SubjectCategory {
  id: string;
  title: string;
  description: string;
  topics: string[];
}

export const TRY_TOPICS = [
  'Photosynthesis',
  'Quantum computing',
  'Renaissance',
];

export const POPULAR_TOPICS = [
  'Artificial intelligence',
  'DNA',
  'Industrial Revolution',
  'Climate change',
  'Human brain',
];

export const SUBJECT_CATEGORIES: SubjectCategory[] = [
  {
    id: 'science',
    title: 'Science',
    description: 'Physics, chemistry, molecular biology, and astronomy fundamentals.',
    topics: [
      'Physics',
      'Photosynthesis',
      'Quantum mechanics',
      'Thermodynamics',
      'Molecular biology',
      'Black hole',
    ],
  },
  {
    id: 'technology',
    title: 'Technology',
    description: 'Computing, software engineering, telecommunications, and robotics.',
    topics: [
      'Information technology',
      'Artificial intelligence',
      'Quantum computing',
      'Internet',
      'Semiconductor',
      'Robotics',
    ],
  },
  {
    id: 'history',
    title: 'History',
    description: 'Ancient civilizations, modern eras, historical figures, and revolutions.',
    topics: [
      'World history',
      'Renaissance',
      'Industrial Revolution',
      'Ancient Egypt',
      'Space Race',
      'Printing press',
    ],
  },
  {
    id: 'geography',
    title: 'Geography',
    description: 'Continents, ecosystems, climate systems, and human settlements.',
    topics: [
      'Geography',
      'Plate tectonics',
      'Amazon rainforest',
      'Climate change',
      'Oceanography',
      'Himalayas',
    ],
  },
  {
    id: 'education',
    title: 'Education',
    description: 'Pedagogy, academic institutions, literacy, and learning sciences.',
    topics: [
      'Education',
      'Pedagogy',
      'Scientific method',
      'Critical thinking',
      'Open educational resources',
      'Library',
    ],
  },
  {
    id: 'health',
    title: 'Health',
    description: 'Human anatomy, nutrition, public health, and medical research.',
    topics: [
      'Public health',
      'Human brain',
      'Immune system',
      'Nutrition',
      'Cardiovascular system',
      'Epidemiology',
    ],
  },
];
