export const MODULES = [
  {
    key: 'arabe',
    label: 'عربية',
    color: '#7d3c98',
    bgColor: '#f3e6fa',
    subjects: ['تواصل', 'إنتاج كتابي', 'قراءة', 'قواعد اللغة'],
    years: [1, 2, 3, 4, 5, 6],
  },
  {
    key: 'science',
    label: 'علمية',
    color: '#1a7a4a',
    bgColor: '#e8f8f0',
    subjects: ['رياضيات', 'إيقاظ علمي', 'تربية تكنولوجية'],
    years: [1, 2, 3, 4, 5, 6],
  },
  {
    key: 'sociale',
    label: 'اجتماعية',
    color: '#b8860b',
    bgColor: '#fefde8',
    getSubjects: (year) => {
      if (year >= 5) return ['جغرافيا', 'تاريخ', 'مدنية', 'إسلامية'];
      return ['إسلامية'];
    },
    years: [1, 2, 3, 4, 5, 6],
  },
  {
    key: 'art',
    label: 'فنية',
    color: '#c0392b',
    bgColor: '#fdecea',
    subjects: ['تشكيلية', 'موسيقية', 'بدنية'],
    years: [1, 2, 3, 4, 5, 6],
  },
  {
    key: 'francais',
    label: 'فرنسية',
    color: '#1a5c96',
    bgColor: '#e8f0fa',
    subjects: ['Expression écrite', 'Expression orale'],
    years: [1, 2, 3, 4, 5, 6],
  },
  {
    key: 'anglais',
    label: 'Anglais',
    color: '#0e7490',
    bgColor: '#e0f5f8',
    subjects: ['Anglais'],
    years: [4, 5, 6],
  },
];

export function getModulesForYear(year) {
  return MODULES
    .filter((m) => m.years.includes(year))
    .map((m) => ({
      ...m,
      subjects: m.getSubjects ? m.getSubjects(year) : m.subjects,
    }));
}

export function getAllSubjectsForYear(year) {
  const modules = getModulesForYear(year);
  return modules.flatMap((m) => m.subjects);
}

export function calcMoyenne(notes) {
  const vals = Object.values(notes).filter((v) => v !== '' && v !== null && v !== undefined);
  if (!vals.length) return 0;
  return vals.reduce((a, b) => a + parseFloat(b), 0) / vals.length;
}

export function getTaqdeer(moyenne) {
  if (moyenne >= 15) return { label: 'ممتاز', color: '#1a5c2a', bg: '#e8f5ee' };
  if (moyenne >= 12) return { label: 'جيد',   color: '#1a3c6c', bg: '#e8f0fa' };
  if (moyenne >= 9)  return { label: 'متوسط', color: '#7d6608', bg: '#fdf8e1' };
  return                    { label: 'ضعيف',  color: '#7b241c', bg: '#fdecea' };
}

export const YEAR_LABELS = {
  1: 'السنة الأولى',
  2: 'السنة الثانية',
  3: 'السنة الثالثة',
  4: 'السنة الرابعة',
  5: 'السنة الخامسة',
  6: 'السنة السادسة',
};
