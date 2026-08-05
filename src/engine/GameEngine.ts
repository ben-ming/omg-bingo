// src/engine/GameEngine.ts
//
// ============================================================
// 【游戏引擎】
// 处理所有游戏逻辑：好感度、自我值、选择效果、结局判断
//
// ⛔ 通常不需要改这个文件
// ✅ 想改角色名字/颜色 → 去 src/config.ts
// ✅ 想改结局判断条件 → 改下方的 determineEnding 函数
// ============================================================

import type { GameState, Scene, Choice, CharacterId, Character } from '../types/game';
import { CHARACTERS_CONFIG, GAME_CONFIG } from '../config';

// 把 config 里的角色设置转成引擎用的格式
export const CHARACTERS: Record<CharacterId, Character> = {
  fanTong:  { id: 'fanTong',  ...CHARACTERS_CONFIG.fanTong },
  zheFu:    { id: 'zheFu',   ...CHARACTERS_CONFIG.zheFu },
  luJing:   { id: 'luJing',  ...CHARACTERS_CONFIG.luJing },
  shenYan:  { id: 'shenYan', ...CHARACTERS_CONFIG.shenYan },
  qinZi:    { id: 'qinZi',   ...CHARACTERS_CONFIG.qinZi },
  zhouXiao: { id: 'zhouXiao',...CHARACTERS_CONFIG.zhouXiao },
  wangYi:   { id: 'wangYi',  ...CHARACTERS_CONFIG.wangYi },
  narrator: { id: 'narrator', name: '', color: '#CCCCCC' }, // 旁白，没有名字
  inner:    { id: 'inner',    name: '', color: '#CCCCCC' }, // 内心独白，没有名字
};

// 创建一局新游戏的初始状态
export function createInitialState(playerName: string): GameState {
  return {
    playerName,
    currentDay: 1,
    currentSceneId: GAME_CONFIG.firstScene,  // 从 config 里读开始场景
    currentLineIndex: 0,
    affinity: {
      // 所有角色初始好感度都是 0
      fanTong: 0, zheFu: 0, luJing: 0, shenYan: 0,
      qinZi: 0, zhouXiao: 0, wangYi: 0,
      narrator: 0, inner: 0,
    },
    selfValue: GAME_CONFIG.initialSelfValue, // 自我值初始50，范围0-100
    flags: {},         // 剧情开关，目前全空
    unlockedEndings: [], // 已解锁结局，目前全空
  };
}

// 好感度上下限（-100 到 100）
const AFFINITY_MIN = -100;
const AFFINITY_MAX = 100;

// 自我值上下限（0 到 100）
const SELF_MIN = 0;
const SELF_MAX = 100;

