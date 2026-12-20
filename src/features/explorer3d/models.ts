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

export type InternalShape3D = 'board' | 'battery' | 'capacitor' | 'fan' | 'connector' | 'transformer' | 'printer' | 'module';

export interface InternalPart3D {
  id: string;
  labelAr: string;
  labelEn: string;
  color: string;
  descAr: string;
  descEn: string;
  shape: InternalShape3D;
  position: Vector3Tuple;
  size: Vector3Tuple;
  explodedOffset: Vector3Tuple;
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
  internals: InternalPart3D[];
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
    internals: [
      {
        id: 'ecg-lead-inputs', labelAr: 'مداخل الأقطاب والحماية', labelEn: 'Lead inputs and protection', color: '#38BDF8', shape: 'connector',
        descAr: 'موصلات الأقطاب ومرحلة الحماية الأولية تحدّ من جهود العبور قبل وصول الإشارة إلى مضخمات القياس.',
        descEn: 'Lead sockets and the input protection stage limit transients before signals reach the measurement amplifiers.',
        position: [-0.38, 0.48, 0], size: [0.62, 0.16, 0.42], explodedOffset: [-0.2, 0.28, 0.08],
      },
      {
        id: 'ecg-afe', labelAr: 'مضخم الإشارات الحيوية', labelEn: 'ECG analog front end', color: '#2DD4BF', shape: 'board',
        descAr: 'يضخّم الإشارة التفاضلية الصغيرة ويهيئها للتحويل الرقمي مع رفض مناسب للإشارات المشتركة.',
        descEn: 'Amplifies the small differential signal and prepares it for digitization while rejecting common-mode interference.',
        position: [0.28, 0.47, 0], size: [0.62, 0.12, 0.4], explodedOffset: [0.2, 0.28, 0.08],
      },
      {
        id: 'ecg-mainboard', labelAr: 'لوحة المعالجة والتحكم', labelEn: 'Processing and control board', color: '#34D399', shape: 'board',
        descAr: 'تجمع بيانات القنوات وتدير المعالجة والعرض والتخزين والاتصال. الترتيب هنا تخطيطي عام.',
        descEn: 'Collects channel data and manages processing, display, storage, and communications. This layout is schematic.',
        position: [-0.30, 0.12, 0], size: [0.72, 0.13, 0.43], explodedOffset: [-0.22, 0, 0.14],
      },
      {
        id: 'ecg-isolated-supply', labelAr: 'مزود الطاقة المعزول', labelEn: 'Isolated power supply', color: '#F59E0B', shape: 'transformer',
        descAr: 'يحوّل طاقة البطارية إلى خطوط الجهد التي تحتاجها الدوائر، مع حاجز عزل كهربائي في التصميم الطبي.',
        descEn: 'Converts battery power into the rails used by the electronics, with an isolation barrier in medical designs.',
        position: [0.31, 0.12, 0], size: [0.54, 0.20, 0.4], explodedOffset: [0.22, 0, 0.14],
      },
      {
        id: 'ecg-printer', labelAr: 'الطابعة الحرارية', labelEn: 'Thermal recorder', color: '#F472B6', shape: 'printer',
        descAr: 'تطبع موجات ECG على ورق حراري في الأجهزة المزوّدة بمسجل ورقي.',
        descEn: 'Prints ECG traces on thermal paper in devices fitted with a paper recorder.',
        position: [-0.28, -0.23, 0], size: [0.68, 0.20, 0.4], explodedOffset: [-0.2, -0.24, 0.08],
      },
      {
        id: 'ecg-battery', labelAr: 'حزمة البطارية', labelEn: 'Battery pack', color: '#A78BFA', shape: 'battery',
        descAr: 'تغذي الجهاز أثناء التنقل؛ السعة ونوع الخلايا يختلفان حسب الشركة والطراز.',
        descEn: 'Powers the monitor while mobile; capacity and cell chemistry vary by manufacturer and model.',
        position: [0.30, -0.24, 0], size: [0.66, 0.22, 0.4], explodedOffset: [0.2, -0.24, 0.08],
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
    internals: [
      {
        id: 'us-probe-inputs', labelAr: 'مداخل المجسّات ومضخماتها', labelEn: 'Probe inputs and preamps', color: '#38BDF8', shape: 'connector',
        descAr: 'تتصل بها مجسّات الموجات فوق الصوتية؛ وتبدأ قربها مرحلة استقبال الإشارة الضعيفة.',
        descEn: 'Connects ultrasound probes to the system, with the receive chain beginning nearby.',
        position: [-0.43, 0.42, 0], size: [0.60, 0.16, 0.42], explodedOffset: [-0.24, 0.28, 0.06],
      },
      {
        id: 'us-beamformer', labelAr: 'لوحة الإرسال وتشكيل الحزمة', labelEn: 'Transmit and beamformer board', color: '#2DD4BF', shape: 'board',
        descAr: 'تنسّق نبضات الإرسال وتأخيرات عناصر المجس، ثم تجمع الأصداء بحسب خطوط التصوير.',
        descEn: 'Coordinates transmit pulses and element delays, then combines echoes by scan line.',
        position: [0.27, 0.42, 0], size: [0.68, 0.12, 0.42], explodedOffset: [0.24, 0.28, 0.06],
      },
      {
        id: 'us-image-processor', labelAr: 'معالج تكوين الصورة', labelEn: 'Image processing module', color: '#34D399', shape: 'module',
        descAr: 'يعالج بيانات الصدى ويطبق خطوات مثل الكشف والغلاف والتحسين قبل عرض الصورة.',
        descEn: 'Processes echo data and applies steps such as detection, envelope formation, and enhancement before display.',
        position: [-0.35, 0.10, 0], size: [0.64, 0.20, 0.44], explodedOffset: [-0.22, 0.02, 0.14],
      },
      {
        id: 'us-power', labelAr: 'مزود الطاقة', labelEn: 'Power supply', color: '#F59E0B', shape: 'transformer',
        descAr: 'يوفر خطوط تغذية مستقرة للمعالج ومراحل الإرسال والاستقبال والشاشة.',
        descEn: 'Provides stable power rails for processing, transmit/receive stages, and the display.',
        position: [0.35, 0.10, 0], size: [0.58, 0.22, 0.44], explodedOffset: [0.22, 0.02, 0.14],
      },
      {
        id: 'us-cooling', labelAr: 'مروحة التبريد', labelEn: 'Cooling fan', color: '#60A5FA', shape: 'fan',
        descAr: 'تحرك الهواء عبر الهيكل لتبديد حرارة لوحات القدرة والمعالجة.',
        descEn: 'Moves air through the enclosure to remove heat from power and processing boards.',
        position: [-0.30, -0.27, 0], size: [0.40, 0.18, 0.34], explodedOffset: [-0.18, -0.25, 0.1],
      },
      {
        id: 'us-storage', labelAr: 'وحدة الحوسبة والتخزين', labelEn: 'Compute and storage module', color: '#F472B6', shape: 'module',
        descAr: 'تشغّل واجهة المستخدم وتحفظ الإعدادات والصور والبيانات وفق خصائص الجهاز.',
        descEn: 'Runs the user interface and stores settings, images, and data according to the device design.',
        position: [0.31, -0.27, 0], size: [0.58, 0.18, 0.4], explodedOffset: [0.18, -0.25, 0.1],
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
    internals: [
      {
        id: 'aed-controller', labelAr: 'لوحة التحكم وتحليل النظم', labelEn: 'Control and rhythm analysis board', color: '#38BDF8', shape: 'board',
        descAr: 'تقرأ الإشارة من الأقطاب وتتحكم بتسلسل الإرشادات والشحن. هذا تمثيل تعليمي عام.',
        descEn: 'Reads the electrode signal and controls prompts and charging sequence. This is a generic educational representation.',
        position: [-0.34, 0.35, 0], size: [0.72, 0.14, 0.42], explodedOffset: [-0.22, 0.3, 0.08],
      },
      {
        id: 'aed-battery', labelAr: 'البطارية', labelEn: 'Battery', color: '#A78BFA', shape: 'battery',
        descAr: 'مصدر الطاقة المحمول؛ يختلف نوع البطارية وإمكانية استبدالها حسب طراز AED.',
        descEn: 'Portable energy source; battery type and replacement options vary by AED model.',
        position: [0.28, 0.35, 0], size: [0.62, 0.20, 0.40], explodedOffset: [0.22, 0.3, 0.08],
      },
      {
        id: 'aed-capacitor', labelAr: 'مكثف تخزين الطاقة', labelEn: 'Energy storage capacitor', color: '#F59E0B', shape: 'capacitor',
        descAr: 'يخزن الطاقة الكهربائية اللازمة لمرحلة الخرج قبل إطلاق النبضة العلاجية.',
        descEn: 'Stores electrical energy for the output stage before the therapeutic pulse is delivered.',
        position: [-0.34, -0.05, 0], size: [0.42, 0.32, 0.36], explodedOffset: [-0.22, 0, 0.12],
      },
      {
        id: 'aed-output', labelAr: 'مرحلة الخرج عالي الجهد', labelEn: 'High-voltage output stage', color: '#FB7185', shape: 'transformer',
        descAr: 'تضم عناصر تحويل وقياس الخرج وتوصيله إلى الأقطاب حسب تصميم الجهاز.',
        descEn: 'Contains conversion and output-monitoring elements that connect to the pads according to the device design.',
        position: [0.30, -0.05, 0], size: [0.58, 0.22, 0.40], explodedOffset: [0.22, 0, 0.12],
      },
      {
        id: 'aed-speaker', labelAr: 'السماعة والتنبيه', labelEn: 'Speaker and prompts', color: '#2DD4BF', shape: 'module',
        descAr: 'تقدم الإرشادات الصوتية والتنبيهات للمستخدم أثناء تشغيل الجهاز.',
        descEn: 'Provides voice prompts and alerts to the user while the device is operating.',
        position: [0, -0.37, 0], size: [0.54, 0.14, 0.32], explodedOffset: [0, -0.30, 0.10],
      },
    ],
  },
];
