import { useState, useCallback } from 'react';
import type { GameState, Scene, Choice } from '../types/game';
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
  | 'ending';      // 结局界面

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

  // 新游戏
  const startNewGame = useCallback((playerName: string) => {
    const initial = createInitialState(playerName);
    setGameState(initial);
    setPhase('playing');
  }, []);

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
  const advance = useCallback(() => {
    if (!gameState) return;
    const scene = getCurrentScene();
    if (!scene) return;

    // 如果在等待选择就不推进
    if (GameEngine.isWaitingForChoice(gameState, scene)) {
      setPhase('choice');
      return;
    }

    const next = GameEngine.nextLine(gameState, scene);

    // 推进后检查是否需要显示选项
    const nextScene = getScene(next.currentSceneId);
    if (nextScene && GameEngine.isWaitingForChoice(next, nextScene)) {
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
  }, [gameState, getCurrentScene]);

  // 玩家做出选择
  const makeChoice = useCallback(
    (choice: Choice) => {
      if (!gameState) return;
      const next = GameEngine.makeChoice(gameState, choice);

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
    [gameState]
  );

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
    setPhase('playing');
    setSaveMessage('读档成功');
    setTimeout(() => setSaveMessage(''), 2000);
  }, []);

  // 读取自动存档
  const loadAutoSave = useCallback(() => {
    const save = SaveManager.loadAutoSave();
    if (!save) return false;
    setGameState(save.state);
    setPhase('playing');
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
  };
}