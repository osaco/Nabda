export type Vector3Tuple = [number, number, number];

export interface DevicePart3D {
  id: string;
  nodeName: string;
  labelAr: string;
  labelEn: string;
  color: string;
  descAr: string;
  descEn: string;
  explodedOffset: Vector3Tuple;
  svgRect: { x: number; y: number; w: number; h: number };
}

export interface ExplorerModel {
  id: string;
  nameAr: string;
  nameEn: string;
  summaryAr: string;
  summaryEn: string;
  assetUrl: string;
  attributionId: string;
  parts: DevicePart3D[];
}

export const EXPLORER_MODELS: ExplorerModel[] = [
  {
    id: 'ecg-machine',
    nameAr: 'جهاز تخطيط القلب',
    nameEn: 'ECG Machine',
    summaryAr: 'نموذج تعليمي لجهاز تخطيط القلب المتنقل. اسحب لتدويره واستخدم التكبير بإصبعين أو عجلة الفأرة.',
    summaryEn: 'Educational model of a portable ECG machine. Drag to rotate and pinch or scroll to zoom.',
    assetUrl: './models/ecg-machine.glb',
    attributionId: 'vinish-ecg-machine',
    parts: [
      {
        id: 'ecg-cart',
        nodeName: 'Cart',
        labelAr: 'العربة والهيكل',
        labelEn: 'Cart and chassis',
        color: '#38BDF8',
        descAr: 'تحمل مكونات الجهاز وتوفر قاعدة متحركة لوضعه قرب سرير المريض.',
        descEn: 'Supports the device components and provides a mobile base for use near the patient.',
        explodedOffset: [-0.15, 0, 0],
        svgRect: { x: 85, y: 115, w: 190, h: 72 },
      },
      {
        id: 'ecg-screen',
        nodeName: 'Screen',
        labelAr: 'وحدة العرض والتسجيل',
        labelEn: 'Display and recording unit',
        color: '#2DD4BF',
        descAr: 'تعرض تخطيط القلب وتتيح مراجعة التسجيلات وفق إعدادات الجهاز.',
        descEn: 'Displays the ECG trace and supports review of recordings using the device controls.',
        explodedOffset: [0.12, 0.16, 0],
        svgRect: { x: 95, y: 35, w: 170, h: 68 },
      },
    ],
  },
  {
    id: 'ultrasound-machine',
    nameAr: 'جهاز الموجات فوق الصوتية',
    nameEn: 'Ultrasound Machine',
    summaryAr: 'نموذج تعليمي لمنصة تصوير بالموجات فوق الصوتية مع وحدة العرض والعربة.',
    summaryEn: 'Educational model of an ultrasound imaging system with a display and mobile cart.',
    assetUrl: './models/ultrasound-machine.glb',
    attributionId: 'vinish-ultrasound-machine',
    parts: [
      {
        id: 'ultrasound-cart',
        nodeName: 'Cart',
        labelAr: 'العربة ووحدة التحكم',
        labelEn: 'Cart and control unit',
        color: '#38BDF8',
        descAr: 'تضم قاعدة الجهاز ومكان أدوات التحكم والمنافذ في هذا النموذج العام.',
        descEn: 'The generic model groups the mobile base, controls, and connectors in this assembly.',
        explodedOffset: [-0.15, 0, 0],
        svgRect: { x: 85, y: 110, w: 190, h: 78 },
      },
      {
        id: 'ultrasound-monitor',
        nodeName: 'Monitor',
        labelAr: 'الشاشة',
        labelEn: 'Monitor',
        color: '#2DD4BF',
        descAr: 'تعرض صورة التصوير والبيانات التي يحددها المشغّل.',
        descEn: 'Displays the ultrasound image and operator-selected imaging information.',
        explodedOffset: [0.12, 0.22, 0],
        svgRect: { x: 88, y: 25, w: 184, h: 72 },
      },
    ],
  },
  {
    id: 'aed-defibrillator',
    nameAr: 'مزيل الرجفان الآلي الخارجي',
    nameEn: 'AED Defibrillator',
    summaryAr: 'نموذج تعليمي لمزيل رجفان آلي خارجي محمول. اختر الجزء لقراءة وصفه.',
    summaryEn: 'Educational model of a portable automated external defibrillator. Select the part to read its description.',
    assetUrl: './models/aed-defibrillator.glb',
    attributionId: 'vinish-aed-defibrillator',
    parts: [
      {
        id: 'aed-body',
        nodeName: 'AED',
        labelAr: 'جسم الجهاز وواجهة الاستخدام',
        labelEn: 'Device body and user interface',
        color: '#F59E0B',
        descAr: 'يحتوي النموذج العام على جسم الجهاز وواجهة إرشاد المستخدم. وصف النموذج للتعرّف البصري فقط.',
        descEn: 'The generic model shows the device body and user guidance interface for visual familiarization only.',
        explodedOffset: [0, 0.1, 0],
        svgRect: { x: 115, y: 38, w: 130, h: 144 },
      },
    ],
  },
];
