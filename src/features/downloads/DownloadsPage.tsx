import { useEffect, useState } from 'react';
import { HardDrive, Package, ShieldCheck } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { formatBytes, getStorageEstimate, type StorageEstimateInfo } from '@/core/storage';
import { Card } from '@/ui/Card';
import { BdiLtr } from '@/ui/BdiLtr';
import { Badge } from '@/ui/Badge';

export function DownloadsPage() {
  const [storage, setStorage] = useState<StorageEstimateInfo>({
    usageBytes: null,
    quotaBytes: null,
    persisted: null,
  });

  useEffect(() => {
    let active = true;
    void getStorageEstimate().then((info) => {
      if (active) setStorage(info);
    });
    return () => {
      active = false;
    };
  }, []);

  const percent =
    storage.usageBytes !== null && storage.quotaBytes && storage.quotaBytes > 0
      ? Math.min(100, Math.round((storage.usageBytes / storage.quotaBytes) * 100))
      : 0;

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold text-ink">{ar.downloads.title}</h1>
        <p className="text-sm leading-relaxed text-ink-muted">{ar.downloads.subtitle}</p>
      </header>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardDrive className="h-5 w-5 text-pulse" aria-hidden="true" />
            <h2 className="text-sm font-bold text-ink">{ar.downloads.storageTitle}</h2>
          </div>
          {storage.persisted !== null && (
            <Badge variant={storage.persisted ? 'pulse' : 'draft'}>
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{storage.persisted ? 'دائم' : 'مؤقت'}</span>
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-subtle p-3 text-sm">
          <div>
            <p className="text-xs text-ink-muted">{ar.downloads.usedLabel}</p>
            <p className="font-bold text-ink">
              <BdiLtr>{formatBytes(storage.usageBytes)}</BdiLtr>
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">{ar.downloads.quotaLabel}</p>
            <p className="font-bold text-ink">
              <BdiLtr>{formatBytes(storage.quotaBytes)}</BdiLtr>
            </p>
          </div>
        </div>

        <div
          className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full bg-pulse" style={{ width: `${percent}%` }} />
        </div>

        <p className="text-xs leading-relaxed text-ink-muted">
          {storage.persisted === true
            ? ar.downloads.storagePersistent
            : storage.persisted === false
              ? ar.downloads.storageTemporary
              : ar.downloads.storageUnknown}
        </p>
      </Card>

      <Card className="flex flex-col items-center justify-center gap-2 py-8 text-center">
        <Package className="h-8 w-8 text-ink-muted" aria-hidden="true" />
        <p className="max-w-sm text-sm leading-relaxed text-ink-muted">{ar.downloads.noPacksYet}</p>
      </Card>
    </div>
  );
}
