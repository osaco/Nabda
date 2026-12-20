import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  Package,
  Share2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  downloadProgressBackupFile,
  exportProgressBackup,
  importProgressBackup,
  MAX_BACKUP_BYTES,
} from '@/core/backup';
import { db, type InstalledPack } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import {
  exportPackToNabda,
  importPackFromNabda,
  shareOrDownloadPack,
} from '@/core/pack';
import type { Deck, PackManifest } from '@/core/schemas/content';
import { formatBytes, getStorageEstimate, type StorageEstimateInfo } from '@/core/storage';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';

interface CatalogPack extends PackManifest {
  url: string;
  descriptionAr?: string;
}

interface CatalogResponse {
  updatedAt: string;
  packs: CatalogPack[];
}

export function DownloadsPage() {
  const [storage, setStorage] = useState<StorageEstimateInfo>({
    usageBytes: null,
    quotaBytes: null,
    persisted: null,
  });
  const [catalog, setCatalog] = useState<CatalogPack[]>([]);
  const [catalogOffline, setCatalogOffline] = useState(false);
  const [installed, setInstalled] = useState<Map<string, InstalledPack>>(new Map());
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const progressBackupInputRef = useRef<HTMLInputElement | null>(null);

  const refreshState = useCallback(async () => {
    const [est, rows] = await Promise.all([
      getStorageEstimate(),
      db.installedPacks.toArray(),
    ]);
    setStorage(est);
    setInstalled(new Map(rows.map((r) => [r.id, r])));
  }, []);

  useEffect(() => {
    void refreshState();
    let active = true;
    fetch('./packs/manifest.json')
      .then((res) => {
        if (!res.ok) throw new Error('Catalog unavailable');
        return res.json() as Promise<CatalogResponse>;
      })
      .then((data) => {
        if (active && Array.isArray(data.packs)) {
          setCatalog(data.packs);
          setCatalogOffline(false);
        }
      })
      .catch(() => {
        if (active) setCatalogOffline(true);
      });
    return () => {
      active = false;
    };
  }, [refreshState]);

  const handleDownloadPack = async (pack: CatalogPack) => {
    setFeedback(null);
    setDownloadingId(pack.id);
    setDownloadPct(5);
    try {
      const response = await fetch(pack.url);
      if (!response.ok) throw new Error('تعذّر تحميل ملف الحزمة من الخادم.');

      let bytes: Uint8Array;
      if (response.body && typeof response.body.getReader === 'function') {
        const reader = response.body.getReader();
        const total = Number(response.headers.get('content-length')) || pack.sizeBytes || 1;
        const chunks: Uint8Array[] = [];
        let received = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            setDownloadPct(Math.min(95, Math.round((received / total) * 95)));
          }
        }
        bytes = new Uint8Array(received);
        let offset = 0;
        for (const c of chunks) {
          bytes.set(c, offset);
          offset += c.byteLength;
        }
      } else {
        bytes = new Uint8Array(await response.arrayBuffer());
      }

      const result = await importPackFromNabda(bytes);
      setDownloadPct(100);
      setFeedback({
        kind: 'ok',
        text: `تم تثبيت «${result.manifest.titleAr}» بنجاح (${result.decksImported} مجموعة، ${result.cardsImported} بطاقة، ${result.termsImported} مصطلحاً).`,
      });
      await refreshState();
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: (err as Error).message || 'حدث خطأ أثناء تحميل الحزمة.',
      });
    } finally {
      setDownloadingId(null);
      setDownloadPct(0);
    }
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);
    try {
      const buffer = await file.arrayBuffer();
      const result = await importPackFromNabda(new Uint8Array(buffer));
      setFeedback({
        kind: 'ok',
        text: `تم استيراد «${result.manifest.titleAr}» بنجاح (${result.cardsImported} بطاقة، ${result.statesImported} سجل تقدم، ${result.termsImported} مصطلحاً).`,
      });
      await refreshState();
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: (err as Error).message || 'فشل استيراد ملف .nabda.',
      });
    }
  };

  const handleExportBackup = async () => {
    setFeedback(null);
    try {
      const [deckRows, cardRows, stateRows, terms, media] = await Promise.all([
        db.decks.toArray(),
        db.cards.toArray(),
        db.cardStates.toArray(),
        db.terms.toArray(),
        db.media.toArray(),
      ]);

      const cardsByDeck = new Map<string, typeof cardRows>();
      for (const row of cardRows) {
        const list = cardsByDeck.get(row.deckId) ?? [];
        list.push(row);
        cardsByDeck.set(row.deckId, list);
      }

      const decks: Deck[] = deckRows.map((d) => ({
        id: d.id,
        version: 1,
        reviewStatus: 'ai-draft',
        sources: [{ title: d.titleAr, license: 'OWN' }],
        tags: [],
        titleAr: d.titleAr,
        titleEn: d.titleEn,
        descriptionAr: d.descriptionAr,
        cards: (cardsByDeck.get(d.id) ?? []).map((r) => r.card),
      }));

      const { bytes, filename } = await exportPackToNabda({
        id: `nabda-backup-${new Date().toISOString().slice(0, 10)}`,
        titleAr: 'نسخة نبضة الاحتياطية',
        version: 1,
        decks,
        cardStates: stateRows,
        terms,
        media,
      });

      await shareOrDownloadPack(bytes, filename, 'نسخة نبضة الاحتياطية');
      setFeedback({ kind: 'ok', text: ar.downloads.shareHowTo });
    } catch (err) {
      setFeedback({ kind: 'err', text: (err as Error).message });
    }
  };

  const handleExportProgress = async () => {
    setFeedback(null);
    try {
      downloadProgressBackupFile(await exportProgressBackup());
      setFeedback({ kind: 'ok', text: ar.downloads.progressBackupExported });
    } catch {
      setFeedback({ kind: 'err', text: ar.downloads.progressBackupExportError });
    }
  };

  const handleImportProgress = async (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);
    try {
      if (file.size > MAX_BACKUP_BYTES) {
        setFeedback({ kind: 'err', text: ar.downloads.progressBackupTooLarge });
        return;
      }
      await importProgressBackup(await file.text());
      setFeedback({ kind: 'ok', text: ar.downloads.progressBackupImported });
      await refreshState();
    } catch {
      setFeedback({ kind: 'err', text: ar.downloads.progressBackupImportError });
    } finally {
      if (progressBackupInputRef.current) progressBackupInputRef.current.value = '';
    }
  };

  const percent =
    storage.usageBytes !== null && storage.quotaBytes && storage.quotaBytes > 0
      ? Math.min(100, Math.round((storage.usageBytes / storage.quotaBytes) * 100))
      : 0;

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-xl font-bold text-ink">{ar.downloads.title}</h1>
        <p className="text-sm leading-relaxed text-ink-muted">{ar.downloads.subtitle}</p>
      </header>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
            feedback.kind === 'ok'
              ? 'border-pulse/40 bg-pulse-soft/60 text-ink'
              : 'border-alarm-high/40 bg-alarm-high/10 text-alarm-high'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-bold text-ink">{ar.downloads.availablePacksTitle}</h2>
        {catalogOffline && (
          <Card className="border-alarm-medium/30 bg-alarm-medium/5">
            <p className="text-xs leading-relaxed text-ink-muted">
              {ar.downloads.offlineCatalogNote}
            </p>
          </Card>
        )}

        {catalog.length === 0 && !catalogOffline ? (
          <Card className="py-6 text-center text-sm text-ink-muted">
            {ar.downloads.noPacksYet}
          </Card>
        ) : (
          <div className="space-y-3">
            {catalog.map((pack) => {
              const local = installed.get(pack.id);
              const isDownloading = downloadingId === pack.id;
              const isReady = local && local.manifest.version >= pack.version;
              const hasUpdate = local && local.manifest.version < pack.version;

              return (
                <Card key={pack.id} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-pulse" aria-hidden="true" />
                        <h3 className="text-sm font-bold text-ink">{pack.titleAr}</h3>
                      </div>
                      {pack.descriptionAr && (
                        <p className="text-xs leading-relaxed text-ink-muted">
                          {pack.descriptionAr}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">
                        <BdiLtr>{formatBytes(pack.sizeBytes)}</BdiLtr>
                      </Badge>
                      <Badge variant="neutral">
                        <BdiLtr>v{pack.version}</BdiLtr>
                      </Badge>
                      {isDownloading ? (
                        <Badge variant="clinical">
                          {ar.downloads.statusDownloading} {downloadPct}%
                        </Badge>
                      ) : isReady ? (
                        <Badge variant="pulse">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{ar.downloads.statusReady}</span>
                        </Badge>
                      ) : hasUpdate ? (
                        <Badge variant="draft">{ar.downloads.statusUpdateAvailable}</Badge>
                      ) : (
                        <Badge variant="neutral">{ar.downloads.statusNotDownloaded}</Badge>
                      )}
                    </div>
                  </div>

                  {isDownloading && (
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div className="h-full bg-pulse" style={{ width: `${downloadPct}%` }} />
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => void handleDownloadPack(pack)}
                      disabled={isDownloading}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>{hasUpdate ? ar.downloads.updateBtn : ar.downloads.downloadBtn}</span>
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <Card
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleImportFile(e.dataTransfer.files?.[0]);
        }}
        className={`space-y-3 border-dashed ${
          isDragging ? 'border-pulse bg-pulse-soft/30' : 'border-border'
        }`}
      >
        <h2 className="text-sm font-bold text-ink">{ar.downloads.importPackTitle}</h2>
        <p className="text-xs leading-relaxed text-ink-muted">{ar.downloads.importPackDesc}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{ar.downloads.importPackBtn}</span>
          </Button>
          <Button variant="secondary" onClick={() => void handleExportBackup()}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{ar.downloads.exportBackupBtn}</span>
          </Button>
        </div>
        <p className="text-[11px] leading-relaxed text-ink-muted">{ar.downloads.shareHowTo}</p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".nabda,.zip"
          className="hidden"
          onChange={(e) => {
            void handleImportFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </Card>

      <Card className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-ink">{ar.downloads.progressBackupTitle}</h2>
          <p className="text-xs leading-relaxed text-ink-muted">{ar.downloads.progressBackupHint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void handleExportProgress()}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{ar.downloads.exportProgressJsonBtn}</span>
          </Button>
          <Button variant="secondary" onClick={() => progressBackupInputRef.current?.click()}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{ar.downloads.importProgressJsonBtn}</span>
          </Button>
        </div>
        <input
          ref={progressBackupInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => void handleImportProgress(e.target.files?.[0])}
        />
      </Card>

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
    </div>
  );
}
