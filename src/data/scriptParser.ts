// src/data/scriptParser.ts
//
// ============================================================
// 【剧本解析器】
// 把你写的 .txt 剧本（全中文格式）翻译成游戏能读的数据。
//
// 剧本格式长这样（给写剧情的人看）：
//   场景：第一天_我的场景      ← 场景开始（名字带天数，避免重复）
//   背景：学校门口             ← 换背景（可不写）
//   旁白：这里是旁白。          ← 旁白
//   内心：这里是心里话。         ← 内心独白
//   范同(开心)：你来啦！        ← 角色说话（中文名 + 中文表情）
//   选择：                     ← 选项开始
//   - 选项文字 → 第一天_另一场景 [好感度:范同:5] [自我值:2]
//   下一场：第一天_另一个场景    ← 没有选项时自动跳转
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
//   场景：xxx [好感度:角色名:5] [自我值:2]
//   只要进入这个场景就自动生效（无需玩家选择）

// 中文人名 → 角色ID（自动从 config.ts 生成，加新角色后这里也会自动认识）
const NAME_TO_ID: Record<string, CharacterId> = {
  旁白: 'narrator',
  内心: 'inner',
};
for (const [id, c] of Object.entries(CHARACTERS_CONFIG)) {
  NAME_TO_ID[c.name] = id as CharacterId;
}

// 中文表情 → 表情代码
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
  // 兼容旧格式：把 ==== 场景ID ==== 统一改成 场景：场景ID
  const normalized = text.replace(/^====\s+(\S+)\s+====$/gm, '场景：$1');

  const scenes: Scene[] = [];
  // 按「场景：名字」这一行分割
  // blocks 结构：[前置内容, 场景名, 场景内容, 场景名, 场景内容, ...]
  const blocks = normalized.split(/^场景[：:]\s*(.+)$/m);

  for (let i = 1; i < blocks.length; i += 2) {
    const sceneIdWithEffects = blocks[i].trim();
    // 从场景行里解析出「进入场景自动生效的属性效果」
    // 支持写法：场景：第一天_开始 [好感度:范同:5] [自我值:2]
    const { id: sceneId, entryEffects } = parseSceneIdAndEffects(sceneIdWithEffects);
    const sceneContent = blocks[i + 1] ?? '';
    const scene = parseSceneBlock(sceneId, sceneContent, entryEffects);
    if (scene) scenes.push(scene);
  }

  return scenes;
}

