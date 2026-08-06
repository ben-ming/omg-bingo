// src/data/scriptParser.ts
//
// ============================================================
// 【剧本解析器 · 严格语法】
// 把你写的 .txt 剧本（全中文格式）翻译成游戏能读的数据。
//
// 剧本格式长这样（给写剧情的人看）：
//   场景：第一天_我的场景      ← 场景开始（名字带天数，避免重复）
//   背景：学校门口             ← 换背景（可不写）
//   旁白：这里是旁白。          ← 旁白
//   OS：这里是心里话。          ← 内心独白
//   范同（开心）：你来啦！      ← 角色说话（中文名 + 中文表情）
//   选择：                     ← 选项开始
//   - 选项文字 → 第一天_另一场景（范同：好感度+5）（自我值：+2）
//   下一场：第一天_另一个场景    ← 没有选项时自动跳转
//   如果（范同：好感度>5）：第一天_友好分支   ← 条件分支（多条件）
//   如果（自我值>30）：第一天_高自我分支
//   否则：第一天_普通分支        ← 所有条件都不满足时跳转
//
// 【严格语法规则】
//   只认一种写法，写错不会自动纠正：
//   - 冒号：一律中文「：」
//   - 括号：一律中文「（）」（角色表情、如果、效果都用）
//   - 箭头：一律「→」
//   - 选项开头：一律「-」
//   - 场景标记：一律「场景：」
//   - 内心：一律「OS：」
//   - 表情：只认 平常/开心/难过/生气/惊讶/害羞
//   - 效果：一律「（角色名：好感度±N）」「（自我值：±N）」
//   - 空格：箭头、效果括号前后可加可不加（「→ 场景名（效果）」或「→场景名（效果）」都认）
//   - 隐藏名字：括号里一律「？？？」（不认英文 ???）
//
// 【??? 语法】
//   角色名（？？？）：文字   → 对话框里显示为「？？？」，但实际是角色名说话
//   例：神秘人（？？？）：你会知道的……   → 名字显示？？？，好感度算神秘人
//
// 你不需要改这个文件，只管写 txt 剧本就好。
// ============================================================

import type {
  Scene,
  DialogLine,
  Choice,
  ChoiceEffect,
  CharacterId,
  Expression,
} from '../types/game';
import { CHARACTERS_CONFIG } from '../config';

// ⭐ 场景入口效果：支持在场景行直接写属性增减
//   场景：xxx（范同：好感度+5）（自我值：+2）
//   只要进入这个场景就自动生效（无需玩家选择）

// 中文人名 → 角色ID（自动从 config.ts 生成，加新角色后这里也会自动认识）
const NAME_TO_ID: Record<string, CharacterId> = {
  旁白: 'narrator',
  OS: 'inner',
  你: 'player',
  我: 'player',
  玩家: 'player',
};
for (const [id, c] of Object.entries(CHARACTERS_CONFIG)) {
  NAME_TO_ID[c.name] = id as CharacterId;
}

// 中文表情 → 表情代码（只认 6 种标准表情）
const EXPRESSION_CN: Record<string, Expression> = {
  平常: 'normal',
  开心: 'happy',
  难过: 'sad',
  生气: 'angry',
  惊讶: 'surprised',
  害羞: 'shy',
};

// 解析整个剧本文本，返回场景数组
export function parseScript(text: string): Scene[] {
  const scenes: Scene[] = [];
  // 按「场景：名字」这一行分割
  const blocks = text.split(/^场景：\s*(.+)$/m);

  for (let i = 1; i < blocks.length; i += 2) {
    const sceneIdWithEffects = blocks[i].trim();
    const { id: sceneId, entryEffects } = parseSceneIdAndEffects(sceneIdWithEffects);
    const sceneContent = blocks[i + 1] ?? '';
    const scene = parseSceneBlock(sceneId, sceneContent, entryEffects);
    if (scene) scenes.push(scene);
  }

  return scenes;
}

// 解析场景行，提取「场景名」和「进入即生效的属性效果」
// 格式：场景：场景名（角色名：好感度+5）（自我值：+2）
function parseSceneIdAndEffects(line: string): { id: string; entryEffects?: ChoiceEffect[] } {
  // ⭐ ID 在「（」处截止，后面的括号一律视为进入即生效的效果变化
  //   无论效果括号前有没有空格都适用：
  //   场景：第一天_x（范同：好感度+5）   → ID=第一天_x
  //   场景：第一天_x （范同：好感度+5）  → ID=第一天_x（前导空格被吸收）
  const idMatch = line.match(/^([^（]+?)(?:\s*（|$)/);
  const id = idMatch ? idMatch[1].trim() : line.trim();

  const effects: ChoiceEffect[] = [];
  // 好感度效果：（角色名：好感度±N）
  const affinityMatches = line.matchAll(/（([^（）：\d]+?)：好感度([-+]?\d+)）/g);
  for (const m of affinityMatches) {
    const target = NAME_TO_ID[m[1].trim()];
    if (target) effects.push({ type: 'affinity', target, value: parseInt(m[2]) });
  }
  // 自我值效果：（自我值：±N）
  const selfMatch = line.matchAll(/（自我值：([-+]?\d+)）/g);
  for (const m of selfMatch) {
    effects.push({ type: 'self', value: parseInt(m[1]) });
  }

  const entryEffects = effects.length > 0 ? effects : undefined;
  return { id: id || line.trim(), entryEffects };
}

