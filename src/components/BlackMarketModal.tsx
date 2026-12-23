import { Crosshair, Flame, HeartPulse, Shield, Skull, Target, X, Zap } from 'lucide-react';
import {
  CP_VAULT_HEIST,
  TERRITORIES,
  WEAPONS,
  WEAPON_ORDER,
  WeaponId,
  getRankForCred,
  getUpgradeCost,
} from '../game/actionSystems';
import { GameLanguage, HudSnapshot } from '../game/types';

interface BlackMarketModalProps {
  language: GameLanguage;
  hud: HudSnapshot;
  onBuyOrEquipWeapon: (w: WeaponId) => void;
  onUpgradeNitro: () => void;
  onUpgradeArmor: () => void;
  onBuyMedkit: () => void;
  onTravelTerritory: (id: string) => void;
  onStartHeist: () => void;
  onClose: () => void;
}

export function BlackMarketModal({
  language,
  hud,
  onBuyOrEquipWeapon,
  onUpgradeNitro,
  onUpgradeArmor,
  onBuyMedkit,
  onTravelTerritory,
  onStartHeist,
  onClose,
}: BlackMarketModalProps) {
  const rank = getRankForCred(hud.streetCred);
  const ownedSet = new Set(hud.ownedTerritoryIds);
  const isEn = language === 'en';
  const nitroCost = hud.nitroLevel < 4 ? getUpgradeCost(hud.nitroLevel) : null;
  const armorCost = hud.armorLevel < 4 ? getUpgradeCost(hud.armorLevel) : null;

  return (
    <div
      role="dialog"
      aria-label="Black Market and Syndicate Empire"
      data-testid="black-market-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/82 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-stone-900 border border-amber-500/35 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-stone-950/95 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-amber-400 tracking-wide">
              {isEn ? 'BLACK MARKET & NCR SYNDICATE' : 'ब्लैक मार्केट अर दिल्ली सिंडिकेट'}
            </h2>
            <p className="text-xs text-stone-400 mt-0.5 font-hud">
              Lv.{rank.level} {isEn ? rank.titleEn : rank.titleHi} · {hud.streetCred} CRED · {hud.ownedTerritoryIds.length}/{TERRITORIES.length} TURFS · +₹{hud.empireIncomePerCycle}/30s
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-stone-500">Cash</div>
              <div className="font-hud text-lg font-bold text-emerald-400">
                ₹{hud.money.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Black Market"
              className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* 1. Arsenal / Weapons */}
          <section>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300 mb-3">
              <Crosshair className="w-4 h-4" />
              <span>{isEn ? 'Black Market Arsenal [1–4]' : 'हथियार अड्डा [1–4]'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {WEAPON_ORDER.map((wId) => {
                const w = WEAPONS[wId];
                const unlocked = hud.unlockedWeapons.includes(wId);
                const equipped = hud.activeWeapon === wId;
                return (
                  <button
                    key={wId}
                    type="button"
                    onClick={() => onBuyOrEquipWeapon(wId)}
                    className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      equipped
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : unlocked
                          ? 'bg-stone-950 border-white/15 hover:border-amber-400/50 text-stone-100'
                          : 'bg-stone-950/70 border-white/10 hover:border-emerald-400/50 text-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-hud text-[11px] font-bold text-amber-400">
                        [{w.slot}] {w.isMelee ? 'MELEE' : `${w.magSize} MAG`}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          equipped
                            ? 'bg-amber-400 text-stone-950'
                            : unlocked
                              ? 'bg-stone-800 text-stone-200'
                              : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {equipped ? 'EQUIPPED' : unlocked ? 'EQUIP' : `₹${w.cost.toLocaleString()}`}
                      </span>
                    </div>
                    <div className="font-semibold text-sm mt-2">{isEn ? w.nameEn : w.nameHi}</div>
                    <div className="text-[11px] text-stone-400 font-hud mt-1">
                      DMG {w.damage} · RNG {w.range}m
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Nitro, Armor & Medkit */}
          <section>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300 mb-3">
              <Zap className="w-4 h-4" />
              <span>{isEn ? 'Vehicle Tuning & Gear' : 'गाड़ी ट्यूनिंग अर आर्मर'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={nitroCost === null}
                onClick={onUpgradeNitro}
                className="flex items-center justify-between p-3.5 rounded-xl bg-stone-950 border border-sky-500/30 hover:border-sky-400 disabled:opacity-60 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Flame className="w-5 h-5 text-sky-400" />
                  <div>
                    <div className="text-sm font-semibold text-white">Nitro Boost Lv.{hud.nitroLevel}/4</div>
                    <div className="text-[11px] text-stone-400">Hold Shift while driving</div>
                  </div>
                </div>
                <span className="font-hud text-xs font-bold text-sky-300">
                  {nitroCost !== null ? `₹${nitroCost.toLocaleString()}` : 'MAX'}
                </span>
              </button>

              <button
                type="button"
                disabled={armorCost === null}
                onClick={onUpgradeArmor}
                className="flex items-center justify-between p-3.5 rounded-xl bg-stone-950 border border-emerald-500/30 hover:border-emerald-400 disabled:opacity-60 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-emerald-400" />
                  <div>
                    <div className="text-sm font-semibold text-white">Body Armor Lv.{hud.armorLevel}/4</div>
                    <div className="text-[11px] text-stone-400">Reduces gunfire damage</div>
                  </div>
                </div>
                <span className="font-hud text-xs font-bold text-emerald-300">
                  {armorCost !== null ? `₹${armorCost.toLocaleString()}` : 'MAX'}
                </span>
              </button>

              <button
                type="button"
                onClick={onBuyMedkit}
                className="flex items-center justify-between p-3.5 rounded-xl bg-stone-950 border border-rose-500/30 hover:border-rose-400 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <HeartPulse className="w-5 h-5 text-rose-400" />
                  <div>
                    <div className="text-sm font-semibold text-white">Instant Medkit</div>
                    <div className="text-[11px] text-stone-400">Restore 100% HP & stamina</div>
                  </div>
                </div>
                <span className="font-hud text-xs font-bold text-rose-300">₹250</span>
              </button>
            </div>
          </section>

          {/* 3. CP Central Bank Heist Contract */}
          <section className="p-4 rounded-xl bg-gradient-to-r from-amber-950/60 to-stone-950 border border-amber-500/45 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Skull className="w-7 h-7 text-amber-400 shrink-0" />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  {isEn ? 'HIGH-STAKES CO-OP / SOLO HEIST' : 'महा हाइस्ट कॉन्ट्रैक्ट'}
                </div>
                <div className="text-base font-bold text-white">
                  {isEn ? CP_VAULT_HEIST.nameEn : CP_VAULT_HEIST.nameHi}
                </div>
                <div className="text-xs text-stone-300">
                  Crack vault ({CP_VAULT_HEIST.crackDurationSec}s) → Escape 4-star Delhi Police to Haweli · Reward ₹{CP_VAULT_HEIST.payoutCash.toLocaleString()} + {CP_VAULT_HEIST.credReward} Cred
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onStartHeist();
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              {hud.heistPhase === 'ready' ? 'Launch Heist' : hud.heistPhase.toUpperCase()}
            </button>
          </section>

          {/* 4. Delhi NCR Territories (Empire Control) */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
                <Target className="w-4 h-4" />
                <span>{isEn ? 'Delhi NCR Turf Wars (Passive Income)' : 'दिल्ली NCR गैंग अड्डे'}</span>
              </div>
              <span className="font-hud text-xs text-emerald-400">
                {hud.ownedTerritoryIds.length}/{TERRITORIES.length} Owned
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {TERRITORIES.map((terr) => {
                const owned = ownedSet.has(terr.id);
                return (
                  <button
                    key={terr.id}
                    type="button"
                    onClick={() => {
                      onTravelTerritory(terr.id);
                      onClose();
                    }}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      owned
                        ? 'bg-emerald-950/35 border-emerald-500/40 hover:border-emerald-400'
                        : 'bg-stone-950 border-rose-500/35 hover:border-rose-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white truncate">
                        {isEn ? terr.nameEn : terr.nameHi}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          owned ? 'bg-emerald-500/25 text-emerald-300' : 'bg-rose-500/25 text-rose-300'
                        }`}
                      >
                        {owned ? 'OWNED' : `${terr.rivalCount} RIVALS`}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-400 font-hud mt-1">
                      Capture ₹{terr.captureCash} · +₹{terr.payoutPerCycle}/30s
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
