import {
  Award,
  Bell,
  ChevronRight,
  Clock,
  FolderOpen,
  Lock,
  Phone,
  PhoneCall,
  PhoneIncoming,
  Square,
  Star,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CallHistorySummary,
  INTERVAL_OPTIONS,
  RINGTONE_OPTIONS,
  RingtoneId,
  StoredScenario,
  formatIntervalStatusText,
  formatTotalCallDuration,
  getEngagementEncouragement,
} from '../engine/scenarios';

interface SettingsDrawerProps {
  isOpen: boolean;
  storedScenarios: readonly StoredScenario[];
  selectedIntervalSeconds: number;
  selectedRingtone: RingtoneId;
  customRingtoneName: string | null;
  isLoopActive: boolean;
  isAppMuted: boolean;
  callSummary: CallHistorySummary;
  onClose: () => void;
  onOpenRingtoneSettings: () => void;
  onOpenSsenari: () => void;
  onSelectInterval: (seconds: number) => void;
  onStartLoop: () => void;
  onStopLoop: () => void;
  onTestIncomingCall: () => void;
  onToggleAppMute: () => void;
}

export function SettingsDrawer({
  isOpen,
  storedScenarios,
  selectedIntervalSeconds,
  selectedRingtone,
  customRingtoneName,
  isLoopActive,
  isAppMuted,
  callSummary,
  onClose,
  onOpenRingtoneSettings,
  onOpenSsenari,
  onSelectInterval,
  onStartLoop,
  onStopLoop,
  onTestIncomingCall,
  onToggleAppMute,
}: SettingsDrawerProps) {
  if (!isOpen) return null;

  const activeRingtoneLabel =
    selectedRingtone === 'custom' && customRingtoneName
      ? customRingtoneName
      : RINGTONE_OPTIONS.find((r) => r.id === selectedRingtone)?.label ??
        'Telefon';

  return (
    <div
      data-testid="settings-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-start"
    >
      <div className="w-full max-w-[420px] h-full bg-[#121316] text-white border-r border-white/10 flex flex-col overflow-y-auto safe-area-screen">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <h2
            id="settings-title"
            className="font-display font-bold text-[24px] text-white"
          >
            Ayarlar
          </h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleAppMute}
              aria-label={isAppMuted ? 'Səsi aç' : 'Səsi bağla'}
              aria-pressed={isAppMuted}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                isAppMuted
                  ? 'bg-[#2a2c31] text-[#9aa0a6]'
                  : 'bg-[#38b85b]/20 text-[#38b85b]'
              }`}
            >
              {isAppMuted ? (
                <VolumeX className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Volume2 className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Ayarları bağla"
              className="w-11 h-11 rounded-full bg-[#222428] hover:bg-[#2d3036] text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Call History Summary Section */}
        <section
          data-testid="call-history-summary"
          aria-labelledby="call-summary-title"
          className="py-4 border-b border-white/10 flex flex-col gap-3"
        >
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-[#fbbc04]" aria-hidden="true" />
            <h3
              id="call-summary-title"
              className="font-display font-bold text-[17px] text-white"
            >
              Zəng tarixçəsi xülasəsi
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[#1e2024] border border-white/5 px-3.5 py-3 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#9aa0a6]">
                <PhoneCall className="w-3.5 h-3.5 text-[#38b85b]" aria-hidden="true" />
                <span>Uğurlu zənglər</span>
              </div>
              <div
                data-testid="summary-successful-calls"
                className="font-display font-bold text-[22px] leading-tight text-white tabular-nums"
              >
                {callSummary.totalSuccessfulCalls}
              </div>
            </div>

            <div className="rounded-2xl bg-[#1e2024] border border-white/5 px-3.5 py-3 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#9aa0a6]">
                <Clock className="w-3.5 h-3.5 text-[#60a5fa]" aria-hidden="true" />
                <span>Ümumi müddət</span>
              </div>
              <div
                data-testid="summary-total-duration"
                className="font-display font-bold text-[20px] leading-tight text-white tabular-nums truncate"
              >
                {formatTotalCallDuration(callSummary.totalDurationSeconds)}
              </div>
            </div>
          </div>

          <p
            data-testid="summary-encouragement"
            className="text-[13px] font-semibold text-[#a7f3d0] bg-[#0e2e19]/80 border border-[#38b85b]/25 rounded-xl px-3 py-2 leading-snug"
          >
            {getEngagementEncouragement(callSummary.totalSuccessfulCalls)}
          </p>
        </section>

        {/* PIN-Protected Ringtone Selector Entry */}
        <section className="py-4 border-b border-white/10">
          <button
            type="button"
            onClick={onOpenRingtoneSettings}
            data-testid="settings-ringtone-button"
            className="w-full rounded-2xl bg-[#1e2024] hover:bg-[#26292f] border border-white/10 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#38b85b]/15 text-[#38b85b] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-[16px] text-white">
                  Zəng səsini seç
                </div>
                <div
                  data-testid="settings-ringtone-subtitle"
                  className="text-[12.5px] text-[#9aa0a6] mt-0.5 truncate"
                >
                  Aktiv səs: {activeRingtoneLabel}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[#9aa0a6] shrink-0">
              <Lock className="w-4 h-4 text-[#38b85b]" aria-hidden="true" />
              <ChevronRight className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
          </button>
        </section>

        {/* Call Loop Interval Section */}
        <section className="py-5 border-b border-white/10 flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <Timer className="w-5 h-5 text-[#38b85b]" aria-hidden="true" />
            <h3 className="font-display font-bold text-[17px] text-white">
              Avtomatik zəng intervalı
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {INTERVAL_OPTIONS.map((option) => {
              const isSelected = selectedIntervalSeconds === option.seconds;
              return (
                <button
                  key={option.seconds}
                  type="button"
                  onClick={() => onSelectInterval(option.seconds)}
                  aria-pressed={isSelected}
                  className={`h-13 rounded-2xl px-4 flex items-center justify-center gap-2 text-[16px] font-bold whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-[#38b85b] text-[#051b0b]'
                      : 'bg-[#1e2024] text-white hover:bg-[#272a2f]'
                  }`}
                >
                  {isSelected ? (
                    <Star className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock className="w-4 h-4 text-[#9aa0a6] shrink-0" aria-hidden="true" />
                  )}
                  <span>{option.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Loop Start / Stop & Quick Incoming Test */}
        <section className="py-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={onStartLoop}
            className="w-full h-14 rounded-full bg-[#38b85b] hover:bg-[#31a751] text-[#051b0b] flex items-center justify-center gap-2.5 font-display font-bold text-[18px] transition-transform active:scale-[0.98]"
          >
            <Phone className="w-5 h-5 stroke-[2.4]" aria-hidden="true" />
            <span>Başlat</span>
          </button>

          {isLoopActive && (
            <div
              data-testid="active-loop-banner"
              role="status"
              aria-live="polite"
              className="rounded-2xl bg-[#0e2e19] border border-[#38b85b]/35 p-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full bg-[#38b85b] shrink-0"
                />
                <span className="text-[13.5px] font-semibold leading-snug text-[#d1fae5]">
                  {formatIntervalStatusText(selectedIntervalSeconds)}
                </span>
              </div>

              <button
                type="button"
                onClick={onStopLoop}
                className="h-10 px-4 rounded-full bg-[#d93025] hover:bg-[#c5221f] text-white flex items-center gap-1.5 text-[13.5px] font-bold whitespace-nowrap shrink-0"
              >
                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                <span>Dayandır</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onTestIncomingCall}
            data-testid="test-incoming-button"
            className="w-full h-12 rounded-full bg-[#1e2024] hover:bg-[#272a2f] border border-white/10 text-white flex items-center justify-center gap-2 text-[15px] font-semibold transition-colors"
          >
            <PhoneIncoming className="w-4 h-4 text-[#38b85b]" aria-hidden="true" />
            <span>Gələn zəngi yoxla</span>
          </button>
        </section>

        {/* Protected Ssenari Section at the very bottom of Ayarlar */}
        <section
          data-testid="settings-ssenari-section"
          className="pt-4 pb-2 border-t border-white/10"
        >
          <button
            type="button"
            onClick={onOpenSsenari}
            data-testid="settings-ssenari-button"
            className="w-full rounded-2xl bg-[#1e2024] hover:bg-[#26292f] border border-white/10 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#38b85b]/15 text-[#38b85b] flex items-center justify-center shrink-0">
                <FolderOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-[16px] text-white">
                  Ssenari
                </div>
                <div className="text-[12.5px] text-[#9aa0a6] mt-0.5 truncate">
                  {storedScenarios.length > 0
                    ? `${storedScenarios.length} yadda saxlanmış ssenari`
                    : 'Personajlar və zəng audio ssenariləri'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[#9aa0a6] shrink-0">
              <Lock className="w-4 h-4 text-[#38b85b]" aria-hidden="true" />
              <ChevronRight className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
          </button>
        </section>
      </div>

      {/* Tap backdrop to close */}
      <button
        type="button"
        aria-label="Menyunu bağla"
        onClick={onClose}
        className="flex-1 h-full cursor-default"
      />
    </div>
  );
}
