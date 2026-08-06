// src/data/minigameLoader.ts
//
// ============================================================
// 【小游戏谱面加载器】
// 小游戏文件放在 src/data/scripts/ 里（与剧本同目录），格式：
//
//   # 注释（以 # 开头）
//   小游戏：蹲起音游              ← 第一行：小游戏名字（剧本（小游戏：名字：…）用这个名字调用）
//   标题：节奏蹲起                ← 显示标题（可选，默认用名字）
//   下一场：第一天_军训_蹲起_第一轮结束  ← 兜底出口（可选；调用行传了「下一场」时优先用调用行的）
//
// ⭐ 注意：速度 / 目标分 / 扣分 都不写在谱面里，全部由剧本调用行传入：
//   （小游戏：名字：目标分：扣分：速度：下一场）
//   这样多轮可以公用同一份谱面，轮次差异只体现在调用行上。
//
// 注意：小游戏文件里不要写「场景：」行，这样它不会被剧本解析器注册成场景。
// ============================================================

import type { MinigameDef } from '../types/game';

// 自动读取 scripts 文件夹下所有 .txt（小游戏文件也在这里面）
const minigameFiles = import.meta.glob('./scripts/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

// 解析一个小游戏文件，不是小游戏文件返回 null
export function parseMinigameFile(text: string): MinigameDef | null {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  if (lines.length === 0 || !lines[0].startsWith('小游戏：')) return null;
  const name = lines[0].replace(/^小游戏：/, '').trim();

  let title = name;
  let nextScene = '';

  for (const line of lines.slice(1)) {
    if (line.startsWith('标题：')) {
      title = line.replace(/^标题：/, '').trim();
      continue;
    }
    if (line.startsWith('下一场：')) {
      nextScene = line.replace(/^下一场：/, '').trim();
      continue;
    }
  }

  // 没有兜底出口也允许加载（调用行传了下一场时，这里用不到）
  return { name, title, nextScene };
}

// 按名字加载小游戏定义（找不到返回 null）
export function loadMinigame(name: string): MinigameDef | null {
  for (const path of Object.keys(minigameFiles).sort()) {
    const def = parseMinigameFile(minigameFiles[path]);
    if (def && def.name === name) return def;
  }
  return null;
}
