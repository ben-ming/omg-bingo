// src/store/gameStore.ts
//
// ============================================================
// 【游戏状态中心】
// 整个游戏所有状态的唯一来源（用 React Hook useGameStore 管理）。
// 负责：
//   - 记录当前阶段（标题/输名/进行中/选择/存档/读档/结局/开发者）
//   - 保存所有游戏数据（好感度、自我值、当前场景、玩家名等）
//   - 注册所有场景（registerScenes），供剧情查询
//   - 提供各种操作：新游戏、推进对话、做选择、存档、读档、
//     替换玩家名、返回标题等
//   - ⭐【进入场景自动增减属性】在这里实现：每当跳进一个新场景，
//     自动应用该场景的"入场效果"（entryEffects），无需玩家选择。
//
// ⛔ 通常不需要改这个文件（除非你想改游戏流程逻辑）。
// ✅ 加新剧情 → 把 .txt 剧本丢进 src/data/scripts/ 即可，这里会自动注册
// ✅ 改数值逻辑/结局 → src/engine/GameEngine.ts
// ============================================================
import { useState, useCallback } from 'react';
import type { GameState, Scene, Choice, MinigameCall, MinigameRuntime } from '../types/game';
import { GameEngine, createInitialState } from '../engine/GameEngine';
import { SaveManager } from '../engine/SaveManager';

// 游戏阶段
export type GamePhase =
  | 'title'        // 标题页
  | 'nameInput'    // 输入玩家名字
  | 'playing'      // 游戏进行中
  | 'choice'       // 等待玩家选择
  | 'saving'       // 存档界面
  | 'loading'      // 读档界面
  | 'ending'       // 结局界面
  | 'developer'    // 开发者板块
  | 'minigame';    // 小游戏进行中

// 场景注册表，所有场景都在这里注册
const sceneRegistry: Record<string, Scene> = {};

export function registerScene(scene: Scene): void {
  sceneRegistry[scene.id] = scene;
}

export function registerScenes(scenes: Scene[]): void {
  scenes.forEach(registerScene);
}

export function getScene(id: string): Scene | null {
  return sceneRegistry[id] ?? null;
}

