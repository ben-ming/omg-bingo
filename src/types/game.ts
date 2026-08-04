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

// 场景（一段剧情）
export interface Scene {
  id: string;
  lines: DialogLine[];
  choices?: Choice[]; // 有choices就显示选项，没有就自动进入next
  next?: string; // 无选项时直接跳转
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