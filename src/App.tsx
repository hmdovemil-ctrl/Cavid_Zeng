import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioEngine } from './audio/audioEngine';
import { ActiveCallScreen } from './components/ActiveCallScreen';
import { AddCharacterModal } from './components/AddCharacterModal';
import { BottomNav } from './components/BottomNav';
import { CharacterScenarioManager } from './components/CharacterScenarioManager';
import { ContactsScreen } from './components/ContactsScreen';
import { DialpadScreen } from './components/DialpadScreen';
import { FavoritesScreen } from './components/FavoritesScreen';
import { IncomingCallScreen } from './components/IncomingCallScreen';
import { OutgoingCallScreen } from './components/OutgoingCallScreen';
import { PhoneLogScreen } from './components/PhoneLogScreen';
import { PinCodeModal } from './components/PinCodeModal';
import { PoliceInfoSheet } from './components/PoliceInfoSheet';
import { RingtoneModal } from './components/RingtoneModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import {
  CHARACTERS,
  CallHistorySummary,
  CallLogEntry,
  CallScreen,
  CharacterId,
  CustomCharacterRecord,
  DEFAULT_CHARACTER_ID,
  INITIAL_CALL_LOGS,
  INITIAL_CALL_SUMMARY,
  MainTab,
  OUTGOING_QUDOK_DURATION_MS,
  RingtoneId,
  ScenarioDirection,
  StoredScenario,
  applyCharacterUpdateToCallLogs,
  getCharacterById,
  mergeCharactersWithSaved,
  pickRandomScenario,
  prependCallLog,
  recordCallDurationTick,
  recordSuccessfulCall,
  resolveNextActiveCharacterId,
  shouldTriggerScheduledCall,
  storedScenariosToPlayable,
} from './engine/scenarios';
import { scenarioStore } from './storage/scenarioStore';

const INCOMING_CALL_TIMEOUT_MS = 30000;
const RINGTONE_STORAGE_KEY = 'polis_zengi_ringtone';
const CALL_SUMMARY_STORAGE_KEY = 'polis_zengi_call_summary';
const ACTIVE_CHARACTER_STORAGE_KEY = 'polis_zengi_active_character';

