import extraCharacterList from '../characters.json';

export type CharacterId = string;

export type MainTab = 'telefon' | 'elaqeler' | 'sevimliler';

export type CallScreen = 'tabs' | 'dialpad' | 'incoming' | 'outgoing' | 'active';

export type RingtoneId = 'system' | 'classic' | 'melody' | 'custom';

export interface RingtoneOption {
  id: Exclude<RingtoneId, 'custom'>;
  label: string;
}

export const RINGTONE_OPTIONS: readonly RingtoneOption[] = [
  { id: 'system', label: 'Telefon' },
  { id: 'classic', label: 'Klassik' },
  { id: 'melody', label: 'Melodiya' },
] as const;

export const OUTGOING_QUDOK_DURATION_MS = 5000;

export interface IntervalOption {
  seconds: number;
  shortLabel: string;
}

export const INTERVAL_OPTIONS: readonly IntervalOption[] = [
  { seconds: 5, shortLabel: '5 san' },
  { seconds: 10, shortLabel: '10 san' },
  { seconds: 30, shortLabel: '30 san' },
  { seconds: 60, shortLabel: '1 dəq' },
] as const;

export type ScenarioDirection = 'incoming' | 'outgoing';

export const DEFAULT_PAUSE_BETWEEN_LINES_MS = 5000;
export const ADMIN_PIN = '3645195';

export interface Scenario {
  id: string;
  characterId: CharacterId;
  direction: ScenarioDirection;
  lines: readonly string[];
  lineBlobs?: readonly (Blob | undefined)[];
  pauseBetweenLinesMs: number;
}

export const POLICE_AVATAR_URL = '/assets/aistudio/police_eaef908f.jpg';

export function buildScenarioLineUrl(
  audioBasePath: string,
  direction: ScenarioDirection,
  groupNumber: number,
  lineNumber: number
): string {
  const cleanBase = audioBasePath.replace(/\/+$/, '');
  const prefix = direction === 'incoming' ? 'in' : 'out';
  return `${cleanBase}/${prefix}-${groupNumber}_${lineNumber}.mp3`;
}

function createScenarioSet(
  characterId: CharacterId,
  audioBasePath: string,
  direction: ScenarioDirection,
  groupNumbers: readonly number[],
  lineCount = 5
): readonly Scenario[] {
  const prefix = direction === 'incoming' ? 'in' : 'out';
  return groupNumbers.map((groupNum) => ({
    id: `${characterId}_${prefix}-${groupNum}`,
    characterId,
    direction,
    lines: Array.from({ length: lineCount }, (_, idx) =>
      buildScenarioLineUrl(audioBasePath, direction, groupNum, idx + 1)
    ),
    pauseBetweenLinesMs: DEFAULT_PAUSE_BETWEEN_LINES_MS,
  }));
}

export const POLICE_INCOMING_SCENARIOS: readonly Scenario[] = createScenarioSet(
  'police',
  '/audio/police',
  'incoming',
  [1, 2, 3],
  5
);

export const POLICE_OUTGOING_SCENARIOS: readonly Scenario[] = createScenarioSet(
  'police',
  '/audio/police',
  'outgoing',
  [1, 2, 3],
  5
);

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  number: string;
  avatarUrl: string;
  audioBasePath: string;
  isFavorite: boolean;
  isBuiltIn?: boolean;
  incomingScenarios: readonly Scenario[];
  outgoingScenarios: readonly Scenario[];
}

export interface CustomCharacterRecord {
  id: CharacterId;
  name: string;
  number: string;
  avatarUrl: string;
  createdAt: number;
}

export interface StoredScenarioLine {
  id: string;
  name: string;
  mimeType: string;
  blob: Blob;
  sortOrder: number;
}

export interface StoredScenario {
  id: string;
  characterId: CharacterId;
  direction: ScenarioDirection;
  title: string;
  createdAt: number;
  lines: StoredScenarioLine[];
}

