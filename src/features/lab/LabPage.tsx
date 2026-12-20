import { useState } from 'react';
import { Activity, Zap } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { DisclaimerBanner } from '@/ui/DisclaimerBanner';
import { Button } from '@/ui/Button';
import { EsuSim } from './EsuSim';
import { PatientMonitorSim } from './PatientMonitorSim';

type LabTab = 'monitor' | 'esu';

export function LabPage() {
  const [activeTab, setActiveTab] = useState<LabTab>('monitor');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink">{ar.lab.title}</h1>
        <p className="mt-1 text-sm text-ink-muted">{ar.lab.subtitle}</p>
      </div>

      <DisclaimerBanner />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={ar.lab.title}>
        <Button
          role="tab"
          aria-selected={activeTab === 'monitor'}
          variant={activeTab === 'monitor' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('monitor')}
        >
          <Activity className="h-4 w-4" aria-hidden="true" />
          {ar.lab.tabMonitor}
        </Button>

        <Button
          role="tab"
          aria-selected={activeTab === 'esu'}
          variant={activeTab === 'esu' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('esu')}
        >
          <Zap className="h-4 w-4" aria-hidden="true" />
          {ar.lab.tabEsu}
        </Button>
      </div>

      {activeTab === 'monitor' ? <PatientMonitorSim /> : <EsuSim />}
    </div>
  );
}