function loadSavedActiveCharacterId(): CharacterId {
  try {
    const saved = window.localStorage.getItem(ACTIVE_CHARACTER_STORAGE_KEY);
    if (saved && saved.trim()) {
      return saved.trim();
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_CHARACTER_ID;
}

function loadSavedRingtone(): RingtoneId {
  try {
    const saved = window.localStorage.getItem(RINGTONE_STORAGE_KEY);
    if (saved === 'system' || saved === 'classic' || saved === 'melody') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'system';
}

function loadSavedCallSummary(): CallHistorySummary {
  try {
    const raw = window.localStorage.getItem(CALL_SUMMARY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CallHistorySummary>;
      if (
        typeof parsed.totalSuccessfulCalls === 'number' &&
        Number.isFinite(parsed.totalSuccessfulCalls) &&
        parsed.totalSuccessfulCalls >= 0 &&
        typeof parsed.totalDurationSeconds === 'number' &&
        Number.isFinite(parsed.totalDurationSeconds) &&
        parsed.totalDurationSeconds >= 0
      ) {
        return {
          totalSuccessfulCalls: Math.floor(parsed.totalSuccessfulCalls),
          totalDurationSeconds: Math.floor(parsed.totalDurationSeconds),
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { ...INITIAL_CALL_SUMMARY };
}

export default function App() {
  const [screen, setScreen] = useState<CallScreen>('tabs');
  const [activeTab, setActiveTab] = useState<MainTab>('telefon');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [infoCharacterId, setInfoCharacterId] = useState<CharacterId | null>(
    null
  );
  const [pinTargetSection, setPinTargetSection] = useState<
    'ssenari' | 'ringtone' | null
  >(null);
  const [isRingtoneModalOpen, setIsRingtoneModalOpen] =
    useState<boolean>(false);
  const [isScenarioManagerOpen, setIsScenarioManagerOpen] =
    useState<boolean>(false);
  const [isAddCharacterOpen, setIsAddCharacterOpen] = useState<boolean>(false);
  const [editingCharacterId, setEditingCharacterId] =
    useState<CharacterId | null>(null);
  const [customCharacters, setCustomCharacters] = useState<
    CustomCharacterRecord[]
  >([]);
  const [storedScenarios, setStoredScenarios] = useState<StoredScenario[]>([]);
  const [callLogs, setCallLogs] = useState<CallLogEntry[]>(() => [
    ...INITIAL_CALL_LOGS,
  ]);

  const [activeCharacterId, setActiveCharacterId] = useState<CharacterId>(
    loadSavedActiveCharacterId
  );
  const [selectedIntervalSeconds, setSelectedIntervalSeconds] =
    useState<number>(10);
  const [selectedRingtone, setSelectedRingtone] =
    useState<RingtoneId>(loadSavedRingtone);
  const [customRingtoneUrl, setCustomRingtoneUrl] = useState<string | null>(
    null
  );
  const [customRingtoneName, setCustomRingtoneName] = useState<string | null>(
    null
  );
  const [isPreviewingRingtone, setIsPreviewingRingtone] =
    useState<boolean>(false);
  const [isLoopActive, setIsLoopActive] = useState<boolean>(false);

  const [isAppMuted, setIsAppMuted] = useState<boolean>(false);
  const [isCallMuted, setIsCallMuted] = useState<boolean>(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState<boolean>(true);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [callSummary, setCallSummary] = useState<CallHistorySummary>(
    loadSavedCallSummary
  );

  const lastScenarioByDirectionRef = useRef<{
    incoming: string | null;
    outgoing: string | null;
  }>({ incoming: null, outgoing: null });
  const activeCallSessionRef = useRef<number>(0);
  const screenRef = useRef<CallScreen>(screen);
  const isLoopActiveRef = useRef<boolean>(isLoopActive);
  const customRingtoneUrlRef = useRef<string | null>(customRingtoneUrl);

  const characters = useMemo(
    () => mergeCharactersWithSaved(CHARACTERS, customCharacters),
    [customCharacters]
  );

  const activeCharacter = getCharacterById(activeCharacterId, characters);
  const infoCharacter = infoCharacterId
    ? getCharacterById(infoCharacterId, characters)
    : null;
  const editingCharacter = editingCharacterId
    ? characters.find((c) => c.id === editingCharacterId) ?? null
    : null;

  useEffect(() => {
    let active = true;
    void Promise.all([
      scenarioStore.listCustomCharacters(),
      scenarioStore.listAllScenarios(),
    ]).then(([loadedChars, loadedScenarios]) => {
      if (!active) return;
      setCustomCharacters(loadedChars);
      setStoredScenarios(loadedScenarios);
      const merged = mergeCharactersWithSaved(CHARACTERS, loadedChars);
      setCallLogs((prev) => {
        let next = prev;
        for (const char of merged) {
          next = applyCharacterUpdateToCallLogs(next, char);
        }
        return next;
      });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    void audioEngine.discoverCharacterScenarios(activeCharacter, 'incoming');
    void audioEngine.discoverCharacterScenarios(activeCharacter, 'outgoing');
  }, [activeCharacter]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    isLoopActiveRef.current = isLoopActive;
  }, [isLoopActive]);

  useEffect(() => {
    customRingtoneUrlRef.current = customRingtoneUrl;
  }, [customRingtoneUrl]);

  useEffect(() => {
    return () => {
      if (customRingtoneUrlRef.current) {
        URL.revokeObjectURL(customRingtoneUrlRef.current);
      }
    };
  }, []);

  // Automatic interval loop timer (fires when on idle tabs/dialpad and loop is active)
  useEffect(() => {
    if (!shouldTriggerScheduledCall(isLoopActive, screen)) {
      return;
    }

    const timerId = window.setTimeout(() => {
      if (
        shouldTriggerScheduledCall(isLoopActiveRef.current, screenRef.current)
      ) {
        audioEngine.stopBlobPreview();
        setIsSettingsOpen(false);
        setInfoCharacterId(null);
        setPinTargetSection(null);
        setIsRingtoneModalOpen(false);
        setIsScenarioManagerOpen(false);
        setIsAddCharacterOpen(false);
        setEditingCharacterId(null);
        setIsPreviewingRingtone(false);
        setScreen('incoming');
      }
    }, selectedIntervalSeconds * 1000);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isLoopActive, screen, selectedIntervalSeconds]);

  const handleEndCall = useCallback(() => {
    activeCallSessionRef.current++;
    audioEngine.stopAll();
    setIsPreviewingRingtone(false);
    setIsCallMuted(false);
    audioEngine.setCallMuted(false);
    setElapsedSeconds(0);
    setScreen('tabs');
  }, []);

  const connectToActiveScenario = useCallback(
    (direction: ScenarioDirection) => {
      audioEngine.unlock();
      audioEngine.stopRingtone();
      audioEngine.stopDialTone();
      audioEngine.stopBlobPreview();
      setIsPreviewingRingtone(false);

      setIsCallMuted(false);
      audioEngine.setCallMuted(false);
      audioEngine.setSpeakerOn(isSpeakerOn);
      setElapsedSeconds(0);
      setCallSummary((prev) => recordSuccessfulCall(prev));
      setScreen('active');

      const sessionId = ++activeCallSessionRef.current;
      const charDef = getCharacterById(activeCharacterId, characters);

      const startScenarioFromPool = (
        scenarios: ReturnType<typeof audioEngine.getCachedScenarios>
      ) => {
        if (sessionId !== activeCallSessionRef.current) return;
        const lastId = lastScenarioByDirectionRef.current[direction];
        const scenario = pickRandomScenario(scenarios, lastId);
        lastScenarioByDirectionRef.current[direction] = scenario.id;

        void audioEngine.playScenario(scenario, () => {
          if (sessionId === activeCallSessionRef.current) {
            handleEndCall();
          }
        });
      };

      const inMemoryStored = storedScenarios.filter(
        (s) =>
          s.characterId === charDef.id &&
          s.direction === direction &&
          s.lines.length > 0
      );

      if (inMemoryStored.length > 0) {
        startScenarioFromPool(storedScenariosToPlayable(inMemoryStored));
        return;
      }

      void scenarioStore
        .listScenariosForCharacter(charDef.id, direction)
        .then((dbScenarios) => {
          if (sessionId !== activeCallSessionRef.current) return;
          const playableStored = storedScenariosToPlayable(dbScenarios);
          if (playableStored.length > 0) {
            startScenarioFromPool(playableStored);
            return;
          }
          return audioEngine
            .discoverCharacterScenarios(charDef, direction)
            .then(startScenarioFromPool);
        });
    },
    [activeCharacterId, characters, handleEndCall, isSpeakerOn, storedScenarios]
  );

  // Incoming call lifecycle: ringtone + pre-warm incoming scenarios + unanswered timeout
  useEffect(() => {
    if (screen !== 'incoming') {
      return;
    }

    const charDef = getCharacterById(activeCharacterId, characters);
    void audioEngine.discoverCharacterScenarios(charDef, 'incoming');
    audioEngine.startRingtone(selectedRingtone, customRingtoneUrl);

    const timeoutId = window.setTimeout(() => {
      audioEngine.stopRingtone();
      setCallLogs((prev) => prependCallLog(prev, charDef, 'missed'));
      setScreen('tabs');
    }, INCOMING_CALL_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeoutId);
      audioEngine.stopRingtone();
    };
  }, [
    screen,
    selectedRingtone,
    customRingtoneUrl,
    activeCharacterId,
    characters,
  ]);

  // Outgoing call lifecycle: 5 seconds of qudok ringback tone + pre-warm outgoing scenarios, then connect immediately
  useEffect(() => {
    if (screen !== 'outgoing') {
      return;
    }

    const charDef = getCharacterById(activeCharacterId, characters);
    void audioEngine.discoverCharacterScenarios(charDef, 'outgoing');
    audioEngine.startDialTone();

    const connectTimerId = window.setTimeout(() => {
      audioEngine.stopDialTone();
      connectToActiveScenario('outgoing');
    }, OUTGOING_QUDOK_DURATION_MS);

    return () => {
      window.clearTimeout(connectTimerId);
      audioEngine.stopDialTone();
    };
  }, [screen, activeCharacterId, characters, connectToActiveScenario]);

  // Persist call summary in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        CALL_SUMMARY_STORAGE_KEY,
        JSON.stringify(callSummary)
      );
    } catch {
      // Ignore storage errors
    }
  }, [callSummary]);

  // Persist active character ID in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        ACTIVE_CHARACTER_STORAGE_KEY,
        activeCharacterId
      );
    } catch {
      // Ignore storage errors
    }
  }, [activeCharacterId]);

  // Active call lifecycle: 1-second live call timer + cleanup on exit
  useEffect(() => {
    if (screen !== 'active') {
      return;
    }

    setElapsedSeconds(0);
    const intervalId = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setCallSummary((prev) => recordCallDurationTick(prev, 1));
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
      audioEngine.stopScenario();
    };
  }, [screen]);

  useEffect(() => {
    return () => {
      audioEngine.stopAll();
    };
  }, []);

  const stopRingtonePreview = useCallback(() => {
    setIsPreviewingRingtone(false);
    audioEngine.stopRingtone();
  }, []);

  const handleSelectInterval = (seconds: number) => {
    audioEngine.unlock();
    setSelectedIntervalSeconds(seconds);
  };

  const handleSelectRingtone = (ringtone: RingtoneId) => {
    audioEngine.unlock();
    setSelectedRingtone(ringtone);
    if (ringtone !== 'custom') {
      try {
        window.localStorage.setItem(RINGTONE_STORAGE_KEY, ringtone);
      } catch {
        // Ignore storage errors
      }
    }
    if (isPreviewingRingtone) {
      audioEngine.startRingtone(ringtone, customRingtoneUrl);
    }
  };

  const handleUploadCustomRingtone = (file: File) => {
    audioEngine.unlock();
    if (customRingtoneUrl) {
      URL.revokeObjectURL(customRingtoneUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setCustomRingtoneUrl(nextUrl);
    setCustomRingtoneName(file.name);
    setSelectedRingtone('custom');
    setIsPreviewingRingtone(true);
    audioEngine.startRingtone('custom', nextUrl);
  };

  const handleToggleRingtonePreview = () => {
    audioEngine.unlock();
    if (isPreviewingRingtone) {
      stopRingtonePreview();
    } else {
      setIsPreviewingRingtone(true);
      audioEngine.startRingtone(selectedRingtone, customRingtoneUrl);
    }
  };

  const handleStartOutgoingCall = (
    characterId: CharacterId,
    dialedNumber?: string
  ) => {
    audioEngine.unlock();
    stopRingtonePreview();
    setIsSettingsOpen(false);
    setInfoCharacterId(null);

    if (characterId !== activeCharacterId) {
      // Stop any active loop if switching to a different character
      setIsLoopActive(false);
      setActiveCharacterId(characterId);
    }

    const charDef = getCharacterById(characterId, characters);
    setCallLogs((prev) =>
      prependCallLog(prev, charDef, 'outgoing', dialedNumber)
    );
    setScreen('outgoing');
  };

  const handleSelectActiveCharacter = (characterId: CharacterId) => {
    if (characterId !== activeCharacterId) {
      setIsLoopActive(false);
      setActiveCharacterId(characterId);
    }
  };

  const handleSaveCharacter = async (
    record: CustomCharacterRecord,
    setAsActive: boolean
  ) => {
    await scenarioStore.saveCustomCharacter(record);
    const nextSaved = customCharacters.some((c) => c.id === record.id)
      ? customCharacters.map((c) => (c.id === record.id ? record : c))
      : [...customCharacters, record];
    const nextMerged = mergeCharactersWithSaved(CHARACTERS, nextSaved);

    setCustomCharacters(nextSaved);
    setCallLogs((prev) => applyCharacterUpdateToCallLogs(prev, record));

    const nextActiveId = resolveNextActiveCharacterId(
      activeCharacterId,
      record.id,
      setAsActive,
      nextMerged
    );
    if (nextActiveId !== activeCharacterId) {
      setIsLoopActive(false);
      setActiveCharacterId(nextActiveId);
    }

    setIsAddCharacterOpen(false);
    setEditingCharacterId(null);
  };

  const handleDeleteCustomCharacter = async (characterId: CharacterId) => {
    await scenarioStore.deleteCustomCharacter(characterId);
    setCustomCharacters((prev) => prev.filter((c) => c.id !== characterId));
    setStoredScenarios((prev) =>
      prev.filter((s) => s.characterId !== characterId)
    );
    setCallLogs((prev) =>
      prev.filter((l) => l.characterId !== characterId)
    );
    if (activeCharacterId === characterId) {
      setIsLoopActive(false);
      setActiveCharacterId(DEFAULT_CHARACTER_ID);
    }
  };

  const handleCreateScenario = async (
    characterId: CharacterId,
    direction: ScenarioDirection,
    title: string,
    files: File[]
  ) => {
    const saved = await scenarioStore.addScenarioFromFiles(
      characterId,
      direction,
      title,
      files
    );
    setStoredScenarios((prev) => [...prev, saved]);
  };

  const handleAppendClipsToScenario = async (
    scenarioId: string,
    files: File[]
  ) => {
    const updated = await scenarioStore.appendClipsToScenario(
      scenarioId,
      files
    );
    if (!updated) return;
    setStoredScenarios((prev) =>
      prev.map((s) => (s.id === scenarioId ? updated : s))
    );
  };

  const handleRemoveClipFromScenario = async (
    scenarioId: string,
    lineId: string
  ) => {
    const updated = await scenarioStore.removeClipFromScenario(
      scenarioId,
      lineId
    );
    if (!updated) return;
    setStoredScenarios((prev) =>
      prev.map((s) => (s.id === scenarioId ? updated : s))
    );
  };

  const handleDeleteScenario = async (scenarioId: string) => {
    await scenarioStore.deleteScenario(scenarioId);
    setStoredScenarios((prev) => prev.filter((s) => s.id !== scenarioId));
  };

  const handleCancelOutgoingCall = () => {
    audioEngine.stopDialTone();
    setScreen('tabs');
  };

  const handleStartLoop = () => {
    audioEngine.unlock();
    stopRingtonePreview();
    audioEngine.playUiChime();
    setIsLoopActive(true);
  };

  const handleStopLoop = () => {
    audioEngine.unlock();
    setIsLoopActive(false);
  };

  const handleTestIncomingCall = () => {
    audioEngine.unlock();
    stopRingtonePreview();
    setIsSettingsOpen(false);
    setInfoCharacterId(null);
    setScreen('incoming');
  };

  const handleToggleAppMute = () => {
    audioEngine.unlock();
    const nextMuted = !isAppMuted;
    setIsAppMuted(nextMuted);
    audioEngine.setAppMuted(nextMuted);
    if (!nextMuted && !isPreviewingRingtone) {
      audioEngine.playUiChime();
    }
  };

  const handleAnswerCall = () => {
    setCallLogs((prev) => prependCallLog(prev, activeCharacter, 'incoming'));
    connectToActiveScenario('incoming');
  };

  const handleDeclineCall = () => {
    audioEngine.stopRingtone();
    setCallLogs((prev) => prependCallLog(prev, activeCharacter, 'missed'));
    setScreen('tabs');
  };

  const handleToggleCallMute = () => {
    audioEngine.unlock();
    const nextMuted = !isCallMuted;
    setIsCallMuted(nextMuted);
    audioEngine.setCallMuted(nextMuted);
  };

  const handleToggleSpeaker = () => {
    audioEngine.unlock();
    const nextSpeaker = !isSpeakerOn;
    setIsSpeakerOn(nextSpeaker);
    audioEngine.setSpeakerOn(nextSpeaker);
  };

  if (screen === 'incoming') {
    return (
      <IncomingCallScreen
        character={activeCharacter}
        onAnswer={handleAnswerCall}
        onDecline={handleDeclineCall}
      />
    );
  }

  if (screen === 'outgoing') {
    return (
      <OutgoingCallScreen
        character={activeCharacter}
        onCancel={handleCancelOutgoingCall}
      />
    );
  }

  if (screen === 'active') {
    return (
      <ActiveCallScreen
        character={activeCharacter}
        elapsedSeconds={elapsedSeconds}
        isCallMuted={isCallMuted}
        isSpeakerOn={isSpeakerOn}
        onToggleCallMute={handleToggleCallMute}
        onToggleSpeaker={handleToggleSpeaker}
        onEndCall={handleEndCall}
      />
    );
  }

  return (
    <div className="h-dvh w-full bg-[#000000] text-white flex flex-col items-center overflow-hidden">
      <div className="w-full max-w-[480px] h-full flex flex-col bg-[#000000] sm:border-x sm:border-white/10">
        {screen === 'dialpad' ? (
          <DialpadScreen
            characters={characters}
            isLoopActive={isLoopActive}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onGoHome={() => {
              setActiveTab('telefon');
              setScreen('tabs');
            }}
            onDialCharacter={(charId, num) =>
              handleStartOutgoingCall(charId, num)
            }
            onKeyPressTone={(digit) => {
              audioEngine.unlock();
              audioEngine.playDtmf(digit);
            }}
          />
        ) : (
          <>
            {activeTab === 'telefon' && (
              <PhoneLogScreen
                logs={callLogs}
                characters={characters}
                isLoopActive={isLoopActive}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onOpenDialpad={() => setScreen('dialpad')}
                onCallCharacter={(charId, num) =>
                  handleStartOutgoingCall(charId, num)
                }
                onShowCharacterInfo={(charId) => setInfoCharacterId(charId)}
              />
            )}

            {activeTab === 'elaqeler' && (
              <ContactsScreen
                characters={characters}
                isLoopActive={isLoopActive}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onSelectCharacter={(charId) => setInfoCharacterId(charId)}
              />
            )}

            {activeTab === 'sevimliler' && (
              <FavoritesScreen
                characters={characters}
                isLoopActive={isLoopActive}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onCallCharacter={(charId, num) =>
                  handleStartOutgoingCall(charId, num)
                }
              />
            )}

            <BottomNav
              activeTab={activeTab}
              onSelectTab={(tab) => setActiveTab(tab)}
            />
          </>
        )}
      </div>

      <PoliceInfoSheet
        character={infoCharacter}
        onClose={() => setInfoCharacterId(null)}
        onCall={(char) => handleStartOutgoingCall(char.id, char.number)}
      />

      <SettingsDrawer
        isOpen={isSettingsOpen}
        storedScenarios={storedScenarios}
        selectedIntervalSeconds={selectedIntervalSeconds}
        selectedRingtone={selectedRingtone}
        customRingtoneName={customRingtoneName}
        isLoopActive={isLoopActive}
        isAppMuted={isAppMuted}
        callSummary={callSummary}
        onClose={() => {
          stopRingtonePreview();
          setIsSettingsOpen(false);
        }}
        onOpenRingtoneSettings={() => {
          stopRingtonePreview();
          setPinTargetSection('ringtone');
        }}
        onOpenSsenari={() => {
          stopRingtonePreview();
          setPinTargetSection('ssenari');
        }}
        onSelectInterval={handleSelectInterval}
        onStartLoop={handleStartLoop}
        onStopLoop={handleStopLoop}
        onTestIncomingCall={handleTestIncomingCall}
        onToggleAppMute={handleToggleAppMute}
      />

      <RingtoneModal
        isOpen={isRingtoneModalOpen}
        selectedRingtone={selectedRingtone}
        customRingtoneName={customRingtoneName}
        isPreviewingRingtone={isPreviewingRingtone}
        onClose={() => {
          stopRingtonePreview();
          setIsRingtoneModalOpen(false);
        }}
        onSelectRingtone={handleSelectRingtone}
        onUploadCustomRingtone={handleUploadCustomRingtone}
        onToggleRingtonePreview={handleToggleRingtonePreview}
      />

      <AddCharacterModal
        isOpen={isAddCharacterOpen || Boolean(editingCharacter)}
        editingCharacter={editingCharacter}
        isEditingCharacterActive={editingCharacter?.id === activeCharacterId}
        totalCharactersCount={characters.length}
        onCancel={() => {
          setIsAddCharacterOpen(false);
          setEditingCharacterId(null);
        }}
        onSave={handleSaveCharacter}
      />

      <PinCodeModal
        isOpen={pinTargetSection !== null}
        title={
          pinTargetSection === 'ringtone'
            ? 'Zəng səsini seç — PIN kod'
            : 'Ssenari — PIN kod'
        }
        onCancel={() => setPinTargetSection(null)}
        onUnlock={() => {
          const target = pinTargetSection;
          setPinTargetSection(null);
          if (target === 'ringtone') {
            setIsRingtoneModalOpen(true);
          } else if (target === 'ssenari') {
            setIsScenarioManagerOpen(true);
          }
        }}
      />

      <CharacterScenarioManager
        isOpen={isScenarioManagerOpen}
        characters={characters}
        activeCharacterId={activeCharacterId}
        scenarios={storedScenarios}
        onClose={() => setIsScenarioManagerOpen(false)}
        onOpenAddCharacter={() => {
          setEditingCharacterId(null);
          setIsAddCharacterOpen(true);
        }}
        onEditCharacter={(char) => {
          setIsAddCharacterOpen(false);
          setEditingCharacterId(char.id);
        }}
        onSelectAsActiveCharacter={handleSelectActiveCharacter}
        onDeleteCharacter={handleDeleteCustomCharacter}
        onCreateScenario={handleCreateScenario}
        onAppendClipsToScenario={handleAppendClipsToScenario}
        onRemoveClipFromScenario={handleRemoveClipFromScenario}
        onDeleteScenario={handleDeleteScenario}
      />
    </div>
  );
}
