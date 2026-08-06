// src/engine/SaveManager.ts
//
// ============================================================
// 【存档管理器】
// 负责游戏的所有存档读写，数据存在浏览器 localStorage 里。
// 提供：
//   - 手动存档 / 读档（最多 MAX_SLOTS = 10 个槽位）
//   - 自动存档（每次推进剧情自动存一份）
//   - 迁移码导出 / 导入（把存档编码成一串字符，跨设备转移）
//   - 重命名 / 删除存档
// 为了安全，存档做了异或混淆 + 校验和，读档时会校验是否损坏。
//
// ⛔ 通常不需要改这个文件。
// ✅ 改存档槽数量 → 找到下方的 MAX_SLOTS 改数字即可。
// ============================================================
import type { GameState, SaveData } from '../types/game';
import { GAME_CONFIG } from '../config';

const MAX_SLOTS = 10;
const SAVE_KEY_PREFIX = 'omg_bingo_save_';
const AUTO_SAVE_KEY = 'omg_bingo_autosave';
const ENCODE_KEY = 42;

// 旧存档兼容：给缺失的字段补默认值（以后新增字段也在这里补）
function normalizeState(state: GameState): GameState {
  return {
    ...state,
    selfValue: state.selfValue ?? GAME_CONFIG.initialSelfValue,
    satiety: state.satiety ?? GAME_CONFIG.initialSatiety,
    hydration: state.hydration ?? GAME_CONFIG.initialHydration,
    affinity: state.affinity ?? {},
    flags: state.flags ?? {},
    unlockedEndings: state.unlockedEndings ?? [],
  };
}

function encodeData(data: string): string {
  const base64 = btoa(encodeURIComponent(data));
  const chars = base64.split('');
  const encoded = chars.map((char, i) =>
    String.fromCharCode(char.charCodeAt(0) ^ (ENCODE_KEY + (i % 7)))
  );
  return btoa(encoded.join(''));
}

function decodeData(encoded: string): string {
  try {
    const chars = atob(encoded).split('');
    const decoded = chars.map((char, i) =>
      String.fromCharCode(char.charCodeAt(0) ^ (ENCODE_KEY + (i % 7)))
    );
    return decodeURIComponent(atob(decoded.join('')));
  } catch { return ''; }
}

function generateChecksum(data: string): string {
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export const SaveManager = {
  save(slot: number, state: GameState, dayLabel: string, customName?: string): boolean {
    if (slot < 0 || slot >= MAX_SLOTS) return false;
    try {
      const saveData: SaveData = {
        state,
        savedAt: new Date().toLocaleString('zh-CN'),
        dayLabel,
        customName,
      };
      const raw = JSON.stringify(saveData);
      const checksum = generateChecksum(raw);
      const payload = JSON.stringify({ data: raw, checksum });
      localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, encodeData(payload));
      return true;
    } catch { return false; }
  },

  autoSave(state: GameState, dayLabel: string): boolean {
    try {
      const saveData: SaveData = {
        state,
        savedAt: new Date().toLocaleString('zh-CN'),
        dayLabel,
      };
      const raw = JSON.stringify(saveData);
      const checksum = generateChecksum(raw);
      const payload = JSON.stringify({ data: raw, checksum });
      localStorage.setItem(AUTO_SAVE_KEY, encodeData(payload));
      return true;
    } catch { return false; }
  },

  load(slot: number): SaveData | null {
    try {
      const encoded = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
      if (!encoded) return null;
      const payloadStr = decodeData(encoded);
      if (!payloadStr) return null;
      const { data, checksum } = JSON.parse(payloadStr);
      if (generateChecksum(data) !== checksum) return null;
      const parsed = JSON.parse(data) as SaveData;
      parsed.state = normalizeState(parsed.state);
      return parsed;
    } catch { return null; }
  },

  loadAutoSave(): SaveData | null {
    try {
      const encoded = localStorage.getItem(AUTO_SAVE_KEY);
      if (!encoded) return null;
      const payloadStr = decodeData(encoded);
      if (!payloadStr) return null;
      const { data, checksum } = JSON.parse(payloadStr);
      if (generateChecksum(data) !== checksum) return null;
      const parsed = JSON.parse(data) as SaveData;
      parsed.state = normalizeState(parsed.state);
      return parsed;
    } catch { return null; }
  },

  getAllSlots(): (SaveData | null)[] {
    return Array.from({ length: MAX_SLOTS }, (_, i) => this.load(i));
  },

  rename(slot: number, name: string): boolean {
    const save = this.load(slot);
    if (!save) return false;
    return this.save(slot, save.state, save.dayLabel, name);
  },

  delete(slot: number): boolean {
    if (slot < 0 || slot >= MAX_SLOTS) return false;
    try {
      localStorage.removeItem(`${SAVE_KEY_PREFIX}${slot}`);
      return true;
    } catch { return false; }
  },

  deleteAll(): void {
    for (let i = 0; i < MAX_SLOTS; i++) {
      localStorage.removeItem(`${SAVE_KEY_PREFIX}${i}`);
    }
    localStorage.removeItem(AUTO_SAVE_KEY);
  },

  hasAnySave(): boolean {
    for (let i = 0; i < MAX_SLOTS; i++) {
      if (localStorage.getItem(`${SAVE_KEY_PREFIX}${i}`)) return true;
    }
    return !!localStorage.getItem(AUTO_SAVE_KEY);
  },

  exportCode(slot: number): string | null {
    const save = this.load(slot);
    if (!save) return null;
    try { return btoa(encodeURIComponent(JSON.stringify(save))); }
    catch { return null; }
  },

  importFromCode(code: string): SaveData | null {
    try {
      const json = decodeURIComponent(atob(code.trim()));
      const save = JSON.parse(json) as SaveData;
      if (!save.state || !save.savedAt || !save.dayLabel) return null;
      save.state = normalizeState(save.state);
      return save;
    } catch { return null; }
  },

  importToSlot(slot: number, code: string): boolean {
    const save = this.importFromCode(code);
    if (!save) return false;
    return this.save(slot, save.state, save.dayLabel, save.customName);
  },
};