// 核心游戏状态hook
export function useGameStore() {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentEnding, setCurrentEnding] = useState<string>('');
  const [saveMessage, setSaveMessage] = useState<string>('');
  const [currentMinigame, setCurrentMinigame] = useState<MinigameCall | null>(null); // 当前小游戏配置

  // ✅⭐ 进入场景自动增减属性：
  // 把要进入的场景的入口效果（entryEffects）应用一次。
  // 只有真正"刚进入这个场景"时才应用（场景切换时），避免重复累加。
  const enterSceneWithEffects = useCallback((state: GameState): GameState => {
    const scene = getScene(state.currentSceneId);
    if (!scene) return state;
    return GameEngine.applySceneEntryEffects(state, scene);
  }, []);

  // 新游戏
  const startNewGame = useCallback((playerName: string) => {
    const initial = createInitialState(playerName);
    // 开场场景也允许带入场效果
    const withEffects = enterSceneWithEffects(initial);
    setGameState(withEffects);
    setPhase('playing');
  }, [enterSceneWithEffects]);

  // 获取当前场景
  const getCurrentScene = useCallback((): Scene | null => {
    if (!gameState) return null;
    return getScene(gameState.currentSceneId);
  }, [gameState]);

  // 获取当前对话行
  const getCurrentLine = useCallback(() => {
    if (!gameState) return null;
    const scene = getCurrentScene();
    if (!scene) return null;
    return scene.lines[gameState.currentLineIndex] ?? null;
  }, [gameState, getCurrentScene]);

  // 点击推进对话
  // ⭐ 支持两类特殊行：
  //   - 独立效果行（（自我值+1）（饱食度-30）等）：应用效果后自动继续推进，不显示对话框
  //   - 小游戏行（（小游戏：名字：目标：扣分））：停下并进入小游戏
  const advance = useCallback(() => {
    if (!gameState) return;
    const scene = getCurrentScene();
    if (!scene) return;

    // 如果在等待选择就不推进
    if (GameEngine.isWaitingForChoice(gameState, scene)) {
      setPhase('choice');
      return;
    }

    let next = GameEngine.nextLine(gameState, scene);

    // ⭐ 场景切换时应用新场景的"入场自动增减属性"：
    // 只有当 currentSceneId 变化了（刚跳进一个新场景）才应用一次，
    // 这样同一个场景里的多次点击推进不会重复加减数值。
    const sceneSwitched = next.currentSceneId !== gameState.currentSceneId;
    next = sceneSwitched ? enterSceneWithEffects(next) : next;

    // ⭐ 跳过「纯效果行」：应用效果并自动继续推进到下一行（不显示空白对话框）
    // 小游戏行（（小游戏：…））和正常对话行是停靠点，不跳过
    let guard = 0;
    while (guard++ < 300) {
      const cs = getScene(next.currentSceneId);
      const cl = cs ? cs.lines[next.currentLineIndex] : undefined;
      if (!cs || !cl) break;        // 行尾或场景缺失
      if (cl.minigame) break;       // 小游戏触发行：停下进入小游戏
      if (cl.text) break;           // 正常对话行：停下显示
      if (cl.lineEffects && cl.lineEffects.length > 0) {
        next = GameEngine.applyChoice(next, { text: '', next: '', effects: cl.lineEffects });
      }
      const advanced = GameEngine.nextLine(next, cs);
      const switched = advanced.currentSceneId !== next.currentSceneId;
      next = switched ? enterSceneWithEffects(advanced) : advanced;
    }

    const curScene = getScene(next.currentSceneId);
    const curLine = curScene ? curScene.lines[next.currentLineIndex] : undefined;

    // ⭐ 小游戏触发行：进入小游戏模式（结束后由 finishMinigame 跳回剧本）
    if (curLine?.minigame) {
      const withMini: GameState = {
        ...next,
        minigame: {
          call: curLine.minigame,
          started: false, // 首次进入还没开始玩 → 显示教程；点「开始训练」后置 true
          score: 0,
          noteYRatio: 0,
          dir: 1,
          finished: false,
          completed: false,
        },
      };
      setGameState(withMini);
      setCurrentMinigame(curLine.minigame);
      setPhase('minigame');
      // ⭐ 进入小游戏也自动存档：读档后能回到小游戏继续（不会跳过）
      const dayLabel = `第${withMini.currentDay}天`;
      SaveManager.autoSave(withMini, dayLabel);
      return;
    }

    // 推进后检查是否需要显示选项
    if (curScene && GameEngine.isWaitingForChoice(next, curScene)) {
      setGameState(next);
      setPhase('choice');
      return;
    }

    // 检查是否到达结局场景
    if (next.currentSceneId.startsWith('ending_')) {
      const ending = GameEngine.determineEnding(next);
      setCurrentEnding(ending);
      setGameState(next);
      setPhase('ending');
      return;
    }

    setGameState(next);
    setPhase('playing');

    // 自动存档
    const dayLabel = `第${next.currentDay}天`;
    SaveManager.autoSave(next, dayLabel);
  }, [gameState, getCurrentScene, enterSceneWithEffects]);

  // 玩家做出选择
  const makeChoice = useCallback(
    (choice: Choice) => {
      if (!gameState) return;
      // 先应用选项本身的效果（选择后的好感度/自我值加减）
      let next = GameEngine.makeChoice(gameState, choice);
      // ⭐ 再应用跳转目标场景的"入场自动增减属性"
      next = enterSceneWithEffects(next);

      // 检查是否到达结局
      if (next.currentSceneId.startsWith('ending_')) {
        const ending = GameEngine.determineEnding(next);
        setCurrentEnding(ending);
        setGameState(next);
        setPhase('ending');
        return;
      }

      setGameState(next);
      setPhase('playing');

      // 自动存档
      const dayLabel = `第${next.currentDay}天`;
      SaveManager.autoSave(next, dayLabel);
    },
    [gameState, enterSceneWithEffects]
  );

  // ⭐ 小游戏结束：跳转到小游戏文件「下一场：」指定的场景，继续剧情
  const finishMinigame = useCallback(
    (nextSceneId: string) => {
      if (!gameState) return;
      let next: GameState = { ...gameState, currentSceneId: nextSceneId, currentLineIndex: 0, minigame: null };
      next = enterSceneWithEffects(next);
      setCurrentMinigame(null);
      // 万一小游戏出口是结局场景
      if (next.currentSceneId.startsWith('ending_')) {
        const ending = GameEngine.determineEnding(next);
        setCurrentEnding(ending);
        setGameState(next);
        setPhase('ending');
        return;
      }
      setGameState(next);
      setPhase('playing');
      const dayLabel = `第${next.currentDay}天`;
      SaveManager.autoSave(next, dayLabel);
    },
    [gameState, enterSceneWithEffects]
  );

  // ⭐ 小游戏进行中：把当前进度写回游戏状态（存档会带上它，读档后从小游戏继续，不会跳过）
  const updateMinigameProgress = useCallback((progress: Partial<MinigameRuntime>) => {
    setGameState((prev) => {
      if (!prev || !prev.minigame) return prev;
      return { ...prev, minigame: { ...prev.minigame, ...progress } };
    });
  }, []);

  // 手动存档
  const saveGame = useCallback(
    (slot: number) => {
      if (!gameState) return;
      const dayLabel = `第${gameState.currentDay}天`;
      const success = SaveManager.save(slot, gameState, dayLabel);
      setSaveMessage(success ? '存档成功' : '存档失败');
      setTimeout(() => setSaveMessage(''), 2000);
    },
    [gameState]
  );

  // 读档
  const loadGame = useCallback((slot: number) => {
    const save = SaveManager.load(slot);
    if (!save) {
      setSaveMessage('读档失败，存档可能已损坏');
      setTimeout(() => setSaveMessage(''), 2000);
      return;
    }
    setGameState(save.state);
    if (save.state.minigame) {
      // ⭐ 存档是在小游戏里存的：读档后回到小游戏继续（不会跳过）
      setCurrentMinigame(save.state.minigame.call);
      setPhase('minigame');
    } else {
      setPhase('playing');
    }
    setSaveMessage('读档成功');
    setTimeout(() => setSaveMessage(''), 2000);
  }, []);

  // 读取自动存档
  const loadAutoSave = useCallback(() => {
    const save = SaveManager.loadAutoSave();
    if (!save) return false;
    setGameState(save.state);
    if (save.state.minigame) {
      // ⭐ 自动存档若在小游戏里，读档后回到小游戏继续
      setCurrentMinigame(save.state.minigame.call);
      setPhase('minigame');
    } else {
      setPhase('playing');
    }
    return true;
  }, []);

  // 获取所有存档槽信息
  const getSaveSlots = useCallback(() => {
    return SaveManager.getAllSlots();
  }, []);

  // 替换对话中的玩家名字
  const replacePlayerName = useCallback(
    (text: string) => {
      if (!gameState) return text;
      return GameEngine.replaceName(text, gameState.playerName);
    },
    [gameState]
  );

  // 返回标题
  const returnToTitle = useCallback(() => {
    setPhase('title');
    setGameState(null);
    setCurrentEnding('');
    setCurrentMinigame(null);
  }, []);

  return {
    phase,
    setPhase,
    gameState,
    currentEnding,
    saveMessage,
    startNewGame,
    getCurrentScene,
    getCurrentLine,
    advance,
    makeChoice,
    saveGame,
    loadGame,
    loadAutoSave,
    getSaveSlots,
    replacePlayerName,
    returnToTitle,
    currentMinigame,
    finishMinigame,
    updateMinigameProgress,
  };
}