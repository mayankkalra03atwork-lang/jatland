import { useState } from 'react';
import { Upload, RotateCcw, Sparkles, X } from 'lucide-react';
import { UI_STRINGS } from '../game/i18n';
import { VEHICLE_CATALOG } from '../game/physics';
import { GameSettings, VehicleKind } from '../game/types';

interface GarageModalProps {
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onSpawnVehicle: (kind: VehicleKind) => void;
  onLoadAvatarGlb: (source: File | string) => Promise<void>;
  onLoadSuvGlb: (source: File | string) => Promise<void>;
  onResetModels: () => void;
  onClose: () => void;
}

const KURTA_SWATCHES = [
  { name: 'Safed (White)', hex: '#f8fafc' },
  { name: 'Haldi Gold', hex: '#f59e0b' },
  { name: 'Kala (Black)', hex: '#1e293b' },
  { name: 'Neela (Royal Blue)', hex: '#0284c7' },
  { name: 'Lal (Crimson)', hex: '#dc2626' },
];

const THAR_SWATCHES = [
  { name: 'Kala Sher Black', hex: '#18181b' },
  { name: 'Olive Khaki', hex: '#6f7354' },
  { name: 'Rage Red', hex: '#dc2626' },
  { name: 'Everest White', hex: '#f1f5f9' },
  { name: 'Napoli Green', hex: '#065f46' },
  { name: 'Desert Fury', hex: '#d97706' },
];

export function GarageModal({
  settings,
  onUpdateSettings,
  onSpawnVehicle,
  onLoadAvatarGlb,
  onLoadSuvGlb,
  onResetModels,
  onClose,
}: GarageModalProps) {
  const t = UI_STRINGS[settings.language];
  const [glbUrl, setGlbUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleFile = async (
    file: File | undefined,
    loader: (src: File | string) => Promise<void>,
  ) => {
    if (!file) return;
    setBusy(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      await loader(file);
      setStatusMsg(`${file.name} loaded!`);
    } catch (err) {
      setIsError(true);
      setStatusMsg(err instanceof Error ? err.message : 'Failed to parse .GLB file');
    } finally {
      setBusy(false);
    }
  };

  const handleUrlImport = async (target: 'avatar' | 'suv') => {
    const trimmed = glbUrl.trim();
    if (!trimmed) return;
    setBusy(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      if (target === 'avatar') {
        await onLoadAvatarGlb(trimmed);
      } else {
        await onLoadSuvGlb(trimmed);
      }
      setStatusMsg('3D .GLB URL mounted!');
    } catch (err) {
      setIsError(true);
      setStatusMsg(err instanceof Error ? err.message : 'Failed to fetch .GLB URL');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/88 p-4 pointer-events-auto"
      role="dialog"
      aria-label={t.garageTitle}
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-stone-900 border border-white/15 p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-white">{t.garageTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Haryanvi Pagdi / Safa Toggle */}
        <label className="flex items-center justify-between p-3 rounded-xl bg-stone-950 border border-white/10 cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-white">{t.pagdiLabel}</div>
            <div className="text-[11px] text-stone-400">Traditional royal Rajasthani/Haryanvi turban</div>
          </div>
          <input
            type="checkbox"
            checked={settings.hasPagdi}
            onChange={(e) => onUpdateSettings({ hasPagdi: e.target.checked })}
            className="accent-amber-500 w-5 h-5 cursor-pointer"
          />
        </label>

        {/* Kurta Color Swatches */}
        <div>
          <div className="text-xs uppercase tracking-wider text-stone-400 mb-2">
            {t.kurtaColorLabel}
          </div>
          <div className="flex items-center gap-2.5">
            {KURTA_SWATCHES.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.name}
                aria-label={swatch.name}
                onClick={() => onUpdateSettings({ kurtaColor: swatch.hex })}
                className={`w-9 h-9 rounded-xl border-2 transition-transform cursor-pointer ${
                  settings.kurtaColor.toLowerCase() === swatch.hex.toLowerCase()
                    ? 'border-amber-400 scale-110'
                    : 'border-white/20 hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            ))}
          </div>
        </div>

        {/* Thar 4x4 Paint Swatches */}
        <div>
          <div className="text-xs uppercase tracking-wider text-stone-400 mb-2">
            {t.tharColorLabel}
          </div>
          <div className="flex items-center gap-2.5">
            {THAR_SWATCHES.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.name}
                aria-label={swatch.name}
                onClick={() => onUpdateSettings({ tharColor: swatch.hex })}
                className={`w-9 h-9 rounded-xl border-2 transition-transform cursor-pointer ${
                  settings.tharColor.toLowerCase() === swatch.hex.toLowerCase()
                    ? 'border-amber-400 scale-110'
                    : 'border-white/20 hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            ))}
          </div>
        </div>

        {/* Delhi NCR Vehicle Fleet Spawner */}
        <div className="p-3.5 rounded-xl bg-stone-950 border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
              {t.fleetTitle ?? 'Delhi NCR Fleet (21 Rides)'}
            </div>
            <span className="text-[11px] text-stone-400">Click to spawn &amp; drive</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto pr-1">
            {Object.values(VEHICLE_CATALOG).map((v) => (
              <button
                key={v.kind}
                type="button"
                data-testid={`spawn-${v.kind}`}
                onClick={() => onSpawnVehicle(v.kind)}
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-white/10 hover:border-amber-400/60 text-left transition-colors cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                  style={{ backgroundColor: v.primaryColor }}
                />
                <span className="text-[11px] font-semibold text-stone-100 truncate">
                  {v.displayName}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Runtime .GLB Model Importer (Sketchfab / Blender) */}
        <div className="p-4 rounded-xl bg-stone-950 border border-white/10 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
            {t.glbImportTitle}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-white border border-white/10 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>{t.glbDropAvatar}</span>
              <input
                type="file"
                accept=".glb,.gltf"
                disabled={busy}
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0], onLoadAvatarGlb)}
              />
            </label>

            <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-white border border-white/10 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>{t.glbDropSuv}</span>
              <input
                type="file"
                accept=".glb,.gltf"
                disabled={busy}
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0], onLoadSuvGlb)}
              />
            </label>
          </div>

          <div className="flex gap-2">
            <input
              type="url"
              value={glbUrl}
              onChange={(e) => setGlbUrl(e.target.value)}
              placeholder="https://.../model.glb"
              className="flex-1 px-3 py-1.5 rounded-lg bg-stone-900 border border-white/10 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              disabled={busy || !glbUrl.trim()}
              onClick={() => handleUrlImport('suv')}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold cursor-pointer"
            >
              SUV
            </button>
            <button
              type="button"
              disabled={busy || !glbUrl.trim()}
              onClick={() => handleUrlImport('avatar')}
              className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-white text-xs font-bold border border-white/10 cursor-pointer"
            >
              Avatar
            </button>
          </div>

          {statusMsg && (
            <div className={`text-xs ${isError ? 'text-red-400' : 'text-emerald-400'}`}>
              {statusMsg}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onResetModels();
              setStatusMsg(null);
            }}
            className="w-full py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-300 text-xs font-semibold border border-white/10 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.resetProcedural}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-bold text-sm cursor-pointer"
        >
          {t.close} [G]
        </button>
      </div>
    </div>
  );
}
