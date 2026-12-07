/**
 * Open in Geocore (Geocore D2.0-6416): the toolbar's key and its popover, which send the sky on screen to Geocore as a
 * sky code. The main key opens geocore.fun with the code in the link (Geocore rebuilds the sky on the player's device at
 * that screen's sharpness, so no file is made); the code itself is shown with Copy, for pasting on another device; and
 * Export a PNG opens the file guide, for other programs and Geocore for Windows.
 *
 * The code is written when the popover opens (the scene can change while it is closed). The popover closes on Escape or
 * a click outside it, and gives focus back to the key.
 */

import {
  GEOCORE_SKY_URL,
  currentSkyCode,
  geocoreSkyLink,
  layersOf,
  presetNameOf,
} from '@/geocore/skyLink';
import { selectSceneParams, useAppStore, useToastStore } from '@/state';
import { ExternalLinkIcon, GlobeIcon } from '@/ui/icons';
import { useEffect, useId, useRef, useState } from 'react';

interface OpenInGeocoreProps {
  /** A picture of the sky now (the viewport as a data URL), for the popover's thumbnail. */
  onCapture: () => string | null;
  /** Open the PNG export guide. */
  onExportPng: () => void;
  /** The engine was opened from Geocore (`?for=geocore`): the key is lit to say where to finish. */
  fromGeocore: boolean;
}

interface Sent {
  code: string;
  name: string;
  seed: number;
  layers: string;
  picture: string | null;
}

export function OpenInGeocore({ onCapture, onExportPng, fromGeocore }: OpenInGeocoreProps) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const codeId = useId();

  // The code of the sky as it is when the popover opens.
  useEffect(() => {
    if (!open) return;
    let live = true;
    const scene = selectSceneParams(useAppStore.getState());
    const picture = onCapture();
    void currentSkyCode().then((code) => {
      if (!live) return;
      setSent({
        code,
        name: presetNameOf(scene) ?? 'Your sky',
        seed: scene.seed,
        layers: layersOf(scene),
        picture,
      });
    });
    return () => {
      live = false;
    };
  }, [open, onCapture]);

  // Escape and a click outside close it; focus goes back to the key.
  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target))
        setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    panelRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const copy = async () => {
    if (!sent) return;
    try {
      await navigator.clipboard.writeText(sent.code);
      useToastStore
        .getState()
        .addToast('success', 'Sky code copied. Paste it in Geocore on any device.', 4000);
    } catch {
      useToastStore
        .getState()
        .addToast('warning', 'Copy was blocked: select the code and copy it by hand.', 6000);
    }
  };

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((now) => !now)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`focus-ring flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-semibold transition-all active:scale-95 ${
          fromGeocore || open
            ? 'bg-accent text-white shadow-lg shadow-accent/30 hover:bg-accent-hover'
            : 'bg-accent/15 text-accent ring-1 ring-accent/30 hover:bg-accent/25'
        }`}
        title="Send this sky to Geocore"
      >
        <GlobeIcon size={14} />
        <span>Open in Geocore</span>
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-labelledby={titleId}
          className="absolute top-9 right-0 z-50 w-[22rem] rounded-xl bg-bg-elevated p-4 text-[12px] text-text-secondary shadow-2xl ring-1 ring-white/10 backdrop-blur-md"
          style={{ animation: 'fadeIn 0.15s ease-out' }}
        >
          <h2 id={titleId} className="text-[14px] font-semibold text-text-primary">
            Send this sky to Geocore
          </h2>

          <div className="mt-3 flex items-center gap-3">
            <div className="h-14 w-20 shrink-0 overflow-hidden rounded-md bg-black ring-1 ring-white/10">
              {sent?.picture && (
                <img src={sent.picture} alt="" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="min-w-0 leading-snug">
              <p className="truncate font-medium text-text-primary">{sent?.name ?? ' '}</p>
              <p className="truncate">
                {sent ? `Seed ${sent.seed} · ${sent.layers}` : 'Writing the code…'}
              </p>
              {sent && <p>{sent.code.length} characters, no file</p>}
            </div>
          </div>

          <a
            href={sent ? geocoreSkyLink(sent.code) : GEOCORE_SKY_URL}
            target="_blank"
            rel="noopener"
            aria-disabled={!sent}
            onClick={(event) => {
              if (!sent) event.preventDefault();
            }}
            className="focus-ring mt-3 flex h-9 items-center justify-center gap-1.5 rounded-lg bg-accent text-[13px] font-semibold text-white shadow-lg transition-all hover:bg-accent-hover active:scale-[0.98]"
          >
            Open in Geocore
            <ExternalLinkIcon size={11} />
          </a>
          <p className="mt-2 leading-relaxed">
            Opens geocore.fun with this sky behind the globe. Geocore rebuilds it on your device, at
            your screen&rsquo;s sharpness.
          </p>

          <div className="mt-3 border-t border-white/8 pt-3">
            <label htmlFor={codeId} className="font-medium text-text-primary">
              Sky code
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id={codeId}
                readOnly
                value={sent?.code ?? ''}
                onFocus={(event) => event.currentTarget.select()}
                className="min-w-0 flex-1 rounded-md bg-white/5 px-2 py-1.5 font-mono text-[11px] text-text-primary ring-1 ring-white/8 focus:ring-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void copy()}
                disabled={!sent}
                className="focus-ring rounded-md bg-white/5 px-3 text-[12px] font-medium text-text-primary ring-1 ring-white/10 transition-all hover:bg-white/10 active:scale-95 disabled:opacity-50"
              >
                Copy
              </button>
            </div>
            <p className="mt-1.5 leading-relaxed">
              For another device: paste it in Geocore ▸ Preferences ▸ Effects ▸ Sky.
            </p>
            <p className="mt-2">
              Need a file for another program?{' '}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onExportPng();
                }}
                className="focus-ring rounded font-medium text-accent transition-colors hover:text-accent-hover"
              >
                Export a PNG
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
