import anesthesiaMachineJson from '../../../content/devices/anesthesia-machine.json';
import cbcAnalyzerJson from '../../../content/devices/cbc-analyzer.json';
import centrifugeJson from '../../../content/devices/centrifuge.json';
import ctJson from '../../../content/devices/ct.json';
import defibrillatorJson from '../../../content/devices/defibrillator.json';
import ecgJson from '../../../content/devices/ecg.json';
import esuJson from '../../../content/devices/esu.json';
import hemodialysisJson from '../../../content/devices/hemodialysis.json';
import mriJson from '../../../content/devices/mri.json';
import patientMonitorJson from '../../../content/devices/patient-monitor.json';
import plannedJson from '../../../content/devices/planned-devices.json';
import tensJson from '../../../content/devices/tens.json';
import ultrasoundTherapyJson from '../../../content/devices/ultrasound-therapy.json';
import ventilatorJson from '../../../content/devices/ventilator.json';
import xrayJson from '../../../content/devices/xray.json';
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
  anesthesiaMachineJson as Device,
  defibrillatorJson as Device,
  ecgJson as Device,
  mriJson as Device,
  ctJson as Device,
  xrayJson as Device,
  centrifugeJson as Device,
  cbcAnalyzerJson as Device,
  tensJson as Device,
  ultrasoundTherapyJson as Device,
  hemodialysisJson as Device,
  ...(plannedJson as Device[]),
];

export function getDeviceById(id: string): Device | undefined {
  return BUILTIN_DEVICES.find((d) => d.id === id);
}
