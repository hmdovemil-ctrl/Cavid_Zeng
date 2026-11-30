import {
  CharacterId,
  CustomCharacterRecord,
  ScenarioDirection,
  StoredScenario,
  StoredScenarioLine,
  sortAudioFilesNaturally,
} from '../engine/scenarios';

const DB_NAME = 'polis_zengi_db';
const DB_VERSION = 1;
const SCENARIOS_STORE = 'scenarios';
const CHARACTERS_STORE = 'characters';

class ScenarioStorageService {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private memoryScenarios = new Map<string, StoredScenario>();
  private memoryCharacters = new Map<string, CustomCharacterRecord>();

  private openDatabase(): Promise<IDBDatabase | null> {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return Promise.resolve(null);
    }
    if (this.dbPromise) {
      return this.dbPromise;
    }

    this.dbPromise = new Promise((resolve) => {
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(SCENARIOS_STORE)) {
            const store = db.createObjectStore(SCENARIOS_STORE, {
              keyPath: 'id',
            });
            store.createIndex(
              'by_character_direction',
              ['characterId', 'direction'],
              { unique: false }
            );
          }
          if (!db.objectStoreNames.contains(CHARACTERS_STORE)) {
            db.createObjectStore(CHARACTERS_STORE, { keyPath: 'id' });
          }
        };

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          resolve(null);
        };
      } catch {
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  public async listAllScenarios(): Promise<StoredScenario[]> {
    const db = await this.openDatabase();
    if (!db) {
      return Array.from(this.memoryScenarios.values()).sort(
        (a, b) => a.createdAt - b.createdAt
      );
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(SCENARIOS_STORE, 'readonly');
        const store = tx.objectStore(SCENARIOS_STORE);
        const req = store.getAll();
        req.onsuccess = () => {
          const items = (req.result as StoredScenario[]) ?? [];
          items.sort((a, b) => a.createdAt - b.createdAt);
          resolve(items);
        };
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  public async listScenariosForCharacter(
    characterId: CharacterId,
    direction?: ScenarioDirection
  ): Promise<StoredScenario[]> {
    const all = await this.listAllScenarios();
    return all.filter(
      (s) =>
        s.characterId === characterId &&
        (!direction || s.direction === direction)
    );
  }

  public async addScenarioFromFiles(
    characterId: CharacterId,
    direction: ScenarioDirection,
    title: string,
    files: readonly File[]
  ): Promise<StoredScenario> {
    const sorted = sortAudioFilesNaturally(files);
    const now = Date.now();
    const lines: StoredScenarioLine[] = sorted.map((file, idx) => ({
      id: `line-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      mimeType: file.type || 'audio/mpeg',
      blob: file,
      sortOrder: idx,
    }));

    const scenario: StoredScenario = {
      id: `idb_${characterId}_${direction}_${now}_${Math.random()
        .toString(36)
        .slice(2, 6)}`,
      characterId,
      direction,
      title: title.trim() || 'Yeni ssenari',
      createdAt: now,
      lines,
    };

    await this.putScenario(scenario);
    return scenario;
  }

  private async putScenario(scenario: StoredScenario): Promise<void> {
    const db = await this.openDatabase();
    if (!db) {
      this.memoryScenarios.set(scenario.id, scenario);
      return;
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SCENARIOS_STORE, 'readwrite');
      const store = tx.objectStore(SCENARIOS_STORE);
      store.put(scenario);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    });
  }

  public async appendClipsToScenario(
    scenarioId: string,
    files: readonly File[]
  ): Promise<StoredScenario | null> {
    const all = await this.listAllScenarios();
    const existing = all.find((s) => s.id === scenarioId);
    if (!existing) return null;

    const sorted = sortAudioFilesNaturally(files);
    const now = Date.now();
    const startOrder = existing.lines.length;
    const newLines: StoredScenarioLine[] = sorted.map((file, idx) => ({
      id: `line-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      mimeType: file.type || 'audio/mpeg',
      blob: file,
      sortOrder: startOrder + idx,
    }));

    const updated: StoredScenario = {
      ...existing,
      lines: [...existing.lines, ...newLines],
    };
    await this.putScenario(updated);
    return updated;
  }

  public async removeClipFromScenario(
    scenarioId: string,
    lineId: string
  ): Promise<StoredScenario | null> {
    const all = await this.listAllScenarios();
    const existing = all.find((s) => s.id === scenarioId);
    if (!existing) return null;

    const remaining = existing.lines
      .filter((line) => line.id !== lineId)
      .map((line, idx) => ({ ...line, sortOrder: idx }));

    const updated: StoredScenario = {
      ...existing,
      lines: remaining,
    };
    await this.putScenario(updated);
    return updated;
  }

  public async deleteScenario(scenarioId: string): Promise<void> {
    const db = await this.openDatabase();
    if (!db) {
      this.memoryScenarios.delete(scenarioId);
      return;
    }

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(SCENARIOS_STORE, 'readwrite');
        tx.objectStore(SCENARIOS_STORE).delete(scenarioId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public async listCustomCharacters(): Promise<CustomCharacterRecord[]> {
    const db = await this.openDatabase();
    if (!db) {
      return Array.from(this.memoryCharacters.values()).sort(
        (a, b) => a.createdAt - b.createdAt
      );
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(CHARACTERS_STORE, 'readonly');
        const req = tx.objectStore(CHARACTERS_STORE).getAll();
        req.onsuccess = () => {
          const items = (req.result as CustomCharacterRecord[]) ?? [];
          items.sort((a, b) => a.createdAt - b.createdAt);
          resolve(items);
        };
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  public async saveCustomCharacter(
    record: CustomCharacterRecord
  ): Promise<CustomCharacterRecord> {
    const db = await this.openDatabase();
    if (!db) {
      this.memoryCharacters.set(record.id, record);
      return record;
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CHARACTERS_STORE, 'readwrite');
      tx.objectStore(CHARACTERS_STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    });

    return record;
  }

  public async deleteCustomCharacter(characterId: CharacterId): Promise<void> {
    const scenarios = await this.listScenariosForCharacter(characterId);
    for (const scenario of scenarios) {
      await this.deleteScenario(scenario.id);
    }

    const db = await this.openDatabase();
    if (!db) {
      this.memoryCharacters.delete(characterId);
      return;
    }

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(CHARACTERS_STORE, 'readwrite');
        tx.objectStore(CHARACTERS_STORE).delete(characterId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Read error.'));
    reader.readAsDataURL(file);
  });
}

export const scenarioStore = new ScenarioStorageService();
