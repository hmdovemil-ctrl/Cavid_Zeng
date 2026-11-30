import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTERS,
  DEFAULT_PAUSE_BETWEEN_LINES_MS,
  INITIAL_CALL_LOGS,
  INITIAL_CALL_SUMMARY,
  OUTGOING_QUDOK_DURATION_MS,
  POLICE_INCOMING_SCENARIOS,
  POLICE_OUTGOING_SCENARIOS,
  RINGTONE_OPTIONS,
  applyCharacterUpdateToCallLogs,
  clampCallRowSwipeLeft,
  clampSwipeOffset,
  createCharacterDefinition,
  discoverScenarios,
  evaluateSwipeGesture,
  filterCallLogs,
  formatCallTimer,
  formatIntervalStatusText,
  formatTotalCallDuration,
  getCharacterById,
  getEngagementEncouragement,
  groupScenarioFiles,
  mergeCharactersWithSaved,
  parseScenarioFilename,
  pickRandomScenario,
  prependCallLog,
  recordCallDurationTick,
  recordSuccessfulCall,
  resolveNextActiveCharacterId,
  shouldTriggerCallRowSwipe,
  shouldTriggerScheduledCall,
  sortAudioFilesNaturally,
  storedScenariosToPlayable,
  verifyAdminPin,
} from './scenarios';
import {
  HAPTIC_PATTERNS,
  getHapticDurationMs,
  triggerHaptic,
} from '../utils/haptics';

test('CHARACTERS registry contains strictly defined characters without fake extras', () => {
  assert.equal(CHARACTERS.length, 1);
  assert.equal(CHARACTERS[0].id, 'police');
  assert.equal(CHARACTERS[0].name, 'Polis');
  assert.equal(CHARACTERS[0].number, '102');

  const definedIds = new Set(CHARACTERS.map((c) => c.id));
  for (const log of INITIAL_CALL_LOGS) {
    assert.ok(definedIds.has(log.characterId));
    const char = getCharacterById(log.characterId);
    assert.equal(log.name, char.name);
    assert.equal(log.number, char.number);
  }
});

test('incoming and outgoing police scenarios use hyphenated in-* and out-* naming with 5s pauses', () => {
  assert.equal(POLICE_INCOMING_SCENARIOS.length, 3);
  assert.equal(POLICE_OUTGOING_SCENARIOS.length, 3);

  assert.deepEqual(POLICE_INCOMING_SCENARIOS[0].lines, [
    '/audio/police/in-1_1.mp3',
    '/audio/police/in-1_2.mp3',
    '/audio/police/in-1_3.mp3',
    '/audio/police/in-1_4.mp3',
    '/audio/police/in-1_5.mp3',
  ]);
  assert.deepEqual(POLICE_OUTGOING_SCENARIOS[1].lines, [
    '/audio/police/out-2_1.mp3',
    '/audio/police/out-2_2.mp3',
    '/audio/police/out-2_3.mp3',
    '/audio/police/out-2_4.mp3',
    '/audio/police/out-2_5.mp3',
  ]);
  for (const s of [...POLICE_INCOMING_SCENARIOS, ...POLICE_OUTGOING_SCENARIOS]) {
    assert.equal(s.pauseBetweenLinesMs, DEFAULT_PAUSE_BETWEEN_LINES_MS);
  }
});

