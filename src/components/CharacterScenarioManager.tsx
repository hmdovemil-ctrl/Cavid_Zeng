import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  FolderOpen,
  Music,
  Pencil,
  PhoneIncoming,
  PhoneOutgoing,
  Play,
  Plus,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import {
  CharacterDefinition,
  CharacterId,
  ScenarioDirection,
  StoredScenario,
  sortAudioFilesNaturally,
} from '../engine/scenarios';
import { PoliceAvatar } from './PoliceAvatar';

interface CharacterScenarioManagerProps {
  isOpen: boolean;
  characters: readonly CharacterDefinition[];
  activeCharacterId: CharacterId;
  scenarios: readonly StoredScenario[];
  onClose: () => void;
  onOpenAddCharacter: () => void;
  onEditCharacter: (character: CharacterDefinition) => void;
  onSelectAsActiveCharacter: (characterId: CharacterId) => void;
  onDeleteCharacter: (characterId: CharacterId) => Promise<void>;
  onCreateScenario: (
    characterId: CharacterId,
    direction: ScenarioDirection,
    title: string,
    files: File[]
  ) => Promise<void>;
  onAppendClipsToScenario: (scenarioId: string, files: File[]) => Promise<void>;
  onRemoveClipFromScenario: (
    scenarioId: string,
    lineId: string
  ) => Promise<void>;
  onDeleteScenario: (scenarioId: string) => Promise<void>;
}

