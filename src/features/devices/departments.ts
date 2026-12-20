import defibrillatorJson from '../../../content/devices/defibrillator.json';
import ecgJson from '../../../content/devices/ecg.json';
import esuJson from '../../../content/devices/esu.json';
import patientMonitorJson from '../../../content/devices/patient-monitor.json';
import plannedJson from '../../../content/devices/planned-devices.json';
import ventilatorJson from '../../../content/devices/ventilator.json';
import type { Device } from '@/core/schemas/content';

export interface DepartmentMeta {
  id: string;
  nameAr: string;
  nameEn: string;
}

export const HOSPITAL_DEPARTMENTS: DepartmentMeta[] = [
  { id: 'icu', nameAr: 'العناية المركزة', nameEn: 'ICU' },
  { id: 'or', nameAr: 'غرفة العمليات', nameEn: 'Operating Room' },
  { id: 'cardiology', nameAr: 'أمراض القلب', nameEn: 'Cardiology' },
  { id: 'radiology', nameAr: 'الأشعة والتصوير الطبي', nameEn: 'Radiology' },
  { id: 'laboratory', nameAr: 'المختبر الطبي', nameEn: 'Laboratory' },
  { id: 'rehab', nameAr: 'العلاج الطبيعي وإعادة التأهيل', nameEn: 'Rehabilitation' },
  { id: 'dialysis', nameAr: 'غسيل الكلى', nameEn: 'Dialysis' },
];

export const BUILTIN_DEVICES: Device[] = [
  patientMonitorJson as Device,
  ventilatorJson as Device,
  esuJson as Device,
  defibrillatorJson as Device,
  ecgJson as Device,
  ...(plannedJson as Device[]),
];

export function getDeviceById(id: string): Device | undefined {
  return BUILTIN_DEVICES.find((d) => d.id === id);
}
