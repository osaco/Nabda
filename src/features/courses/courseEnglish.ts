export interface EnglishLessonContent {
  title: string;
  body: string;
  objectives: string[];
}

export const COURSE_CHAPTER_TITLES_EN: Record<string, string> = {
  'ch-dev1-1': 'Patient monitoring in intensive care',
  'ch-safe-1': 'Electrical shock and medical isolation classes',
  'ch-dev2-1': 'Ventilators, anesthesia systems, and dialysis',
  'ch-inst-1': 'Medical measurement systems and calibration',
  'ch-elec-1': 'Amplifiers and analog filters',
  'ch-anat-1': 'Cardiac electrical conduction and respiration',
  'ch-dsp-1': 'Sampling, quantization, and digital filtering',
  'ch-img-1': 'X-ray, computed tomography, and magnetic resonance imaging',
  'ch-emb-1': 'Microcontrollers in medical devices',
  'ch-sens-1': 'Medical transducers and sensors',
};

export const COURSE_LESSONS_EN: Record<string, EnglishLessonContent> = {
  'les-pm-intro': {
    title: 'Patient monitor architecture and the biopotential signal chain',
    body: `A **patient monitor** is central to tracking vital signs in intensive care. An ECG electrode signal is very small (about $1\\text{ mV}$) and may include power-line interference ($50\\text{ Hz}$).

An instrumentation amplifier helps strengthen the useful signal while rejecting common-mode noise:

$$\\text{CMRR}_{\\text{dB}} = 20 \\log_{10}\\left(\\left|\\frac{A_d}{A_{cm}}\\right|\\right)$$

At the standard ECG paper speed of $25\\text{ mm/s}$, heart rate can be estimated with:

$$\\text{HR} = \\frac{300}{N_{\\text{large boxes}}} = \\frac{60}{T_{RR\\,(\\text{s})}}$$

Galvanic isolation before digital processing helps limit unintended leakage current through the patient circuit.`,
    objectives: [
      'Identify the main stages in a patient-monitor block diagram.',
      'Explain how an instrumentation amplifier and CMRR help reject 50 Hz common-mode noise.',
      'Estimate heart rate from the R-R interval at 25 mm/s.',
    ],
  },
  'les-esu-principles': {
    title: 'Electrosurgical units and current density',
    body: `An **electrosurgical unit (ESU)** uses radio-frequency current, typically above $300\\text{ kHz}$, to avoid stimulating nerves and muscles. The heating effect follows Joule's law:

$$P = I^2 R$$

Current density helps explain tissue effects at the active tip and the return electrode:

$$J = \\frac{I}{A}$$

The active tip has a small area, so current density is high. The broad return electrode spreads current over a larger area. Partial loss of return-electrode contact can increase local current density and burn risk, so a return-electrode monitoring circuit can inhibit output.`,
    objectives: [
      'Distinguish monopolar from bipolar electrosurgery.',
      'Relate current density, J = I / A, to return-electrode safety.',
      'Compare Cut, Coag, and Blend waveforms by duty cycle.',
    ],
  },
  'les-micro-macro': {
    title: 'Macroshock, microshock, and leakage current',
    body: `Intact skin has relatively high resistance and limits current in a **macroshock** path, as described by Ohm's law:

$$I = \\frac{V}{R}$$

An intracardiac catheter or internal electrode can bypass much of the skin resistance. A small current may then pass directly through heart tissue, creating a **microshock** hazard. Applied parts intended for direct cardiac connection use stringent protection, such as Type CF classification, together with isolation and leakage-current testing.`,
    objectives: [
      'Compare macroshock and microshock by current path and risk.',
      'Distinguish Type B, BF, and CF applied parts.',
      'Explain why leakage-current and protective-earth checks matter.',
    ],
  },
  'les-dev2-overview': {
    title: 'Introduction to life-support devices',
    body: `This course covers critical life-support equipment, including **ventilators**, **anesthesia systems**, and **hemodialysis machines**. Study their gas and fluid paths together with the sensors and alarms that support safe operation.`,
    objectives: ['Describe the operating principles of critical life-support devices.'],
  },
  'les-inst-error': {
    title: 'Absolute error, relative error, and calibration',
    body: `Measurement accuracy can be described using **absolute error** and **percentage relative error**:

$$E_{\\text{abs}} = |x_{\\text{measured}} - x_{\\text{true}}|, \\quad E_{\\text{rel}}\\% = \\frac{E_{\\text{abs}}}{|x_{\\text{true}}|} \\times 100\\%$$

Calibration compares an instrument with a suitable reference so that measurement error can be evaluated.`,
    objectives: ['Calculate absolute and relative error and interpret sensor deviation.'],
  },
  'les-elec-rc': {
    title: 'RC filters and cutoff frequency',
    body: `RC filters are used to condition biopotential signals. For a first-order RC filter, the cutoff frequency is:

$$f_c = \\frac{1}{2\\pi R C}$$

The cutoff depends on both resistance and capacitance. Select the filter to preserve the signal features needed for the measurement.`,
    objectives: ['Design a simple RC filter and calculate its cutoff frequency.'],
  },
  'les-anat-heart': {
    title: 'Cardiac electrical conduction and ECG waves',
    body: `The normal electrical impulse begins at the sinoatrial (**SA**) node and is associated with the **P wave**. It passes through the atrioventricular (**AV**) node and His-Purkinje conduction system, producing the **QRS complex**. Ventricular recovery is represented by the **T wave**.`,
    objectives: ['Relate the P, QRS, and T waves to cardiac physiology.'],
  },
  'les-dsp-nyquist': {
    title: 'Nyquist sampling and the ADC',
    body: `To avoid aliasing, the sampling rate must be greater than twice the highest frequency of interest:

$$f_s > 2 f_{\\max}$$

For an $N$-bit ADC, the ideal least-significant-bit voltage step is approximately:

$$\\text{LSB} = \\frac{V_{\\text{ref}}}{2^N}$$`,
    objectives: ['Apply the Nyquist condition and calculate ADC resolution.'],
  },
  'les-img-overview': {
    title: 'Comparing medical imaging methods',
    body: `X-ray and **CT** form images using X-ray attenuation. **MRI** uses magnetic resonance and does not use ionizing X-rays. **Ultrasound** forms images from returning acoustic echoes. Each method therefore relies on a different physical interaction and has different strengths and constraints.`,
    objectives: ['Compare the principles of X-ray, CT, MRI, and ultrasound.'],
  },
  'les-emb-intro': {
    title: 'Reading sensors with ADCs and hardware timers',
    body: `Medical prototypes may use microcontrollers such as **Arduino** and **ESP32** to sample analog sensor signals. Hardware timers help maintain a regular sampling interval, while the ADC converts each analog input into a digital value for later processing.`,
    objectives: ['Explain the roles of hardware timers and ADCs in embedded medical systems.'],
  },
  'les-sens-intro': {
    title: 'Optical, pressure, and piezoelectric sensors',
    body: `Biomedical sensors convert physical or chemical phenomena into signals that can be processed. Examples include pressure, flow, optical absorption, and ionic potential. Sensor choice depends on the measured quantity, expected range, response time, and measurement conditions.`,
    objectives: ['Distinguish common transducer types used in medical devices.'],
  },
};
