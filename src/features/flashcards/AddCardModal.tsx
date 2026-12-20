import { useState } from 'react';
import { db } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import type { Card } from '@/core/schemas/content';
import { Button } from '@/ui/Button';
import { OcclusionEditor, type OcclusionMask } from './OcclusionEditor';

export interface AddCardModalProps {
  deckId: string;
  onClose: () => void;
  onSaved: () => void;
}

type CardKind = 'basic' | 'cloze' | 'occlusion';

export function AddCardModal({ deckId, onClose, onSaved }: AddCardModalProps) {
  const [kind, setKind] = useState<CardKind>('basic');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [clozeText, setClozeText] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState('image/png');
  const [masks, setMasks] = useState<OcclusionMask[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleImageFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    setImageMime(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setMasks([]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setError(null);
    const tags = tagsRaw
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const cardId = `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const baseMeta = {
      id: cardId,
      version: 1,
      reviewStatus: 'reviewed' as const,
      sources: [{ title: 'User Card', license: 'OWN' as const }],
      tags,
    };

    let card: Card;
    if (kind === 'basic') {
      if (!front.trim() || !back.trim()) {
        setError('يرجى تعبئة الوجه الأمامي والخلفي.');
        return;
      }
      card = { ...baseMeta, kind: 'basic', front: front.trim(), back: back.trim() };
    } else if (kind === 'cloze') {
      if (!clozeText.trim() || !/\{\{c\d+::.+?\}\}/.test(clozeText)) {
        setError('يرجى إدخال نص يحتوي على فراغ بصيغة {{c1::الكلمة}}.');
        return;
      }
      card = { ...baseMeta, kind: 'cloze', text: clozeText.trim() };
    } else {
      if (!imageUrl || masks.length === 0) {
        setError('يرجى اختيار صورة ورسم منطقة إخفاء واحدة على الأقل.');
        return;
      }
      const imageId = `media-${Date.now()}`;
      await db.media.put({
        id: imageId,
        mimeType: imageMime,
        dataUrl: imageUrl,
        sizeBytes: imageUrl.length,
        createdAt: Date.now(),
      });
      card = { ...baseMeta, kind: 'occlusion', imageId, masks };
    }

    await db.cards.put({ id: card.id, deckId, card });
    onSaved();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-card-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface-elevated p-5 space-y-4">
        <h2 id="add-card-title" className="text-lg font-bold text-ink">
          {ar.flashcards.addCardTitle}
        </h2>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['basic', ar.flashcards.kindBasic],
              ['cloze', ar.flashcards.kindCloze],
              ['occlusion', ar.flashcards.kindOcclusion],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`min-h-touch rounded-xl border px-2 text-xs font-bold ${
                kind === k
                  ? 'border-pulse bg-pulse-soft text-pulse-strong'
                  : 'border-border bg-surface text-ink-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {kind === 'basic' && (
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs text-ink-muted">{ar.flashcards.frontLabel}</span>
              <textarea
                rows={2}
                value={front}
                onChange={(e) => setFront(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-ink-muted">{ar.flashcards.backLabel}</span>
              <textarea
                rows={3}
                value={back}
                onChange={(e) => setBack(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
              />
            </label>
          </div>
        )}

        {kind === 'cloze' && (
          <label className="block space-y-1">
            <span className="text-xs text-ink-muted">{ar.flashcards.clozeLabel}</span>
            <textarea
              rows={3}
              value={clozeText}
              onChange={(e) => setClozeText(e.target.value)}
              placeholder="مثال: وحدة قياس الممانعة هي {{c1::الأوم}}."
              className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
            />
          </label>
        )}

        {kind === 'occlusion' && (
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs text-ink-muted">{ar.flashcards.occlusionUploadLabel}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageFile(e.target.files?.[0])}
                className="block w-full text-xs text-ink-muted"
              />
            </label>
            {imageUrl && (
              <OcclusionEditor imageUrl={imageUrl} masks={masks} onChange={setMasks} />
            )}
          </div>
        )}

        <label className="block space-y-1">
          <span className="text-xs text-ink-muted">{ar.flashcards.tagsLabel}</span>
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            className="min-h-touch w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
          />
        </label>

        {error && <p className="text-xs font-medium text-alarm-high">{error}</p>}

        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => void handleSave()}>
            {ar.flashcards.saveBtn}
          </Button>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {ar.flashcards.cancelBtn}
          </Button>
        </div>
      </div>
    </div>
  );
}