interface ExtraCharacterEntry {
  id: string;
  name: string;
  number: string;
  icon?: string;
  image?: string;
}

function iconToAvatarUrl(icon: string | undefined): string {
  const svgs: Record<string, string> = {
    medical:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#0f172a"/><circle cx="60" cy="60" r="46" fill="#0284c7"/><rect x="51" y="32" width="18" height="56" rx="5" fill="#ffffff"/><rect x="32" y="51" width="56" height="18" rx="5" fill="#ffffff"/></svg>',
    fire:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#7f1d1d"/><circle cx="60" cy="60" r="46" fill="#dc2626"/><path d="M62 24c8 14 22 22 22 40a24 24 0 1 1-48 0c0-10 5-18 11-24 1 7 5 11 10 11-2-10 1-20 5-27z" fill="#fde047"/></svg>',
    santa:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#14532d"/><circle cx="60" cy="68" r="30" fill="#fed7aa"/><path d="M28 54c4-22 20-34 32-34s28 12 32 34z" fill="#dc2626"/><rect x="24" y="48" width="72" height="12" rx="6" fill="#ffffff"/><circle cx="60" cy="20" r="8" fill="#ffffff"/><path d="M34 72c6 18 16 26 26 26s20-8 26-26z" fill="#ffffff"/></svg>',
  };
  if (icon === 'police') return POLICE_AVATAR_URL;
  const svg = icon ? svgs[icon] : undefined;
  return svg ? `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` : '';
}

const EXTRA_CHARACTERS: readonly CharacterDefinition[] = (
  extraCharacterList as ExtraCharacterEntry[]
).map((entry) => ({
  id: entry.id,
  name: entry.name,
  number: entry.number,
  avatarUrl: entry.image ? entry.image : iconToAvatarUrl(entry.icon),
  audioBasePath: `/audio/${entry.id}`,
  isFavorite: true,
  isBuiltIn: true,
  incomingScenarios: createScenarioSet(entry.id, `/audio/${entry.id}`, 'incoming', [1, 2, 3], 5),
  outgoingScenarios: createScenarioSet(entry.id, `/audio/${entry.id}`, 'outgoing', [1, 2, 3], 5),
}));

/**
 * Central single source of truth for built-in user-defined characters.
 */
export const CHARACTERS: readonly CharacterDefinition[] = [
  {
    id: 'police',
    name: 'Polis',
    number: '102',
    avatarUrl: POLICE_AVATAR_URL,
    audioBasePath: '/audio/police',
    isFavorite: true,
    isBuiltIn: true,
    incomingScenarios: POLICE_INCOMING_SCENARIOS,
    outgoingScenarios: POLICE_OUTGOING_SCENARIOS,
  },
  ...EXTRA_CHARACTERS,
] as const;

export const DEFAULT_CHARACTER_ID: CharacterId = CHARACTERS[0].id;

export function getCharacterById(
  id: CharacterId,
  characters: readonly CharacterDefinition[] = CHARACTERS
): CharacterDefinition {
  return characters.find((c) => c.id === id) ?? characters[0] ?? CHARACTERS[0];
}

export function createCharacterDefinition(
  record: CustomCharacterRecord
): CharacterDefinition {
  return {
    id: record.id,
    name: record.name.trim(),
    number: record.number.trim(),
    avatarUrl: record.avatarUrl,
    audioBasePath: `/audio/${record.id}`,
    isFavorite: true,
    isBuiltIn: false,
    incomingScenarios: createScenarioSet(
      record.id,
      `/audio/${record.id}`,
      'incoming',
      [1],
      5
    ),
    outgoingScenarios: createScenarioSet(
      record.id,
      `/audio/${record.id}`,
      'outgoing',
      [1],
      5
    ),
  };
}