// 解析场景行，提取「场景名」和「进入即生效的属性效果」
// 格式：场景：场景名 [好感度:角色名:5] [自我值:2]
function parseSceneIdAndEffects(line: string): { id: string; entryEffects?: ChoiceEffect[] } {
  // 场景名取最前面的非空字符，遇到空格或 [ 就停（避免把 [效果] 算进场景名）
  const idMatch = line.match(/^[^\s\[]+/);
  if (!idMatch) return { id: line.trim() };
  const id = idMatch[0].trim();

  const effects: ChoiceEffect[] = [];
  // 好感度效果：[好感度:角色名:5] 或 [好感度:角色名+5]
  const affinityMatches = line.matchAll(/\[好感度[：:]([^：:\]]+)[：:+]([-+]?\d+)\]/g);
  for (const m of affinityMatches) {
    const target = NAME_TO_ID[m[1].trim()];
    if (target) effects.push({ type: 'affinity', target, value: parseInt(m[2]) });
  }
  // 自我值效果：[自我值:5] 或 [自我值+5] 或 [自我值:-3]
  const selfMatch = line.matchAll(/\[自我值[：:]([-+]?\d+)\]/g);
  for (const m of selfMatch) {
    effects.push({ type: 'self', value: parseInt(m[1]) });
  }

  const entryEffects = effects.length > 0 ? effects : undefined;
  return { id, entryEffects };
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
  let nextScene: string | undefined;
  let currentBackground: string | undefined;
  let inChoiceBlock = false;

  for (const line of lines) {
    // 背景切换：「背景：xxx」
    if (line.startsWith('背景：') || line.startsWith('背景:')) {
      currentBackground = line.replace(/^背景[：:]/, '').trim();
      continue;
    }

    // 下一场：「下一场：场景名」
    if (line.startsWith('下一场：') || line.startsWith('下一场:')) {
      nextScene = line.replace(/^下一场[：:]/, '').trim();
      inChoiceBlock = false;
      continue;
    }

    // 选择块开始
    if (line.startsWith('选择：') || line.startsWith('选择:')) {
      inChoiceBlock = true;
      continue;
    }

    // 选项行：「- 文字 → 场景名 [好感度:角色名:数值] [自我值:数值]」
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
    if (line.startsWith('旁白：') || line.startsWith('旁白:')) {
      const text = line.replace(/^旁白[：:]/, '').trim();
      const dialogLine: DialogLine = { character: 'narrator', text };
      if (currentBackground) {
        dialogLine.background = currentBackground;
        currentBackground = undefined; // 背景只附加一次
      }
      dialogLines.push(dialogLine);
      continue;
    }

    // 内心独白：「内心：文字」
    if (line.startsWith('内心：') || line.startsWith('内心:')) {
      const text = line.replace(/^内心[：:]/, '').trim();
      dialogLines.push({ character: 'inner', text });
      continue;
    }

    // 角色对话：「角色名(表情)：文字」或「角色名：文字」（名字和表情都用中文）
    const charMatch = line.match(/^([^（(]+?)(?:[（(]([^）)]+)[）)])?[：:](.+)$/);
    if (charMatch) {
      const name = charMatch[1].trim();
      const exprCN = (charMatch[2] ?? '').trim();
      const characterId = NAME_TO_ID[name];
      const expression = exprCN ? (EXPRESSION_CN[exprCN] ?? 'normal') : 'normal';
      const text = charMatch[3].trim();
      if (characterId) {
        const dialogLine: DialogLine = { character: characterId, text, expression };
        if (currentBackground) {
          dialogLine.background = currentBackground;
          currentBackground = undefined;
        }
        dialogLines.push(dialogLine);
      }
    }
  }

  if (dialogLines.length === 0) return null;

  const scene: Scene = { id, lines: dialogLines };
  if (choices.length > 0) scene.choices = choices;
  if (nextScene) scene.next = nextScene;
  if (entryEffects) scene.entryEffects = entryEffects; // 进入场景自动生效的效果

  return scene;
}

// 解析单条选项行
// 格式：- 选项文字 → 场景名 [好感度:角色名:数值] [自我值:数值]
function parseChoiceLine(line: string): Choice | null {
  // 去掉开头的 -
  const content = line.replace(/^-\s*/, '');

  // 分割选项文字和跳转目标（用 → 或 ->）
  const arrowMatch = content.match(/^(.+?)\s*[→>]\s*(\S+)(.*)/);
  if (!arrowMatch) return null;

  const text = arrowMatch[1].trim();
  const next = arrowMatch[2].trim();
  const effectsPart = arrowMatch[3] ?? '';
  const effects: ChoiceEffect[] = [];

  // 解析好感度效果：两种格式都支持
  //   [好感度:角色名:5]   ← 冒号分隔
  //   [好感度:角色名+5]   ← 加号分隔（更自然）
  const affinityMatches = effectsPart.matchAll(/\[好感度[：:]([^：:\]]+)[：:+]([-+]?\d+)\]/g);
  for (const m of affinityMatches) {
    const target = NAME_TO_ID[m[1].trim()];
    if (target) effects.push({ type: 'affinity', target, value: parseInt(m[2]) });
  }

  // 解析自我值效果：两种格式
  //   [自我值:5] 或 [自我值+5] 或 [自我值:-3]
  const selfMatch = effectsPart.match(/\[自我值[：:]([-+]?\d+)\]/g);
  if (selfMatch) {
    for (const sm of selfMatch) {
      const val = sm.match(/[：:]?([-+]?\d+)\]/);
      if (val) effects.push({ type: 'self', value: parseInt(val[1]) });
    }
  }

  const choice: Choice = { text, next };
  if (effects.length > 0) choice.effects = effects;

  return choice;
}
