import type {
  GameState,
  Scene,
  Choice,
  CharacterId,
  Character,
} from '../types/game';

// 所有角色基础信息
export const CHARACTERS: Record<CharacterId, Character> = {
  fanTong: { id: 'fanTong', name: '范同', color: '#FF8C42' },
  zheFu: { id: 'zheFu', name: '哲函', color: '#4A90D9' },
  luJing: { id: 'luJing', name: '陆景', color: '#F06292' },
  shenYan: { id: 'shenYan', name: '沈颜', color: '#9C6FBA' },
  qinZi: { id: 'qinZi', name: '芹淄', color: '#4CAF7D' },
  zhouXiao: { id: 'zhouXiao', name: '舟晓', color: '#78909C' },
  wangYi: { id: 'wangYi', name: '王宜', color: '#E57373' },
  narrator: { id: 'narrator', name: '', color: '#CCCCCC' },
  inner: { id: 'inner', name: '', color: '#CCCCCC' },
};

// 初始游戏状态
export function createInitialState(playerName: string): GameState {
  return {
    playerName,
    currentDay: 1,
    currentSceneId: 'day01_morning_start',
    currentLineIndex: 0,
    affinity: {
      fanTong: 0,
      zheFu: 0,
      luJing: 0,
      shenYan: 0,
      qinZi: 0,
      zhouXiao: 0,
      wangYi: 0,
      narrator: 0,
      inner: 0,
    },
    selfValue: 50, // 自我值初始50，范围0-100
    flags: {},
    unlockedEndings: [],
  };
}

// 好感度上下限
const AFFINITY_MIN = -100;
const AFFINITY_MAX = 100;

// 自我值上下限
const SELF_MIN = 0;
const SELF_MAX = 100;

export const GameEngine = {
  // 修改好感度
  changeAffinity(
    state: GameState,
    target: CharacterId,
    value: number
  ): GameState {
    const current = state.affinity[target] ?? 0;
    const next = Math.min(AFFINITY_MAX, Math.max(AFFINITY_MIN, current + value));
    return {
      ...state,
      affinity: {
        ...state.affinity,
        [target]: next,
      },
    };
  },

  // 修改自我值
  changeSelfValue(state: GameState, value: number): GameState {
    const next = Math.min(
      SELF_MAX,
      Math.max(SELF_MIN, state.selfValue + value)
    );
    return { ...state, selfValue: next };
  },

  // 设置剧情flag
  setFlag(state: GameState, flag: string, value: boolean): GameState {
    return {
      ...state,
      flags: { ...state.flags, [flag]: value },
    };
  },

  // 检查flag
  getFlag(state: GameState, flag: string): boolean {
    return state.flags[flag] ?? false;
  },

  // 执行选择，应用所有effects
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

  // 推进到下一句对话
  nextLine(state: GameState, scene: Scene): GameState {
    const nextIndex = state.currentLineIndex + 1;

    // 还有对话没播完
    if (nextIndex < scene.lines.length) {
      return { ...state, currentLineIndex: nextIndex };
    }

    // 对话播完了，如果有choices就等玩家选择，不自动跳转
    if (scene.choices && scene.choices.length > 0) {
      return state;
    }

    // 没有choices，跳转到next场景
    if (scene.next) {
      return {
        ...state,
        currentSceneId: scene.next,
        currentLineIndex: 0,
      };
    }

    return state;
  },

  // 玩家做出选择后跳转场景
  makeChoice(state: GameState, choice: Choice): GameState {
    let next = GameEngine.applyChoice(state, choice);
    next = {
      ...next,
      currentSceneId: choice.next,
      currentLineIndex: 0,
    };
    return next;
  },

  // 判断对话是否播完且有选项等待选择
  isWaitingForChoice(state: GameState, scene: Scene): boolean {
    const linesFinished = state.currentLineIndex >= scene.lines.length - 1;
    return linesFinished && !!scene.choices && scene.choices.length > 0;
  },

  // 推进到下一天
  nextDay(state: GameState, firstSceneOfNextDay: string): GameState {
    return {
      ...state,
      currentDay: state.currentDay + 1,
      currentSceneId: firstSceneOfNextDay,
      currentLineIndex: 0,
    };
  },

  // 结局判断
  determineEnding(state: GameState): string {
    const { affinity, selfValue } = state;

    const zheFuHigh = affinity.zheFu >= 60;
    const shenYanHigh = affinity.shenYan >= 60;
    const selfHigh = selfValue >= 60;
    const selfLow = selfValue <= 20;

    // 所有人好感度都高但自我值极低 → 全员好友但失去自我
    const allHigh = Object.entries(affinity)
      .filter(([id]) => id !== 'narrator')
      .every(([, val]) => val >= 50);

    if (allHigh && selfLow) {
      return 'ending_all_friends_lost_self';
    }

    // 最佳结局：核心角色好感度高，自我值保持
    if (zheFuHigh && shenYanHigh && selfHigh) {
      return 'ending_best';
    }

    // 孤独结局：自我值高但所有人好感度低
    const allLow = Object.entries(affinity)
      .filter(([id]) => id !== 'narrator')
      .every(([, val]) => val <= 20);

    if (allLow && selfHigh) {
      return 'ending_lonely';
    }

    // 普通结局
    return 'ending_normal';
  },

  // 用玩家名字替换对话文本里的占位符
  replaceName(text: string, playerName: string): string {
    return text.replace(/\{player\}/g, playerName);
  },
};