export interface PresetAvatarOption {
  id: string;
  label: string;
  avatarUrl: string;
}

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PRESET_AVATARS: readonly PresetAvatarOption[] = [
  {
    id: 'initials',
    label: 'Hərf',
    avatarUrl: '',
  },
  {
    id: 'police',
    label: 'Polis',
    avatarUrl: POLICE_AVATAR_URL,
  },
  {
    id: 'fire',
    label: 'Yanğın',
    avatarUrl: svgDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#7f1d1d"/><circle cx="60" cy="60" r="46" fill="#dc2626"/><path d="M62 24c8 14 22 22 22 40a24 24 0 1 1-48 0c0-10 5-18 11-24 1 7 5 11 10 11-2-10 1-20 5-27z" fill="#fde047"/></svg>'
    ),
  },
  {
    id: 'medical',
    label: 'Təcili',
    avatarUrl: svgDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#0f172a"/><circle cx="60" cy="60" r="46" fill="#0284c7"/><rect x="51" y="32" width="18" height="56" rx="5" fill="#ffffff"/><rect x="32" y="51" width="56" height="18" rx="5" fill="#ffffff"/></svg>'
    ),
  },
  {
    id: 'santa',
    label: 'Şaxta',
    avatarUrl: svgDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#14532d"/><circle cx="60" cy="68" r="30" fill="#fed7aa"/><path d="M28 54c4-22 20-34 32-34s28 12 32 34z" fill="#dc2626"/><rect x="24" y="48" width="72" height="12" rx="6" fill="#ffffff"/><circle cx="60" cy="20" r="8" fill="#ffffff"/><path d="M34 72c6 18 16 26 26 26s20-8 26-26z" fill="#ffffff"/></svg>'
    ),
  },
] as const;

export function mergeCharactersWithSaved(
  builtInCharacters: readonly CharacterDefinition[],
  savedRecords: readonly CustomCharacterRecord[]
): CharacterDefinition[] {
  const savedById = new Map(savedRecords.map((r) => [r.id, r]));
  const builtInIds = new Set(builtInCharacters.map((c) => c.id));

  const mergedBuiltIn = builtInCharacters.map((base) => {
    const override = savedById.get(base.id);
    if (!override) return base;
    return {
      ...base,
      name: override.name.trim() || base.name,
      number: override.number.trim() || base.number,
      avatarUrl: override.avatarUrl,
    };
  });

  const customList = savedRecords
    .filter((r) => !builtInIds.has(r.id))
    .map(createCharacterDefinition);

  return [...mergedBuiltIn, ...customList];
}

export function applyCharacterUpdateToCallLogs(
  logs: readonly CallLogEntry[],
  updatedCharacter: Pick<CharacterDefinition, 'id' | 'name' | 'number'>
): CallLogEntry[] {
  return logs.map((entry) =>
    entry.characterId === updatedCharacter.id
      ? {
          ...entry,
          name: updatedCharacter.name,
          number: updatedCharacter.number,
        }
      : entry
  );
}

export function resolveNextActiveCharacterId(
  currentActiveId: CharacterId,
  targetCharacterId: CharacterId,
  desiredActive: boolean,
  characters: readonly CharacterDefinition[]
): CharacterId {
  if (desiredActive) {
    return targetCharacterId;
  }
  if (currentActiveId !== targetCharacterId) {
    return currentActiveId;
  }
  const fallbackOther = characters.find((c) => c.id !== targetCharacterId);
  return fallbackOther ? fallbackOther.id : targetCharacterId;
}

export function verifyAdminPin(pinInput: string): boolean {
  return pinInput.trim() === ADMIN_PIN;
}

