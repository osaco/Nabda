import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, 'crypto', {
    value: webcrypto,
    configurable: true,
  });
}

// E3: Stub HTMLCanvasElement.prototype.getContext cleanly in jsdom to eliminate stderr noise
if (typeof HTMLCanvasElement !== 'undefined') {
  const noop = () => {};
  const mockCtx2d = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineJoin: 'round',
    lineCap: 'round',
    font: '',
    globalAlpha: 1,
    fillRect: noop,
    clearRect: noop,
    strokeRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    stroke: noop,
    fill: noop,
    arc: noop,
    save: noop,
    restore: noop,
    scale: noop,
    translate: noop,
    setTransform: noop,
    fillText: noop,
    measureText: () => ({ width: 0 }),
    drawImage: noop,
  };
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    writable: true,
    value: (type: string) => (type === '2d' ? mockCtx2d : null),
  });
}