test('parseScenarioFilename and groupScenarioFiles group and sort in-* and out-* files cleanly', () => {
  assert.deepEqual(parseScenarioFilename('/audio/police/in-2_4.mp3'), {
    direction: 'incoming',
    groupNumber: 2,
    lineNumber: 4,
    prefix: 'in-2_',
  });
  assert.deepEqual(parseScenarioFilename('out-10_1.mp3'), {
    direction: 'outgoing',
    groupNumber: 10,
    lineNumber: 1,
    prefix: 'out-10_',
  });
  assert.equal(parseScenarioFilename('s1_1.mp3'), null);
  assert.equal(parseScenarioFilename('ringtone.mp3'), null);

  const files = [
    'in-2_3.mp3',
    'in-1_2.mp3',
    'in-1_1.mp3',
    'out-1_2.mp3',
    'out-1_1.mp3',
    'in-2_1.mp3',
    'in-2_2.mp3',
    'unrelated.mp3',
  ];
  const incoming = groupScenarioFiles('police', '/audio/police', files, 'incoming');
  assert.equal(incoming.length, 2);
  assert.deepEqual(incoming[0].lines, [
    '/audio/police/in-1_1.mp3',
    '/audio/police/in-1_2.mp3',
  ]);
  assert.deepEqual(incoming[1].lines, [
    '/audio/police/in-2_1.mp3',
    '/audio/police/in-2_2.mp3',
    '/audio/police/in-2_3.mp3',
  ]);

  const outgoing = groupScenarioFiles('police', '/audio/police', files, 'outgoing');
  assert.equal(outgoing.length, 1);
  assert.deepEqual(outgoing[0].lines, [
    '/audio/police/out-1_1.mp3',
    '/audio/police/out-1_2.mp3',
  ]);
});

test('discoverScenarios auto-detects existing lines and extra scenario groups and falls back when empty', async () => {
  const existingSet = new Set([
    '/audio/police/in-1_1.mp3',
    '/audio/police/in-1_2.mp3',
    '/audio/police/in-1_3.mp3',
    '/audio/police/in-2_1.mp3',
    '/audio/police/in-2_2.mp3',
    '/audio/police/in-2_3.mp3',
    '/audio/police/in-2_4.mp3',
    '/audio/police/in-2_5.mp3',
    '/audio/police/in-3_1.mp3',
    '/audio/police/in-4_1.mp3',
    '/audio/police/in-4_2.mp3',
  ]);

  const discovered = await discoverScenarios(
    'police',
    '/audio/police',
    'incoming',
    async (url) => existingSet.has(url),
    POLICE_INCOMING_SCENARIOS
  );

  assert.equal(discovered.length, 4);
  assert.equal(discovered[0].lines.length, 3);
  assert.equal(discovered[1].lines.length, 5);
  assert.equal(discovered[2].lines.length, 1);
  assert.equal(discovered[3].lines.length, 2);
  assert.equal(discovered[3].lines[1], '/audio/police/in-4_2.mp3');

  const fallbackResult = await discoverScenarios(
    'police',
    '/audio/police',
    'outgoing',
    async () => false,
    POLICE_OUTGOING_SCENARIOS
  );
  assert.equal(fallbackResult.length, 3);
  assert.equal(fallbackResult[0].id, 'police_out-1');
});

test('pickRandomScenario avoids repeating the last scenario back-to-back for both pools', () => {
  for (const pool of [POLICE_INCOMING_SCENARIOS, POLICE_OUTGOING_SCENARIOS]) {
    for (const prev of pool) {
      for (const r of [0, 0.49, 0.999]) {
        const chosen = pickRandomScenario(pool, prev.id, () => r);
        assert.notEqual(chosen.id, prev.id);
      }
    }
  }
});

test('pickRandomScenario handles single-item list gracefully', () => {
  const single = [POLICE_INCOMING_SCENARIOS[0]];
  const chosen = pickRandomScenario(single, single[0].id, () => 0.5);
  assert.equal(chosen.id, single[0].id);
});

test('formatCallTimer formats seconds as MM:SS with zero padding', () => {
  assert.equal(formatCallTimer(0), '00:00');
  assert.equal(formatCallTimer(5), '00:05');
  assert.equal(formatCallTimer(14), '00:14');
  assert.equal(formatCallTimer(60), '01:00');
  assert.equal(formatCallTimer(125), '02:05');
  assert.equal(formatCallTimer(-3), '00:00');
});

