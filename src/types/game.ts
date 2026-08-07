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

// 小游戏调用配置（剧本里（小游戏：名字：目标积分：扣分数：速度：下一场）生成）
export interface MinigameCall {
  name: string;        // 小游戏名字（对应 src/data/scripts/ 里的小游戏文件第一行）
  targetScore: number; // 目标积分，积分达到即结束本轮
  penalty: number;     // 没按中扣的分（0=不扣分）
  speed: number;       // 音符移动速度（px/秒），越大越快（调用行第4个数字）
  nextScene?: string;  // 达标后跳回剧本的场景（调用行第5段；不填则用谱面文件里的「下一场：」兜底）
}

// 单条对话
export interface DialogLine {
  character: CharacterId;
  text: string;
  expression?: Expression;
  background?: string; // 背景图文件名，不填则沿用上一个
  displayName?: string; // 如果填了，对话框显示这个名字而不是角色真名（用于 ??? 语法）
  minigame?: MinigameCall;      // ⭐ 小游戏触发行（text 为空，不显示对话，推进到该行进入小游戏）
  lineEffects?: ChoiceEffect[]; // ⭐ 独立效果行（（自我值+1）等），推进到该行时自动生效、不显示对话框
}

// 选项
export interface Choice {
  text: string;
  next: string; // 跳转到哪个场景ID
  effects?: ChoiceEffect[]; // 选择后的影响
}

// 选择的影响
export interface ChoiceEffect {
  type: 'affinity' | 'self' | 'satiety' | 'hydration'; // affinity=好感度 self=自我值 satiety=饱食度 hydration=水合度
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

// ⭐ 小游戏进行中的实时进度（存进 GameState，存档/读档后从小游戏继续，不会跳过）
export interface MinigameRuntime {
  call: MinigameCall;               // 本轮小游戏的调用配置
  started: boolean;                 // 是否真正开始过（首次进入=false→显示教程；玩过的存档=true→直接回游戏）
  score: number;                    // 当前积分
  noteYRatio: number;               // 音符位置比例：0=上方判定线，1=下方判定线（读档恢复用）
  dir: 1 | -1;                      // 音符方向：1=向下（奔下方线），-1=向上（奔上方线）
  mode?: 'bounce' | 'hold';         // ⭐ 音符形态：bounce=普通反弹音符（默认），hold=长按音符（存档兼容，缺省=bounce）
  finished: boolean;                // 是否已达标（达标后等玩家点聊天框继续）
  completed: boolean;               // 达标通知是否已发出（防重复）
  resolvedNextScene?: string;       // 达标时记录实际出口场景（读档后恢复「▶ 点击继续」用）
  data?: string;                    // ⭐ 小游戏通用存档数据（JSON 字符串，如多轨音游的音符列表；
                                    //    旧存档没有该字段，读档时自动兼容忽略）
}

// 游戏状态
export interface GameState {
  playerName: string;
  currentDay: number;
  currentSceneId: string;
  currentLineIndex: number;
  affinity: Record<CharacterId, number>; // 各角色好感度
  selfValue: number; // 自我值，影响结局
  satiety: number; // 饱食度，范围 -100 ~ 100
  hydration: number; // 水合度，范围 -100 ~ 100
  flags: Record<string, boolean>; // 剧情开关，记录做过的选择
  unlockedEndings: string[]; // 已解锁的结局
  minigame?: MinigameRuntime | null; // ⭐ 小游戏进行中进度（不在小游戏时为 null/undefined）
}

// 存档
export interface SaveData {
  state: GameState;
  savedAt: string;
  dayLabel: string;
  customName?: string; // 玩家自定义存档名
}

// ⭐ 小游戏谱面定义（由 src/data/scripts/ 里的小游戏文件解析生成）
// 注意：速度 / 目标 / 扣分 / 出口 都由剧本调用行传入，谱面文件只管名字和标题
//       （同一份谱面可以被多轮调用，轮次差异全部写在调用行里）
export interface MinigameDef {
  name: string;            // 小游戏名字（文件第一行：小游戏：xxx）
  title: string;           // 显示标题（文件里：标题：xxx，默认用名字）
  nextScene: string;       // 谱面兜底出口（最后一行：下一场：xxx）；调用行传了下一场时优先用调用行的
}