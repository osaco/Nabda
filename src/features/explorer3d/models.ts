export interface DevicePart3D {
  id: string;
  labelAr: string;
  labelEn: string;
  color: string;
  descAr: string;
  size: [number, number, number];
  pos: [number, number, number];
  explodedOffset: [number, number, number];
  svgRect: { x: number; y: number; w: number; h: number };
}

export interface ExplorerModel {
  id: string;
  nameAr: string;
  nameEn: string;
  summaryAr: string;
  parts: DevicePart3D[];
}

export const EXPLORER_MODELS: ExplorerModel[] = [
  {
    id: 'patient-monitor-3d',
    nameAr: 'مراقب المريض',
    nameEn: 'Patient Monitor',
    summaryAr: 'هيكل معياري يضم شاشة العرض، وحدة التغذية المعزولة، البطارية الاحتياطية، ووحدات قياس الإشارات الحيوية.',
    parts: [
      {
        id: 'chassis',
        labelAr: 'الهيكل الخلفي والحماية',
        labelEn: 'Rear Chassis & Shield',
        color: '#334155',
        descAr: 'هيكل بلاستيكي طبي مقاوم للمطهرات مع درع داخلي لتقليل التداخل الكهرومغناطيسي (EMI).',
        size: [2.4, 1.7, 0.5],
        pos: [0, 0, -0.35],
        explodedOffset: [0, 0, -0.75],
        svgRect: { x: 40, y: 30, w: 280, h: 160 },
      },
      {
        id: 'psu-board',
        labelAr: 'لوحة التغذية والعزل الطبي',
        labelEn: 'Isolated Power Supply',
        color: '#F59E0B',
        descAr: 'تحوّل جهد الشبكة AC إلى جهود DC منخفضة مع عزل كهربائي طبي وفق معيار IEC 60601-1.',
        size: [0.95, 0.7, 0.18],
        pos: [-0.55, -0.3, -0.02],
        explodedOffset: [-0.9, -0.3, 0.0],
        svgRect: { x: 56, y: 112, w: 92, h: 62 },
      },
      {
        id: 'battery',
        labelAr: 'البطارية الاحتياطية (Li-Ion)',
        labelEn: 'Backup Battery Pack',
        color: '#22C55E',
        descAr: 'توفر طاقة مستمرة أثناء نقل المريض أو انقطاع التيار الكهربائي؛ يُنصح باختبار سعتها دورياً.',
        size: [0.85, 0.6, 0.22],
        pos: [0.58, -0.35, -0.02],
        explodedOffset: [0.9, -0.35, 0.0],
        svgRect: { x: 212, y: 116, w: 90, h: 58 },
      },
      {
        id: 'main-lcd',
        labelAr: 'شاشة العرض الرئيسية (TFT LCD)',
        labelEn: 'Main Display Panel',
        color: '#0EA5E9',
        descAr: 'تعرض موجات ECG وSpO2 وRESP والقراءات الرقمية بألوان مميزة وتحديث مستمر.',
        size: [2.1, 1.35, 0.12],
        pos: [0, 0.1, 0.2],
        explodedOffset: [0, 0.25, 0.7],
        svgRect: { x: 56, y: 42, w: 185, h: 100 },
      },
      {
        id: 'io-rack',
        labelAr: 'منافذ الحساسات (ECG / SpO2 / NIBP)',
        labelEn: 'Patient Parameter I/O',
        color: '#2DD4BF',
        descAr: 'واجهات الإدخال المعزولة لكابلات المريض: مقبس ECG، حساس SpO2 البصري، ومدخل هواء كمّ الضغط NIBP.',
        size: [0.42, 1.25, 0.3],
        pos: [1.26, 0, 0.02],
        explodedOffset: [1.15, 0.15, 0.2],
        svgRect: { x: 256, y: 42, w: 46, h: 100 },
      },
    ],
  },
  {
    id: 'esu-3d',
    nameAr: 'جهاز الكي الجراحي',
    nameEn: 'Electrosurgical Unit (ESU)',
    summaryAr: 'تصميم يجمع مولد التردد العالي (RF)، مبدد الحرارة، محول العزل، ودائرة مراقبة قطب العودة (REM).',
    parts: [
      {
        id: 'enclosure',
        labelAr: 'الصندوق المعدني المؤرض',
        labelEn: 'Grounded RF Enclosure',
        color: '#475569',
        descAr: 'يحتوي الدوائر عالية التردد (300–500 kHz) ويمنع تسرب التداخل إلى أجهزة غرفة العمليات المجاورة.',
        size: [2.5, 1.2, 1.0],
        pos: [0, 0, -0.25],
        explodedOffset: [0, 0, -0.7],
        svgRect: { x: 40, y: 45, w: 280, h: 130 },
      },
      {
        id: 'rf-amp',
        labelAr: 'مضخم القدرة الترددية ومبدد الحرارة',
        labelEn: 'RF Power Amplifier & Heatsink',
        color: '#EF4444',
        descAr: 'يولّد إشارات القطع (Cut) والتخثير (Coag) بقدرة تصل إلى 300 W، ويتطلب تبريداً جيداً لمنع الإغلاق الحراري.',
        size: [1.1, 0.65, 0.35],
        pos: [-0.55, 0.05, 0.15],
        explodedOffset: [-0.85, 0.4, 0.2],
        svgRect: { x: 56, y: 60, w: 112, h: 52 },
      },
      {
        id: 'iso-xfmr',
        labelAr: 'محول الخرج المعزول',
        labelEn: 'RF Isolation Transformer',
        color: '#F59E0B',
        descAr: 'يعزل خرج التردد العالي عن الأرضي لحماية المريض من الحروق عند نقاط التلامس العرضية.',
        size: [0.85, 0.65, 0.35],
        pos: [0.62, 0.05, 0.15],
        explodedOffset: [0.85, 0.4, 0.2],
        svgRect: { x: 188, y: 60, w: 112, h: 52 },
      },
      {
        id: 'front-panel',
        labelAr: 'اللوحة الأمامية ومنافذ القطع والتخثير',
        labelEn: 'Front Control & Output Ports',
        color: '#38BDF8',
        descAr: 'تشمل شاشات القدرة (أصفر للقطع / أزرق للتخثير)، مقبس القلم أحادي القطب، مقبس ثنائي القطب، ومؤشر إنذار REM.',
        size: [2.3, 0.9, 0.14],
        pos: [0, -0.05, 0.38],
        explodedOffset: [0, -0.1, 0.85],
        svgRect: { x: 56, y: 122, w: 244, h: 40 },
      },
    ],
  },
];