export const GameEngine = {

  // 修改某角色的好感度（会自动限制在上下限内）
  changeAffinity(state: GameState, target: CharacterId, value: number): GameState {
    const current = state.affinity[target] ?? 0;
    const next = Math.min(AFFINITY_MAX, Math.max(AFFINITY_MIN, current + value));
    return { ...state, affinity: { ...state.affinity, [target]: next } };
  },

  // 修改自我值（会自动限制在 0-100 内）
  changeSelfValue(state: GameState, value: number): GameState {
    const next = Math.min(SELF_MAX, Math.max(SELF_MIN, state.selfValue + value));
    return { ...state, selfValue: next };
  },

  // ⭐【进入场景自动增减属性】
  // 只要角色进入这个场景（无论怎么进的、有没有做选择），自动应用该场景的 entryEffects。
  // 相当于作者给场景本身写了一个"入场即生效"的效果，不需要玩家点任何选项。
  // 在剧本里的写法：
  //   场景：第一天_放学 [好感度:沈颜:5] [自我值:-2]
  // 效果：只要进入"第一天_放学"这个场景，沈颜好感度自动 +5，自我值自动 -2。
  applySceneEntryEffects(state: GameState, scene: Scene): GameState {
    if (!scene.entryEffects || scene.entryEffects.length === 0) return state;
    return GameEngine.applyChoice(state, { text: '', next: '', effects: scene.entryEffects });
  },

  // 设置剧情标记（比如「已经帮过范同」）
  setFlag(state: GameState, flag: string, value: boolean): GameState {
    return { ...state, flags: { ...state.flags, [flag]: value } };
  },

  // 检查某个剧情标记是否为真
  getFlag(state: GameState, flag: string): boolean {
    return state.flags[flag] ?? false;
  },

  // 执行玩家的选择，应用所有数值效果
  applyChoice(state: GameState, choice: Choice): GameState {
    let next = { ...state };
    if (!choice.effects) return next;
    for (const effect of choice.effects) {
      if (effect.type === 'affinity' && effect.target) {
        next = GameEngine.changeAffinity(next, effect.target, effect.value);
      } else if (effect.type === 'self') {
        next = GameEngine.changeSelfValue(next, effect.value);
      }
    }
    return next;
  },

  // 推进到下一句对话（点击后调用）
  nextLine(state: GameState, scene: Scene): GameState {
    const nextIndex = state.currentLineIndex + 1;

    // 还有对话没播完，继续播
    if (nextIndex < scene.lines.length) {
      return { ...state, currentLineIndex: nextIndex };
    }

    // 对话播完了，如果有选项就停在这里等玩家选
    if (scene.choices && scene.choices.length > 0) {
      return state;
    }

    // 没有选项，直接跳到下一场景
    if (scene.next) {
      return { ...state, currentSceneId: scene.next, currentLineIndex: 0 };
    }

    return state; // 没有 next，就停在原地（剧情数据有问题时会走到这里）
  },

  // 玩家选择选项后，跳转场景
  makeChoice(state: GameState, choice: Choice): GameState {
    let next = GameEngine.applyChoice(state, choice);
    return { ...next, currentSceneId: choice.next, currentLineIndex: 0 };
  },

  // 判断当前是否在等待玩家做选择
  isWaitingForChoice(state: GameState, scene: Scene): boolean {
    const linesFinished = state.currentLineIndex >= scene.lines.length - 1;
    return linesFinished && !!scene.choices && scene.choices.length > 0;
  },

  // 推进到下一天
  nextDay(state: GameState, firstSceneOfNextDay: string): GameState {
    return { ...state, currentDay: state.currentDay + 1, currentSceneId: firstSceneOfNextDay, currentLineIndex: 0 };
  },

  // ============================================================
  // 结局判定
  // 想改结局条件？在这里改数字就行
  //
  // 目前的四个结局：
  //   ending_best                  最佳结局：哲函+沈颜好感≥60 且 自我值≥60
  //   ending_all_friends_lost_self 全员好友失去自我：所有人好感≥50 但 自我值≤20
  //   ending_lonely                孤独结局：所有人好感≤20 且 自我值≥60
  //   ending_normal                普通结局：以上都不符合
  // ============================================================
  determineEnding(state: GameState): string {
    const { affinity, selfValue } = state;

    const zheFuHigh  = affinity.zheFu  >= 60;
    const shenYanHigh = affinity.shenYan >= 60;
    const selfHigh   = selfValue >= 60;
    const selfLow    = selfValue <= 20;

    // 所有人好感度都高但自我值极低
    const allHigh = Object.entries(affinity)
      .filter(([id]) => id !== 'narrator' && id !== 'inner')
      .every(([, val]) => val >= 50);
    if (allHigh && selfLow) return 'ending_all_friends_lost_self';

    // 最佳结局
    if (zheFuHigh && shenYanHigh && selfHigh) return 'ending_best';

    // 孤独结局
    const allLow = Object.entries(affinity)
      .filter(([id]) => id !== 'narrator' && id !== 'inner')
      .every(([, val]) => val <= 20);
    if (allLow && selfHigh) return 'ending_lonely';

    return 'ending_normal';
  },

  // 把对话文本里的 {player} 替换成玩家名字
  replaceName(text: string, playerName: string): string {
    return text.replace(/\{player\}/g, playerName);
  },
};
