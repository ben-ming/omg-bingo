// src/components/MinigameHost.tsx
//
// ============================================================
// 【小游戏宿主】
// 负责：
//   - 读取当前小游戏配置（名字/目标积分/扣分/速度/下一场）→ 加载对应谱面文件
//   - 根据名字找到对应的小游戏组件并挂载（叠在剧本界面上，剧本 UI 完整保留）
//   - 小游戏达标 → 回调 onCompleted(nextScene) 通知 App：
//       App 会把聊天框变成「▶ 点击继续」，玩家点击聊天框后才跳回剧本下一场
//
// 新增一个小游戏：
//   1. 在 src/data/scripts/ 放谱面文件（第一行：小游戏：名字）
//   2. 在下面的 MINIGAME_COMPONENTS 注册组件：'名字前缀': 组件
//      （剧本用（小游戏：名字：目标：扣分：速度：下一场）调用，名字以注册前缀开头即命中）
// ============================================================

import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { loadMinigame } from '../data/minigameLoader';
import type { MinigameDef, MinigameCall, MinigameRuntime } from '../types/game';
import SquatRhythmGame from './minigames/SquatRhythmGame';
import MultiTrackRhythmGame from './minigames/MultiTrackRhythmGame';

// ⭐ 小游戏注册表：名字（或前缀）→ 组件
// 谱面名字以该前缀开头即可命中（如 蹲起音游 → SquatRhythmGame）
const MINIGAME_COMPONENTS: Record<
  string,
  ComponentType<{
    def: MinigameDef;
    targetScore: number;
    penalty: number;
    speed: number;
    nextScene: string;
    onCompleted: (nextScene: string) => void;
    initialProgress?: MinigameRuntime | null;
    onProgress?: (progress: Partial<MinigameRuntime>) => void;
  }>
> = {
  '蹲起音游': SquatRhythmGame,
  '多轨音游': MultiTrackRhythmGame,
};

// ⚠️ 小游戏宿主是纯展示组件：所有状态由 App 通过 props 传入，
//    绝不在这里调用 useGameStore()（否则会拿到一份独立空状态 → 白屏）
interface MinigameHostProps {
  currentMinigame: MinigameCall | null;
  onCompleted: (nextScene: string) => void; // 达标通知（不跳转，等玩家点聊天框）
  onReturnToTitle: () => void;              // 逃生出口：找不到谱面/组件时返回标题
  initialProgress?: MinigameRuntime | null; // 读档恢复：上次小游戏的实时进度
  onProgress?: (progress: Partial<MinigameRuntime>) => void; // 进度回写（存档用）
}

export default function MinigameHost({ currentMinigame, onCompleted, onReturnToTitle, initialProgress, onProgress }: MinigameHostProps) {
  const [def, setDef] = useState<MinigameDef | null>(null);

  useEffect(() => {
    if (currentMinigame) setDef(loadMinigame(currentMinigame.name));
  }, [currentMinigame]);

  if (!currentMinigame) return null;

  // 找不到谱面文件：给逃生出口，避免卡死
  if (!def) {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', background: 'rgba(8,20,45,0.4)', color: '#fff' }}>
        <div style={{ fontSize: '18px' }}>找不到小游戏「{currentMinigame.name}」的谱面文件</div>
        <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)' }}>
          请确认 src/data/scripts/ 下有对应文件（第一行：小游戏：{currentMinigame.name}）
        </div>
        <button
          onClick={onReturnToTitle}
          style={{ padding: '8px 22px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.12)', color: '#fff', cursor: 'pointer', fontSize: '14px' }}
        >
          返回标题
        </button>
      </div>
    );
  }

  const compKey = Object.keys(MINIGAME_COMPONENTS).find((k) => currentMinigame.name.startsWith(k));
  const GameComp = compKey ? MINIGAME_COMPONENTS[compKey] : undefined;

  // 有谱面但没注册组件：同样给逃生出口
  if (!GameComp) {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', background: 'rgba(8,20,45,0.4)', color: '#fff' }}>
        <div style={{ fontSize: '18px' }}>小游戏「{currentMinigame.name}」未注册组件</div>
        <button
          onClick={onReturnToTitle}
          style={{ padding: '8px 22px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.12)', color: '#fff', cursor: 'pointer', fontSize: '14px' }}
        >
          返回标题
        </button>
      </div>
    );
  }

  // 达标后跳转的出口场景：优先调用行传入的「下一场」，没有才用谱面里的兜底
  const nextScene = currentMinigame.nextScene || def.nextScene;

  return (
    <GameComp
      def={def}
      targetScore={currentMinigame.targetScore}
      penalty={currentMinigame.penalty}
      speed={currentMinigame.speed}
      nextScene={nextScene}
      onCompleted={onCompleted}
      initialProgress={initialProgress}
      onProgress={onProgress}
    />
  );
}