export function CharacterScenarioManager({
  isOpen,
  characters,
  activeCharacterId,
  scenarios,
  onClose,
  onOpenAddCharacter,
  onEditCharacter,
  onSelectAsActiveCharacter,
  onDeleteCharacter,
  onCreateScenario,
  onAppendClipsToScenario,
  onRemoveClipFromScenario,
  onDeleteScenario,
}: CharacterScenarioManagerProps) {
  const newScenarioFilesRef = useRef<HTMLInputElement | null>(null);

  const [selectedCharacterId, setSelectedCharacterId] =
    useState<CharacterId | null>(null);
  const [activeFolder, setActiveFolder] =
    useState<ScenarioDirection>('incoming');
  const [playingLineId, setPlayingLineId] = useState<string | null>(null);

  // New scenario creation form state
  const [isCreatingScenario, setIsCreatingScenario] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [formError, setFormError] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      audioEngine.stopBlobPreview();
      setPlayingLineId(null);
      setSelectedCharacterId(null);
      setIsCreatingScenario(false);
      setNewTitle('');
      setQueuedFiles([]);
      setFormError('');
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      audioEngine.stopBlobPreview();
    };
  }, []);

  if (!isOpen) return null;

  const selectedCharacter = selectedCharacterId
    ? characters.find((c) => c.id === selectedCharacterId) ?? null
    : null;

  const handleCloseAll = () => {
    audioEngine.stopBlobPreview();
    setPlayingLineId(null);
    onClose();
  };

  const handleBackToCharacterList = () => {
    audioEngine.stopBlobPreview();
    setPlayingLineId(null);
    setIsCreatingScenario(false);
    setNewTitle('');
    setQueuedFiles([]);
    setFormError('');
    setSelectedCharacterId(null);
  };

  const handleToggleLinePreview = (lineId: string, blob: Blob) => {
    if (playingLineId === lineId) {
      audioEngine.stopBlobPreview();
      setPlayingLineId(null);
      return;
    }
    setPlayingLineId(lineId);
    audioEngine.previewBlob(blob, () => {
      setPlayingLineId((current) => (current === lineId ? null : current));
    });
  };

  const handlePickNewScenarioFiles = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const picked = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (picked.length === 0) return;

    setFormError('');
    setQueuedFiles((prev) => sortAudioFilesNaturally([...prev, ...picked]));
  };

  const handleSaveNewScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCharacter) return;

    const cleanTitle = newTitle.trim();
    if (!cleanTitle) {
      setFormError('Ssenari adını daxil edin.');
      return;
    }
    if (queuedFiles.length === 0) {
      setFormError('Ən azı 1 audio fayl seçin.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      await onCreateScenario(
        selectedCharacter.id,
        activeFolder,
        cleanTitle,
        queuedFiles
      );
      setIsCreatingScenario(false);
      setNewTitle('');
      setQueuedFiles([]);
    } catch {
      setFormError('Ssenari yadda saxlanarkən xəta baş verdi.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAppendFilesForScenario = async (
    scenarioId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const picked = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (picked.length === 0) return;
    await onAppendClipsToScenario(scenarioId, picked);
  };

  // STEP 1: Character List View
  if (!selectedCharacter) {
    return (
      <div
        data-testid="character-list-view"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ssenari-characters-title"
        className="fixed inset-0 z-[65] bg-black/85 backdrop-blur-sm flex justify-start"
      >
        <div className="w-full max-w-[440px] h-full bg-[#121316] text-white border-r border-white/10 flex flex-col safe-area-screen overflow-hidden">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={handleCloseAll}
                aria-label="Ayarlara qayıt"
                data-testid="ssenari-back-to-settings"
                className="w-10 h-10 -ml-1 rounded-full bg-[#222428] hover:bg-[#2d3036] text-white flex items-center justify-center shrink-0"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <div>
                <h2
                  id="ssenari-characters-title"
                  className="font-display font-bold text-[20px] text-white"
                >
                  Ssenari
                </h2>
                <p className="text-[12px] text-[#9aa0a6]">
                  Personaj seçin
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenAddCharacter}
              data-testid="add-character-button"
              className="h-9 px-3 rounded-full bg-[#26282c] hover:bg-[#303338] text-[#38b85b] flex items-center gap-1.5 text-[12.5px] font-bold whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
              <span>Yeni personaj</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto pt-4 pb-6 flex flex-col gap-2.5">
            {characters.map((char) => {
              const inCount = scenarios.filter(
                (s) => s.characterId === char.id && s.direction === 'incoming'
              ).length;
              const outCount = scenarios.filter(
                (s) => s.characterId === char.id && s.direction === 'outgoing'
              ).length;
              const isActive = char.id === activeCharacterId;

              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => {
                    setSelectedCharacterId(char.id);
                    setActiveFolder('incoming');
                  }}
                  data-testid={`ssenari-character-${char.id}`}
                  className="w-full rounded-2xl bg-[#1e2024] hover:bg-[#26292f] border border-white/10 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <PoliceAvatar
                      variant="list"
                      sizeClass="w-12 h-12"
                      avatarUrl={char.avatarUrl}
                      alt={char.name}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-[16px] text-white truncate">
                          {char.name}
                        </span>
                        <span className="text-[13px] text-[#9aa0a6] shrink-0">
                          {char.number}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#38b85b]/20 text-[#38b85b] shrink-0">
                            Aktiv
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] text-[#9aa0a6] mt-0.5">
                        Gələn Zənglər: {inCount} • Gedən Zənglər: {outCount}
                      </div>
                    </div>
                  </div>

                  <ChevronRight className="w-5 h-5 text-[#9aa0a6] shrink-0" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: Character Folders View ("Gələn Zənglər" & "Gedən Zənglər")
  const folderScenarios = scenarios.filter(
    (s) => s.characterId === selectedCharacter.id && s.direction === activeFolder
  );
  const isActiveChar = selectedCharacter.id === activeCharacterId;

  return (
    <div
      data-testid="character-scenario-manager"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scenario-manager-title"
      className="fixed inset-0 z-[65] bg-black/85 backdrop-blur-sm flex justify-start"
    >
      <div className="w-full max-w-[440px] h-full bg-[#121316] text-white border-r border-white/10 flex flex-col safe-area-screen overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleBackToCharacterList}
              aria-label="Personajlara qayıt"
              data-testid="scenario-manager-back"
              className="w-10 h-10 -ml-1 rounded-full bg-[#222428] hover:bg-[#2d3036] text-white flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onEditCharacter(selectedCharacter)}
              aria-label={`${selectedCharacter.name} məlumatlarını redaktə et`}
              data-testid="character-header-edit-button"
              className="flex items-center gap-2.5 min-w-0 text-left rounded-2xl py-1 pr-2 hover:bg-white/5 transition-colors group"
            >
              <div className="relative shrink-0">
                <PoliceAvatar
                  variant="list"
                  sizeClass="w-10 h-10"
                  avatarUrl={selectedCharacter.avatarUrl}
                  alt={selectedCharacter.name}
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#38b85b] text-[#051b0b] flex items-center justify-center border border-[#121316]">
                  <Pencil className="w-2.5 h-2.5 stroke-[2.6]" aria-hidden="true" />
                </span>
              </div>

              <div className="min-w-0">
                <h2
                  id="scenario-manager-title"
                  className="font-display font-bold text-[18px] text-white truncate group-hover:text-[#38b85b] transition-colors"
                >
                  {selectedCharacter.name}
                </h2>
                <p className="text-[12px] text-[#9aa0a6]">
                  Nömrə: {selectedCharacter.number}
                </p>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectAsActiveCharacter(selectedCharacter.id)}
              data-testid="select-active-character-button"
              className={`h-9 px-3 rounded-full text-[12px] font-bold flex items-center gap-1.5 transition-colors ${
                isActiveChar
                  ? 'bg-[#38b85b]/20 text-[#38b85b] border border-[#38b85b]/35'
                  : 'bg-[#222428] hover:bg-[#2d3036] text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isActiveChar ? 'Aktiv' : 'Seç'}</span>
            </button>

            {!selectedCharacter.isBuiltIn && (
              <button
                type="button"
                onClick={async () => {
                  audioEngine.stopBlobPreview();
                  await onDeleteCharacter(selectedCharacter.id);
                  setSelectedCharacterId(null);
                }}
                aria-label={`${selectedCharacter.name} personajını sil`}
                data-testid="delete-character-button"
                className="w-9 h-9 rounded-full bg-[#2a1c1c] hover:bg-[#3d2323] text-[#f87171] flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Two Folder Tabs: "Gələn Zənglər" & "Gedən Zənglər" */}
        <div className="py-3.5 shrink-0">
          <div
            role="tablist"
            aria-label="Ssenari qovluqları"
            className="grid grid-cols-2 gap-1.5 bg-[#1c1e22] rounded-2xl p-1 border border-white/5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeFolder === 'incoming'}
              data-testid="folder-tab-in"
              onClick={() => {
                audioEngine.stopBlobPreview();
                setPlayingLineId(null);
                setIsCreatingScenario(false);
                setFormError('');
                setActiveFolder('incoming');
              }}
              className={`h-11 rounded-xl px-2 flex items-center justify-center gap-1.5 text-[13px] font-bold whitespace-nowrap transition-colors ${
                activeFolder === 'incoming'
                  ? 'bg-[#38b85b] text-[#051b0b]'
                  : 'text-[#c4c7cc] hover:text-white'
              }`}
            >
              <PhoneIncoming className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Gələn Zənglər</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeFolder === 'outgoing'}
              data-testid="folder-tab-out"
              onClick={() => {
                audioEngine.stopBlobPreview();
                setPlayingLineId(null);
                setIsCreatingScenario(false);
                setFormError('');
                setActiveFolder('outgoing');
              }}
              className={`h-11 rounded-xl px-2 flex items-center justify-center gap-1.5 text-[13px] font-bold whitespace-nowrap transition-colors ${
                activeFolder === 'outgoing'
                  ? 'bg-[#38b85b] text-[#051b0b]'
                  : 'text-[#c4c7cc] hover:text-white'
              }`}
            >
              <PhoneOutgoing className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Gedən Zənglər</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content: New Scenario Form or Scenarios List */}
        <div className="flex-1 overflow-y-auto pb-6 flex flex-col gap-3 min-h-0">
          {isCreatingScenario ? (
            <form
              onSubmit={handleSaveNewScenario}
              data-testid="new-scenario-form"
              className="rounded-2xl bg-[#1a1c20] border border-[#38b85b]/35 p-4 flex flex-col gap-3.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-[16px] text-white">
                  Yeni ssenari —{' '}
                  {activeFolder === 'incoming'
                    ? 'Gələn Zənglər'
                    : 'Gedən Zənglər'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingScenario(false);
                    setNewTitle('');
                    setQueuedFiles([]);
                    setFormError('');
                  }}
                  aria-label="Formanı bağla"
                  className="w-8 h-8 rounded-full bg-[#25282e] text-[#c4c7cc] flex items-center justify-center"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="scenario-title-input"
                  className="text-[13px] font-semibold text-[#c4c7cc]"
                >
                  Ssenari adı
                </label>
                <input
                  id="scenario-title-input"
                  type="text"
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    setFormError('');
                  }}
                  placeholder="Məs: Maşın təqibi"
                  data-testid="scenario-title-input"
                  className="h-12 rounded-2xl bg-[#121316] border border-white/10 px-4 text-[15px] text-white placeholder:text-[#6b7280] focus:outline-none focus:border-[#38b85b]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-semibold text-[#c4c7cc]">
                  Audio fayllar
                </span>

                <button
                  type="button"
                  onClick={() => newScenarioFilesRef.current?.click()}
                  data-testid="pick-audio-files-button"
                  className="h-12 rounded-2xl bg-[#121316] hover:bg-[#22252b] border border-dashed border-white/25 px-4 flex items-center justify-center gap-2 text-[14px] font-semibold text-[#38b85b] transition-colors"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Audio faylları seç (çoxlu seçim)</span>
                </button>

                <input
                  ref={newScenarioFilesRef}
                  type="file"
                  accept="audio/*"
                  multiple
                  onChange={handlePickNewScenarioFiles}
                  data-testid="scenario-file-input"
                  className="sr-only"
                />

                {queuedFiles.length > 0 && (
                  <ul className="flex flex-col gap-1.5 mt-1">
                    {queuedFiles.map((file, i) => (
                      <li
                        key={`${file.name}-${i}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#121316] px-3 py-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-white/10 text-[11px] font-bold text-white flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span className="text-[13px] text-white/90 truncate">
                            {file.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setQueuedFiles((prev) =>
                              prev.filter((_, idx) => idx !== i)
                            )
                          }
                          aria-label={`${file.name} çıxar`}
                          className="w-7 h-7 rounded-full hover:bg-white/10 text-[#9aa0a6] flex items-center justify-center shrink-0"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {formError && (
                <p
                  role="alert"
                  data-testid="scenario-form-error"
                  className="text-[13px] font-semibold text-[#f87171]"
                >
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingScenario(false);
                    setNewTitle('');
                    setQueuedFiles([]);
                    setFormError('');
                  }}
                  className="h-11 rounded-full bg-[#25282e] hover:bg-[#2f333a] text-white font-semibold text-[14px]"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  data-testid="save-scenario-button"
                  className="h-11 rounded-full bg-[#38b85b] hover:bg-[#31a751] disabled:opacity-60 text-[#051b0b] font-display font-bold text-[15px]"
                >
                  {isSaving ? 'Saxlanır...' : 'Yadda saxla'}
                </button>
              </div>
            </form>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingScenario(true);
                  setNewTitle('');
                  setQueuedFiles([]);
                  setFormError('');
                }}
                data-testid="add-scenario-button"
                className="w-full h-13 rounded-full bg-[#38b85b] hover:bg-[#31a751] active:scale-[0.98] text-[#051b0b] flex items-center justify-center gap-2 font-display font-bold text-[16px] transition-transform shrink-0"
              >
                <Plus className="w-5 h-5 stroke-[2.6]" aria-hidden="true" />
                <span>Yeni ssenari əlavə et</span>
              </button>

              {folderScenarios.length === 0 ? (
                <div
                  data-testid="empty-folder-state"
                  className="rounded-2xl bg-[#1a1c20] border border-white/8 p-6 text-center flex flex-col items-center gap-2.5 mt-1"
                >
                  <div className="w-12 h-12 rounded-full bg-[#24272d] text-[#9aa0a6] flex items-center justify-center">
                    <FolderOpen className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="font-display font-semibold text-[15px] text-white">
                    Bu qovluqda hələ ssenari yoxdur
                  </div>
                  <p className="text-[13px] text-[#8e9196] leading-relaxed max-w-[280px]">
                    &ldquo;Yeni ssenari əlavə et&rdquo; düyməsi ilə ssenari adı
                    yazıb istədiyiniz sayda audio klip əlavə edə bilərsiniz.
                  </p>
                </div>
              ) : (
                folderScenarios.map((scenario) => (
                  <div
                    key={scenario.id}
                    data-testid={`stored-scenario-card-${scenario.id}`}
                    className="rounded-2xl bg-[#1a1c20] border border-white/10 p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#38b85b]/15 text-[#38b85b] flex items-center justify-center shrink-0">
                          <Music className="w-4.5 h-4.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[15px] text-white truncate">
                            {scenario.title}
                          </div>
                          <div className="text-[12px] text-[#9aa0a6]">
                            {scenario.lines.length} audio klip • 5 san fasilə
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <label
                          htmlFor={`append-clips-input-${scenario.id}`}
                          aria-label={`${scenario.title} ssenarisinə klip əlavə et`}
                          data-testid={`append-clips-${scenario.id}`}
                          className="h-8 px-2.5 rounded-full bg-[#25282e] hover:bg-[#31353d] text-[#38b85b] flex items-center gap-1 text-[12px] font-bold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Klip</span>
                        </label>
                        <input
                          id={`append-clips-input-${scenario.id}`}
                          type="file"
                          accept="audio/*"
                          multiple
                          onChange={(e) =>
                            handleAppendFilesForScenario(scenario.id, e)
                          }
                          data-testid={`append-clips-input-${scenario.id}`}
                          className="sr-only"
                        />

                        <button
                          type="button"
                          onClick={async () => {
                            audioEngine.stopBlobPreview();
                            setPlayingLineId(null);
                            await onDeleteScenario(scenario.id);
                          }}
                          aria-label={`${scenario.title} sil`}
                          data-testid={`delete-scenario-${scenario.id}`}
                          className="w-8 h-8 rounded-full bg-[#2a1c1c] hover:bg-[#3d2323] text-[#f87171] flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Clips List with Play & Remove Controls */}
                    {scenario.lines.length > 0 && (
                      <ul className="flex flex-col gap-1.5 border-t border-white/8 pt-2.5">
                        {scenario.lines.map((line, lineIdx) => {
                          const isPlaying = playingLineId === line.id;
                          return (
                            <li
                              key={line.id}
                              className="flex items-center justify-between gap-2 rounded-xl bg-[#121316] px-3 py-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-5 h-5 rounded-full bg-white/8 text-[11px] font-bold text-[#c4c7cc] flex items-center justify-center shrink-0">
                                  {lineIdx + 1}
                                </span>
                                <span className="text-[13px] text-white/90 truncate">
                                  {line.name}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleLinePreview(line.id, line.blob)
                                  }
                                  aria-label={
                                    isPlaying
                                      ? `${line.name} dayandır`
                                      : `${line.name} dinlə`
                                  }
                                  data-testid={`preview-line-${line.id}`}
                                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                                    isPlaying
                                      ? 'bg-[#d93025] text-white'
                                      : 'bg-[#25282e] hover:bg-[#31353d] text-[#38b85b]'
                                  }`}
                                >
                                  {isPlaying ? (
                                    <Square
                                      className="w-3.5 h-3.5 fill-current"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Play
                                      className="w-3.5 h-3.5 fill-current ml-0.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (playingLineId === line.id) {
                                      audioEngine.stopBlobPreview();
                                      setPlayingLineId(null);
                                    }
                                    await onRemoveClipFromScenario(
                                      scenario.id,
                                      line.id
                                    );
                                  }}
                                  aria-label={`${line.name} klipini sil`}
                                  data-testid={`remove-clip-${line.id}`}
                                  className="w-8 h-8 rounded-full bg-[#231919] hover:bg-[#362020] text-[#f87171] flex items-center justify-center"
                                >
                                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
