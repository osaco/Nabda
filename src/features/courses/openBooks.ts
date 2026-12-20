export interface OpenBookReference {
  id: string;
  courseIds: string[];
  title: string;
  author: string;
  year: number;
  license: string;
  pageUrl: string;
  downloadSize: string;
  description: string;
  descriptionAr: string;
}

export const OPEN_BOOKS: OpenBookReference[] = [
  {
    id: 'mathematics-biomedical-physics',
    courseIds: ['course-instrumentation', 'course-electronics', 'course-dsp'],
    title: 'Mathematics for Biomedical Physics',
    author: 'Jogindra M. Wadehra',
    year: 2022,
    license: 'CC BY 4.0',
    pageUrl: 'https://digitalcommons.wayne.edu/oa_textbooks/1/',
    downloadSize: '4.7 MB',
    description:
      'Open textbook covering mathematical ideas and examples in biomedical physics. Download the PDF from the publisher page, then import it here for offline reading and notes.',
    descriptionAr:
      'كتاب مفتوح يشرح موضوعات رياضية وتطبيقاتها في الفيزياء الطبية الحيوية. نزّل PDF من صفحة الناشر ثم استورده هنا للقراءة والتعليق دون إنترنت.',
  },
];
