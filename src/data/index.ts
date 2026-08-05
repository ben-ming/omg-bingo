// src/data/index.ts
//
// ============================================================
// 【剧情加载入口】
// 游戏自动读取 src/data/scripts/ 文件夹里所有 .txt 剧本文件，
// 然后交给翻译器（scriptParser.ts）翻译成游戏数据，装进游戏。
//
// ⛔ 你通常不需要改这个文件（也不用为每个剧本建一个加载文件了）
// ⭐ 加新剧情 → 把 .txt 剧本文件丢进 src/data/scripts/ 就自动生效
//    （贡献玩家把写好的 txt 发给你，你手动存进这个文件夹即可）
// ============================================================

import { parseScript } from './scriptParser';
import { registerScenes } from '../store/gameStore';
import type { Scene } from '../types/game';

// 自动读取 scripts 文件夹下所有 .txt 剧本（不用一个个手动登记）
const scriptFiles = import.meta.glob('./scripts/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

// 把所有剧本翻译成场景，按文件名排序后统一注册进游戏
const allScenes: Scene[] = [];
for (const path of Object.keys(scriptFiles).sort()) {
  allScenes.push(...parseScript(scriptFiles[path]));
}

registerScenes(allScenes);

export default allScenes;