// 解析单个场景块
function parseSceneBlock(
  id: string,
  content: string,
  entryEffects?: ChoiceEffect[]
): Scene | null {
  const lines = content
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  const dialogLines: DialogLine[] = [];
  const choices: Choice[] = [];
  const conditions: { condition: string; sceneId: string }[] = [];
  let nextScene: string | undefined;
  let defaultNext: string | undefined;
  let currentBackground: string | undefined;
  let inChoiceBlock = false;

  for (const line of lines) {
    // 背景切换：「背景：xxx」
    if (line.startsWith('背景：')) {
      currentBackground = line.replace(/^背景：/, '').trim();
      continue;
    }

    // 下一场：「下一场：场景名」
    if (line.startsWith('下一场：')) {
      nextScene = line.replace(/^下一场：/, '').trim();
      inChoiceBlock = false;
      continue;
    }

    // ⭐ 如果（多）否则条件分支
    // 如果（条件）：场景名
    if (line.startsWith('如果（')) {
      const condMatch = line.match(/^如果（\s*(.+?)\s*）：\s*(.+)$/);
      if (condMatch) {
        const condition = condMatch[1].trim();
        const targetScene = condMatch[2].trim();
        conditions.push({ condition, sceneId: targetScene });
        continue;
      }
    }
    // 否则：场景名
    if (line.startsWith('否则：')) {
      const elseMatch = line.replace(/^否则：/, '').trim();
      if (elseMatch) {
        defaultNext = elseMatch;
      }
      continue;
    }

    // 选择块开始
    if (line.startsWith('选择：')) {
      inChoiceBlock = true;
      continue;
    }

    // 选项行：「- 文字 → 场景名（角色名：好感度±N）（自我值：±N）」
    // 严格：只支持 - 开头
    if (inChoiceBlock && line.startsWith('-')) {
      const choice = parseChoiceLine(line);
      if (choice) choices.push(choice);
      continue;
    }

    // 非选项行出现时，选项块结束
    if (inChoiceBlock && !line.startsWith('-')) {
      inChoiceBlock = false;
    }

    // 旁白：「旁白：文字」
    if (line.startsWith('旁白：')) {
      const text = line.replace(/^旁白：/, '').trim();
      const dialogLine: DialogLine = { character: 'narrator', text };
      if (currentBackground) {
        dialogLine.background = currentBackground;
        currentBackground = undefined;
      }
      dialogLines.push(dialogLine);
      continue;
    }

    // 内心独白：「OS：文字」
    if (line.startsWith('OS：') || line.startsWith('os：')) {
      const text = line.replace(/^(OS|os)：/, '').trim();
      dialogLines.push({ character: 'inner', text });
      continue;
    }

    // 角色对话：「角色名（表情）：文字」或「角色名：文字」
    // 严格：一律用中文括号、中文冒号
    // 特殊：角色名（？？？）：文字 → displayName 显示为 ？？？
    const charMatch = line.match(/^([^（]+?)(?:（([^）]+)）)?：(.+)$/);
    if (charMatch) {
      const name = charMatch[1].trim();
      const exprCN = (charMatch[2] ?? '').trim();
      const characterId = NAME_TO_ID[name];
      const expression = exprCN && exprCN !== '？？？'
        ? (EXPRESSION_CN[exprCN] ?? 'normal')
        : 'normal';
      const text = charMatch[3].trim();
      if (characterId) {
        const dialogLine: DialogLine = { character: characterId, text, expression };
        // ??? 语法：括号里是？？？时，显示名称为？？？
        if (exprCN === '？？？') {
          dialogLine.displayName = '？？？';
        }
        if (currentBackground) {
          dialogLine.background = currentBackground;
          currentBackground = undefined;
        }
        dialogLines.push(dialogLine);
      }
    }
  }

  if (dialogLines.length === 0 && conditions.length === 0) return null;

  const scene: Scene = { id, lines: dialogLines };
  if (choices.length > 0) scene.choices = choices;
  if (nextScene) scene.next = nextScene;
  if (entryEffects) scene.entryEffects = entryEffects;
  if (conditions.length > 0) scene.conditions = conditions;
  if (defaultNext) scene.defaultNext = defaultNext;

  return scene;
}

// 解析单条选项行
// 格式：- 选项文字 → 场景名（角色名：好感度±N）（自我值：±N）
function parseChoiceLine(line: string): Choice | null {
  // 去掉开头的 -
  const content = line.replace(/^-\s*/, '');

  // 分割选项文字和跳转目标（严格：只认 →）
  // ⭐ 跳转目标（场景ID）在「（」处截止，括号后的内容一律视为效果变化
  //   无论效果括号前有没有空格都适用：
  //   → 第一天_场景（范同：好感度+5）    → ID=第一天_场景
  //   → 第一天_场景 （范同：好感度+5）   → ID=第一天_场景（前导空格被吸收）
  const arrowMatch = content.match(/^(.+?)\s*→\s*([^\s（]+)(\s*（.*)?$/);
  if (!arrowMatch) return null;

  const text = arrowMatch[1].trim();
  const next = arrowMatch[2].trim();
  const effectsPart = arrowMatch[3] ? arrowMatch[3].trimStart() : '';
  const effects: ChoiceEffect[] = [];

  // 解析好感度效果：只有一种格式 「（角色名：好感度±N）」
  const affinityMatches = effectsPart.matchAll(/（([^（）：\d]+?)：好感度([-+]?\d+)）/g);
  for (const m of affinityMatches) {
    const target = NAME_TO_ID[m[1].trim()];
    if (target) effects.push({ type: 'affinity', target, value: parseInt(m[2]) });
  }

  // 解析自我值效果：只有一种格式 「（自我值：±N）」
  const selfMatch = effectsPart.matchAll(/（自我值：([-+]?\d+)）/g);
  for (const m of selfMatch) {
    effects.push({ type: 'self', value: parseInt(m[1]) });
  }

  const choice: Choice = { text, next };
  if (effects.length > 0) choice.effects = effects;

  return choice;
}