test('clampSwipeOffset bounds drag distance within [-maxTravel, +maxTravel]', () => {
  assert.equal(clampSwipeOffset(150, 100), 100);
  assert.equal(clampSwipeOffset(-150, 100), -100);
  assert.equal(clampSwipeOffset(42, 100), 42);
});

test('evaluateSwipeGesture answers on right swipe and declines on left swipe past threshold', () => {
  assert.equal(evaluateSwipeGesture(60, 100), 'answer');
  assert.equal(evaluateSwipeGesture(55, 100), 'answer');
  assert.equal(evaluateSwipeGesture(-60, 100), 'decline');
  assert.equal(evaluateSwipeGesture(-55, 100), 'decline');
  assert.equal(evaluateSwipeGesture(30, 100), 'none');
  assert.equal(evaluateSwipeGesture(-30, 100), 'none');
  assert.equal(evaluateSwipeGesture(0, 100), 'none');
});

test('call log row left-swipe helpers clamp leftward only and trigger past threshold', () => {
  assert.equal(clampCallRowSwipeLeft(40, 136), 0);
  assert.equal(clampCallRowSwipeLeft(-50, 136), -50);
  assert.equal(clampCallRowSwipeLeft(-220, 136), -136);

  assert.equal(shouldTriggerCallRowSwipe(-72, 72), true);
  assert.equal(shouldTriggerCallRowSwipe(-100, 72), true);
  assert.equal(shouldTriggerCallRowSwipe(-40, 72), false);
  assert.equal(shouldTriggerCallRowSwipe(0, 72), false);
});

test('shouldTriggerScheduledCall allows idle tabs/dialpad and blocks active/incoming/outgoing calls', () => {
  assert.equal(shouldTriggerScheduledCall(true, 'tabs'), true);
  assert.equal(shouldTriggerScheduledCall(true, 'dialpad'), true);
  assert.equal(shouldTriggerScheduledCall(true, 'incoming'), false);
  assert.equal(shouldTriggerScheduledCall(true, 'outgoing'), false);
  assert.equal(shouldTriggerScheduledCall(true, 'active'), false);
  assert.equal(shouldTriggerScheduledCall(false, 'tabs'), false);
});

test('outgoing qudok duration is 5 seconds and ringtone options include system phone ringtone', () => {
  assert.equal(OUTGOING_QUDOK_DURATION_MS, 5000);
  assert.equal(RINGTONE_OPTIONS[0].id, 'system');
});

test('filterCallLogs filters missed calls accurately and prependCallLog inserts latest entry first', () => {
  const missed = filterCallLogs(INITIAL_CALL_LOGS, 'missed');
  assert.ok(missed.length > 0);
  assert.ok(missed.every((m) => m.direction === 'missed'));

  const updated = prependCallLog(INITIAL_CALL_LOGS, CHARACTERS[0], 'outgoing');
  assert.equal(updated.length, INITIAL_CALL_LOGS.length + 1);
  assert.equal(updated[0].direction, 'outgoing');
  assert.equal(updated[0].name, 'Polis');
  assert.equal(updated[0].number, '102');
});

test('haptics utility exposes valid vibration patterns and triggers safely when supported', () => {
  assert.equal(typeof HAPTIC_PATTERNS['dialpad-key'], 'number');
  assert.equal(getHapticDurationMs('slider-grab'), 12);
  assert.equal(getHapticDurationMs('call-answer'), 93);

  // Safe no-op when navigator.vibrate is unavailable in Node
  assert.equal(triggerHaptic('dialpad-key'), false);

  const originalNavigator = globalThis.navigator;
  const calls: Array<number | number[]> = [];
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      vibrate: (pattern: number | number[]) => {
        calls.push(pattern);
        return true;
      },
    },
  });

  try {
    assert.equal(triggerHaptic('dialpad-key'), true);
    assert.equal(triggerHaptic('slider-threshold'), true);
    assert.equal(triggerHaptic('call-answer'), true);
    assert.deepEqual(calls, [
      HAPTIC_PATTERNS['dialpad-key'],
      HAPTIC_PATTERNS['slider-threshold'],
      HAPTIC_PATTERNS['call-answer'],
    ]);
  } finally {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: originalNavigator,
    });
  }
});

