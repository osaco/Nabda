import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Stethoscope } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Card } from '@/ui/Card';
import { DisclaimerBanner } from '@/ui/DisclaimerBanner';
import { BUILTIN_DEVICES, HOSPITAL_DEPARTMENTS } from './departments';

export function DevicesPage() {
  const [query, setQuery] = useState('');

  const filteredDevices = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BUILTIN_DEVICES;
    return BUILTIN_DEVICES.filter(
      (d) =>
        d.nameAr.toLowerCase().includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold text-ink">{ar.nav.devices}</h1>
        <p className="text-sm text-ink-muted">
          مكتبة الأجهزة الطبية مصنّفة حسب أقسام المستشفى — مع المخططات الكتلية والأعطال والصيانة.
        </p>
      </header>

      <DisclaimerBanner />

      <div className="relative">
        <Search
          className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن جهاز طبي (عربي أو إنجليزي)..."
          className="min-h-touch w-full rounded-xl border border-border bg-surface-elevated pe-3 ps-9 text-sm text-ink"
        />
      </div>

      <div className="space-y-5">
        {HOSPITAL_DEPARTMENTS.map((dept) => {
          const deptDevices = filteredDevices.filter((d) => d.departmentId === dept.id);
          if (deptDevices.length === 0) return null;

          return (
            <section key={dept.id} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">{dept.nameAr}</h2>
                <span className="text-xs text-ink-muted">
                  <BdiLtr>{dept.nameEn}</BdiLtr>
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {deptDevices.map((device) => (
                  <Link
                    key={device.id}
                    to={`/devices/${device.id}`}
                    className="block rounded-2xl border border-border bg-surface-elevated p-4 hover:border-pulse/60"
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Stethoscope className="h-4 w-4 shrink-0 text-pulse" aria-hidden="true" />
                        <h3 className="text-sm font-bold text-ink">{device.nameAr}</h3>
                      </div>
                      <Badge variant={device.status === 'complete' ? 'pulse' : 'neutral'}>
                        {device.status === 'complete' ? 'مكتمل' : 'مخطط'}
                      </Badge>
                    </div>
                    <p className="text-xs text-clinical">
                      <BdiLtr>{device.nameEn}</BdiLtr>
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                      {device.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}

        {filteredDevices.length === 0 && (
          <Card className="py-8 text-center text-sm text-ink-muted">
            لا توجد أجهزة مطابقة لبحثك.
          </Card>
        )}
      </div>
    </div>
  );
}
