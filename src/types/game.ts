// src/types/game.ts
//
// ============================================================
// 【游戏数据类型的说明书】
// 本文件只定义"类型"（TypeScript 里的 interface / type），
// 相当于给游戏里的每一样东西画好"长什么样"的模板，不写具体逻辑。
// 包含：
//   - CharacterId   ：有哪些角色（英文ID）
//   - Character     ：一个角色的信息（ID/名字/颜色）
//   - Expression    ：角色的表情（正常/开心/难过/生气/惊讶/害羞）
//   - DialogLine    ：一句对话
//   - Choice        ：一个选项（选了会跳到哪、加多少属性）
//   - ChoiceEffect  ：一个"效果"（加好感度 / 加自我值）
//   - Scene         ：一个场景（含台词/选项/下一场/⭐入场效果）
//   - GameState     ：一局游戏的完整状态（存档就存这个）
//   - SaveData      ：存档的数据结构
//
// ⛔ 通常不需要改这个文件。
// ✅ 想加新角色 → 改 src/config.ts，并在这里的 CharacterId 里加一个
// ✅ 想加新效果类型 → 在这里的 ChoiceEffect.type 加一个
// ============================================================
// 游戏核心类型定义

// 角色ID
export type CharacterId =
  | 'fanTong'
  | 'zheFu'
  | 'luJing'
  | 'shenYan'
  | 'qinZi'
  | 'zhouXiao'
  | 'wangYi'
  | 'player'          // 玩家（你）
  | 'englishTeacher'   // 英语老师
  | 'headTeacher'      // 班主任（与英语老师好感度同步）
  | 'mathTeacher'      // 数学老师
  | 'chineseTeacher'   // 语文老师
  | 'narrator'
  | 'inner';

// 角色信息
export interface Character {
  id: CharacterId;
  name: string;
  color: string; // 对话框名字颜色
}

// 立绘表情
export type Expression = 'normal' | 'happy' | 'sad' | 'angry' | 'surprised' | 'shy';

// 单条对话
export interface DialogLine {
  character: CharacterId;
  text: string;
  expression?: Expression;
  background?: string; // 背景图文件名，不填则沿用上一个
  displayName?: string; // 如果填了，对话框显示这个名字而不是角色真名（用于 ??? 语法）
}

// 选项
export interface Choice {
  text: string;
  next: string; // 跳转到哪个场景ID
  effects?: ChoiceEffect[]; // 选择后的影响
}

// 选择的影响
export interface ChoiceEffect {
  type: 'affinity' | 'self'; // affinity=好感度 self=自我值
  target?: CharacterId;
  value: number; // 正负都可以
}

// 条件分支
export interface ConditionBranch {
  condition: string; // 条件表达式，如 "好感度:范同>5" 或 "自我值>30" 或 "flag:已帮助范同"
  sceneId: string;   // 条件满足时跳转的场景
}

// 场景（一段剧情）
export interface Scene {
  id: string;
  lines: DialogLine[];
  choices?: Choice[]; // 有choices就显示选项，没有就自动进入next
  next?: string; // 无选项时直接跳转
  entryEffects?: ChoiceEffect[]; // ⭐【进入场景时自动生效的属性效果】
  // 写法：只要角色（无论怎么）进入这个场景，就自动增减属性，不需要玩家做选择。
  // 用法：在剧本里写 场景：xxx [好感度:角色名:5] [自我值:2] 就会自动生成。
  conditions?: ConditionBranch[]; // 如果（多）否则条件分支
  defaultNext?: string; // 如果（多）否则里的「否则」默认跳转
}

// 游戏状态
export interface GameState {
  playerName: string;
  currentDay: number;
  currentSceneId: string;
  currentLineIndex: number;
  affinity: Record<CharacterId, number>; // 各角色好感度
  selfValue: number; // 自我值，影响结局
  flags: Record<string, boolean>; // 剧情开关，记录做过的选择
  unlockedEndings: string[]; // 已解锁的结局
}

// 存档
export interface SaveData {
  state: GameState;
  savedAt: string;
  dayLabel: string;
  customName?: string; // 玩家自定义存档名
}