test('call history summary tracks successful calls, duration ticks, and encouragement messages', () => {
  assert.equal(INITIAL_CALL_SUMMARY.totalSuccessfulCalls, 2);
  assert.equal(INITIAL_CALL_SUMMARY.totalDurationSeconds, 45);

  const afterCall = recordSuccessfulCall(INITIAL_CALL_SUMMARY);
  assert.equal(afterCall.totalSuccessfulCalls, 3);
  assert.equal(afterCall.totalDurationSeconds, 45);

  const afterTick = recordCallDurationTick(afterCall, 18);
  assert.equal(afterTick.totalDurationSeconds, 63);
  assert.equal(formatTotalCallDuration(0), '0 san');
  assert.equal(formatTotalCallDuration(45), '45 san');
  assert.equal(formatTotalCallDuration(60), '1 dəq');
  assert.equal(formatTotalCallDuration(63), '1 dəq 3 san');
  assert.equal(formatTotalCallDuration(3665), '1 saat 1 dəq');

  assert.equal(getEngagementEncouragement(0), 'İlk zəngini etməyə hazırsan!');
  assert.equal(
    getEngagementEncouragement(2),
    'Əla başlanğıc! Polis dostunla danışmağa davam et'
  );
  assert.equal(
    getEngagementEncouragement(3),
    'Super! Sən əsl polis köməkçisisən'
  );
  assert.equal(
    getEngagementEncouragement(6),
    'Qəhrəman! Polis bölməsinin ən fəal dostusan'
  );
});

test('PIN protection validates exact 7-digit code 3645195 and rejects others', () => {
  assert.equal(verifyAdminPin('3645195'), true);
  assert.equal(verifyAdminPin(' 3645195 '), true);
  assert.equal(verifyAdminPin('364519'), false);
  assert.equal(verifyAdminPin('1234567'), false);
  assert.equal(verifyAdminPin('0000000'), false);
  assert.equal(verifyAdminPin(''), false);
});

test('sortAudioFilesNaturally and storedScenariosToPlayable preserve numeric line order', () => {
  const unsorted = [
    { name: 'in-1_10.mp3' },
    { name: 'in-1_2.mp3' },
    { name: 'in-1_1.mp3' },
    { name: 'in-1_5.mp3' },
  ];
  const sorted = sortAudioFilesNaturally(unsorted);
  assert.deepEqual(
    sorted.map((f) => f.name),
    ['in-1_1.mp3', 'in-1_2.mp3', 'in-1_5.mp3', 'in-1_10.mp3']
  );

  const blob1 = new Blob(['a'], { type: 'audio/mpeg' });
  const blob2 = new Blob(['b'], { type: 'audio/mpeg' });
  const playable = storedScenariosToPlayable([
    {
      id: 'idb_1',
      characterId: 'police',
      direction: 'incoming',
      title: 'Ssenari 1',
      createdAt: 1000,
      lines: [
        { id: 'l2', name: 'line_2.mp3', mimeType: 'audio/mpeg', blob: blob2, sortOrder: 1 },
        { id: 'l1', name: 'line_1.mp3', mimeType: 'audio/mpeg', blob: blob1, sortOrder: 0 },
      ],
    },
  ]);

  assert.equal(playable.length, 1);
  assert.equal(playable[0].pauseBetweenLinesMs, DEFAULT_PAUSE_BETWEEN_LINES_MS);
  assert.deepEqual(playable[0].lines, ['line_1.mp3', 'line_2.mp3']);
  assert.deepEqual(playable[0].lineBlobs, [blob1, blob2]);
});