export function compareNaturalFilenames(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function sortAudioFilesNaturally<T extends { name: string }>(
  files: readonly T[]
): T[] {
  return [...files].sort((a, b) => compareNaturalFilenames(a.name, b.name));
}

export function storedScenariosToPlayable(
  stored: readonly StoredScenario[]
): Scenario[] {
  return stored
    .filter((s) => s.lines.length > 0)
    .map((s) => {
      const sortedLines = [...s.lines].sort(
        (a, b) => a.sortOrder - b.sortOrder || compareNaturalFilenames(a.name, b.name)
      );
      return {
        id: s.id,
        characterId: s.characterId,
        direction: s.direction,
        lines: sortedLines.map((line) => line.name),
        lineBlobs: sortedLines.map((line) => line.blob),
        pauseBetweenLinesMs: DEFAULT_PAUSE_BETWEEN_LINES_MS,
      };
    });
}

export function getFallbackScenariosForDirection(
  character: CharacterDefinition,
  direction: ScenarioDirection
): readonly Scenario[] {
  return direction === 'incoming'
    ? character.incomingScenarios
    : character.outgoingScenarios;
}

export interface ParsedScenarioFilename {
  direction: ScenarioDirection;
  groupNumber: number;
  lineNumber: number;
  prefix: string;
}

export function parseScenarioFilename(
  filenameOrPath: string
): ParsedScenarioFilename | null {
  const baseName = filenameOrPath.split('/').pop() ?? '';
  const match = /^(in|out)-(\d+)_(\d+)\.mp3$/i.exec(baseName);
  if (!match) return null;

  const dirToken = match[1].toLowerCase();
  const groupNumber = Number.parseInt(match[2], 10);
  const lineNumber = Number.parseInt(match[3], 10);
  if (groupNumber < 1 || lineNumber < 1) return null;

  const direction: ScenarioDirection =
    dirToken === 'in' ? 'incoming' : 'outgoing';
  return {
    direction,
    groupNumber,
    lineNumber,
    prefix: `${dirToken}-${groupNumber}_`,
  };
}

export function groupScenarioFiles(
  characterId: CharacterId,
  audioBasePath: string,
  filenames: readonly string[],
  directionFilter?: ScenarioDirection
): Scenario[] {
  const cleanBase = audioBasePath.replace(/\/+$/, '');
  const grouped = new Map<
    string,
    {
      direction: ScenarioDirection;
      groupNumber: number;
      lines: Array<{ lineNumber: number; url: string }>;
    }
  >();

  for (const raw of filenames) {
    const parsed = parseScenarioFilename(raw);
    if (!parsed) continue;
    if (directionFilter && parsed.direction !== directionFilter) continue;

    const dirToken = parsed.direction === 'incoming' ? 'in' : 'out';
    const key = `${dirToken}-${parsed.groupNumber}`;
    let bucket = grouped.get(key);
    if (!bucket) {
      bucket = {
        direction: parsed.direction,
        groupNumber: parsed.groupNumber,
        lines: [],
      };
      grouped.set(key, bucket);
    }

    const url = `${cleanBase}/${dirToken}-${parsed.groupNumber}_${parsed.lineNumber}.mp3`;
    if (!bucket.lines.some((l) => l.lineNumber === parsed.lineNumber)) {
      bucket.lines.push({ lineNumber: parsed.lineNumber, url });
    }
  }

  return Array.from(grouped.entries())
    .sort(([, a], [, b]) => {
      if (a.direction !== b.direction) {
        return a.direction === 'incoming' ? -1 : 1;
      }
      return a.groupNumber - b.groupNumber;
    })
    .map(([key, bucket]) => ({
      id: `${characterId}_${key}`,
      characterId,
      direction: bucket.direction,
      lines: bucket.lines
        .sort((x, y) => x.lineNumber - y.lineNumber)
        .map((x) => x.url),
      pauseBetweenLinesMs: DEFAULT_PAUSE_BETWEEN_LINES_MS,
    }));
}

export async function discoverScenarios(
  characterId: CharacterId,
  audioBasePath: string,
  direction: ScenarioDirection,
  checkExists: (url: string) => Promise<boolean>,
  fallbackScenarios: readonly Scenario[],
  options?: { maxGroups?: number; maxLinesPerGroup?: number }
): Promise<Scenario[]> {
  const maxGroups = options?.maxGroups ?? 12;
  const maxLinesPerGroup = options?.maxLinesPerGroup ?? 10;
  const prefix = direction === 'incoming' ? 'in' : 'out';
  const discovered: Scenario[] = [];
  let consecutiveMissingGroups = 0;

  for (let groupNum = 1; groupNum <= maxGroups; groupNum++) {
    const firstUrl = buildScenarioLineUrl(
      audioBasePath,
      direction,
      groupNum,
      1
    );
    const hasFirstLine = await checkExists(firstUrl);

    if (!hasFirstLine) {
      consecutiveMissingGroups++;
      if (discovered.length === 0 && groupNum >= 3) {
        break;
      }
      if (discovered.length > 0 && consecutiveMissingGroups >= 2) {
        break;
      }
      continue;
    }

    consecutiveMissingGroups = 0;
    const lines: string[] = [firstUrl];

    for (let lineNum = 2; lineNum <= maxLinesPerGroup; lineNum++) {
      const nextUrl = buildScenarioLineUrl(
        audioBasePath,
        direction,
        groupNum,
        lineNum
      );
      const exists = await checkExists(nextUrl);
      if (!exists) {
        break;
      }
      lines.push(nextUrl);
    }

    discovered.push({
      id: `${characterId}_${prefix}-${groupNum}`,
      characterId,
      direction,
      lines,
      pauseBetweenLinesMs: DEFAULT_PAUSE_BETWEEN_LINES_MS,
    });
  }

  return discovered.length > 0 ? discovered : [...fallbackScenarios];
}

export type CallDirection = 'incoming' | 'outgoing' | 'missed';

export interface CallLogEntry {
  id: string;
  characterId: CharacterId;
  name: string;
  number: string;
  location: string;
  dateLabel: string;
  direction: CallDirection;
}

export const INITIAL_CALL_LOGS: readonly CallLogEntry[] = [
  {
    id: 'log-1',
    characterId: 'police',
    name: 'Polis',
    number: '102',
    location: 'Azərbaycan',
    dateLabel: 'Bu gün',
    direction: 'incoming',
  },
  {
    id: 'log-2',
    characterId: 'police',
    name: 'Polis',
    number: '102',
    location: 'Azərbaycan',
    dateLabel: 'Bu gün',
    direction: 'outgoing',
  },
  {
    id: 'log-3',
    characterId: 'police',
    name: 'Polis',
    number: '102',
    location: 'Azərbaycan',
    dateLabel: 'Dünən',
    direction: 'missed',
  },
];

export interface DialpadKey {
  digit: string;
  letters: string;
}

export const DIALPAD_KEYS: readonly DialpadKey[] = [
  { digit: '1', letters: '∞' },
  { digit: '2', letters: 'ABC' },
  { digit: '3', letters: 'DEF' },
  { digit: '4', letters: 'GHI' },
  { digit: '5', letters: 'JKL' },
  { digit: '6', letters: 'MNO' },
  { digit: '7', letters: 'PQRS' },
  { digit: '8', letters: 'TUV' },
  { digit: '9', letters: 'WXYZ' },
  { digit: '*', letters: '' },
  { digit: '0', letters: '+' },
  { digit: '#', letters: '' },
] as const;

export function pickRandomScenario(
  scenarios: readonly Scenario[],
  lastScenarioId: string | null,
  rng: () => number = Math.random
): Scenario {
  if (scenarios.length === 0) {
    throw new Error('At least one scenario is required.');
  }
  if (scenarios.length === 1) {
    return scenarios[0];
  }
  const candidates =
    lastScenarioId !== null
      ? scenarios.filter((scenario) => scenario.id !== lastScenarioId)
      : scenarios;
  const pool = candidates.length > 0 ? candidates : scenarios;
  const rawIndex = Math.floor(rng() * pool.length);
  const safeIndex = Math.max(0, Math.min(pool.length - 1, rawIndex));
  return pool[safeIndex];
}

export function formatCallTimer(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function clampSwipeOffset(deltaX: number, maxTravelPx: number): number {
  const limit = Math.max(0, maxTravelPx);
  if (deltaX > limit) return limit;
  if (deltaX < -limit) return -limit;
  return deltaX;
}

export type SwipeDecision = 'answer' | 'decline' | 'none';

export function evaluateSwipeGesture(
  deltaX: number,
  maxTravelPx: number,
  thresholdRatio = 0.55
): SwipeDecision {
  if (maxTravelPx <= 0) return 'none';
  const threshold = maxTravelPx * thresholdRatio - 1e-6;
  if (deltaX >= threshold) return 'answer';
  if (deltaX <= -threshold) return 'decline';
  return 'none';
}

export function clampCallRowSwipeLeft(deltaX: number, maxLeftPx = 136): number {
  if (deltaX >= 0) return 0;
  return Math.max(-Math.abs(maxLeftPx), deltaX);
}

export function shouldTriggerCallRowSwipe(
  offsetX: number,
  thresholdPx = 72
): boolean {
  return offsetX <= -Math.abs(thresholdPx);
}

export function shouldTriggerScheduledCall(
  isLoopActive: boolean,
  currentScreen: CallScreen
): boolean {
  return isLoopActive && (currentScreen === 'tabs' || currentScreen === 'dialpad');
}

export function formatIntervalStatusText(intervalSeconds: number): string {
  return `Aktivdir • Hər ${intervalSeconds} saniyədən bir zəng gəlir`;
}

export function filterCallLogs(
  logs: readonly CallLogEntry[],
  filter: 'all' | 'missed'
): CallLogEntry[] {
  if (filter === 'missed') {
    return logs.filter((entry) => entry.direction === 'missed');
  }
  return [...logs];
}

export function prependCallLog(
  logs: readonly CallLogEntry[],
  character: CharacterDefinition,
  direction: CallDirection,
  dialedNumber?: string
): CallLogEntry[] {
  const cleanNumber = dialedNumber?.trim() || character.number;
  const entry: CallLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    characterId: character.id,
    name: character.name,
    number: cleanNumber,
    location: 'Azərbaycan',
    dateLabel: 'İndi',
    direction,
  };
  return [entry, ...logs].slice(0, 25);
}

export interface CallHistorySummary {
  totalSuccessfulCalls: number;
  totalDurationSeconds: number;
}

export const INITIAL_CALL_SUMMARY: CallHistorySummary = {
  totalSuccessfulCalls: INITIAL_CALL_LOGS.filter(
    (entry) => entry.direction !== 'missed'
  ).length,
  totalDurationSeconds: 45,
};

export function recordSuccessfulCall(
  summary: CallHistorySummary
): CallHistorySummary {
  return {
    totalSuccessfulCalls: summary.totalSuccessfulCalls + 1,
    totalDurationSeconds: summary.totalDurationSeconds,
  };
}

export function recordCallDurationTick(
  summary: CallHistorySummary,
  seconds = 1
): CallHistorySummary {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  return {
    totalSuccessfulCalls: summary.totalSuccessfulCalls,
    totalDurationSeconds: summary.totalDurationSeconds + safeSeconds,
  };
}

export function formatTotalCallDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;

  if (hours > 0) {
    return mins > 0 ? `${hours} saat ${mins} dəq` : `${hours} saat`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins} dəq ${secs} san` : `${mins} dəq`;
  }
  return `${secs} san`;
}

export function getEngagementEncouragement(
  totalSuccessfulCalls: number
): string {
  if (totalSuccessfulCalls <= 0) {
    return 'İlk zəngini etməyə hazırsan!';
  }
  if (totalSuccessfulCalls <= 2) {
    return 'Əla başlanğıc! Polis dostunla danışmağa davam et';
  }
  if (totalSuccessfulCalls <= 5) {
    return 'Super! Sən əsl polis köməkçisisən';
  }
  return 'Qəhrəman! Polis bölməsinin ən fəal dostusan';
}