test('createCharacterDefinition integrates cleanly with getCharacterById', () => {
  const firefighter = createCharacterDefinition({
    id: 'char_fire_1',
    name: 'Yanğınsöndürən',
    number: '101',
    avatarUrl: '',
    createdAt: 1234,
  });
  const list = [...CHARACTERS, firefighter];
  const found = getCharacterById('char_fire_1', list);
  assert.equal(found.name, 'Yanğınsöndürən');
  assert.equal(found.number, '101');
  assert.equal(found.isBuiltIn, false);
});

test('formatIntervalStatusText builds expected Azerbaijani loop status message', () => {
  assert.equal(
    formatIntervalStatusText(10),
    'Aktivdir • Hər 10 saniyədən bir zəng gəlir'
  );
  assert.equal(
    formatIntervalStatusText(60),
    'Aktivdir • Hər 60 saniyədən bir zəng gəlir'
  );
});

test('storedScenariosToPlayable handles unlimited clips (>5) and filters empty-clip scenarios', () => {
  const manyLines = Array.from({ length: 8 }, (_, idx) => ({
    id: `l-${idx}`,
    name: `clip_${idx + 1}.mp3`,
    mimeType: 'audio/mpeg',
    blob: new Blob([`data-${idx}`], { type: 'audio/mpeg' }),
    sortOrder: idx,
  }));

  const playable = storedScenariosToPlayable([
    {
      id: 's-empty',
      characterId: 'police',
      direction: 'outgoing',
      title: 'Boş',
      createdAt: 1000,
      lines: [],
    },
    {
      id: 's-many',
      characterId: 'police',
      direction: 'outgoing',
      title: 'Uzun Ssenari',
      createdAt: 2000,
      lines: manyLines,
    },
  ]);

  assert.equal(playable.length, 1);
  assert.equal(playable[0].id, 's-many');
  assert.equal(playable[0].lines.length, 8);
  assert.equal(playable[0].lineBlobs?.length, 8);
});

test('mergeCharactersWithSaved overrides built-in characters and appends custom ones cleanly', () => {
  const merged = mergeCharactersWithSaved(CHARACTERS, [
    {
      id: 'police',
      name: 'Baş Polis',
      number: '1020',
      avatarUrl: 'data:image/png;base64,abc',
      createdAt: 100,
    },
    {
      id: 'char_santa_1',
      name: 'Şaxta baba',
      number: '103',
      avatarUrl: '',
      createdAt: 200,
    },
  ]);

  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'police');
  assert.equal(merged[0].isBuiltIn, true);
  assert.equal(merged[0].name, 'Baş Polis');
  assert.equal(merged[0].number, '1020');
  assert.equal(merged[0].avatarUrl, 'data:image/png;base64,abc');
  assert.equal(merged[0].incomingScenarios.length, 3);

  assert.equal(merged[1].id, 'char_santa_1');
  assert.equal(merged[1].isBuiltIn, false);
  assert.equal(merged[1].name, 'Şaxta baba');
});

test('applyCharacterUpdateToCallLogs and resolveNextActiveCharacterId stay synchronized', () => {
  const updatedLogs = applyCharacterUpdateToCallLogs(INITIAL_CALL_LOGS, {
    id: 'police',
    name: 'Polis Mərkəzi',
    number: '911',
  });
  assert.ok(updatedLogs.every((l) => l.name === 'Polis Mərkəzi' && l.number === '911'));

  const list = mergeCharactersWithSaved(CHARACTERS, [
    { id: 'char_103', name: 'Təcili yardım', number: '103', avatarUrl: '', createdAt: 1 },
  ]);
  assert.equal(resolveNextActiveCharacterId('police', 'char_103', true, list), 'char_103');
  assert.equal(resolveNextActiveCharacterId('char_103', 'char_103', false, list), 'police');
  assert.equal(resolveNextActiveCharacterId('police', 'police', false, CHARACTERS), 'police');
});


