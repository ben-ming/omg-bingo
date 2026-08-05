// src/utils/scriptValidator.ts
//
// ============================================================
// 【剧本语法检测器】
// 把用户粘贴的剧本文本放进去，就能检测出语法问题，
// 提供修改建议，并支持「一键套用」。
// ============================================================

import { CHARACTERS_CONFIG } from '../config';

// 中文角色名列表
const ALL_CHAR_NAMES: string[] = [];
for (const c of Object.values(CHARACTERS_CONFIG)) {
  ALL_CHAR_NAMES.push(c.name);
}

const ALL_EXPRESSIONS = ['平常', '开心', '难过', '生气', '惊讶', '害羞'];

// 一条检测结果
export interface ValidationIssue {
  line: number;          // 行号（从1开始）
  type: 'error' | 'warn';
  message: string;
  suggestion: string;     // 建议修复的文本（直接替换那行）
  fix?: string;           // 修复后的完整行内容（空代表删除该行）
}

// 检测结果
export interface ValidationResult {
  issues: ValidationIssue[];
  fixedText: string;      // 套用所有 fix 后的文本
}

// 套用所有修复，返回修正后的文本
function applyFixes(originalLines: string[], fixes: Map<number, string>): string {
  const lines = [...originalLines];
  // 从后往前删，避免行号偏移
  const deletions: number[] = [];
  for (const [lineNum, fix] of fixes) {
    if (fix === '') {
      deletions.push(lineNum);
    } else {
      lines[lineNum - 1] = fix;
    }
  }
  deletions.sort((a, b) => b - a);
  for (const d of deletions) {
    lines.splice(d - 1, 1);
  }
  return lines.join('\n');
}

// 判断一行是不是「场景：xxx」开头
function isSceneLine(line: string): boolean {
  return /^场景[：:]\s*\S/.test(line);
}

// 判断一行是不是「背景：xxx」
function isBgLine(line: string): boolean {
  return /^背景[：:]\s*\S/.test(line);
}

// 判断一行是不是「旁白：xxx」
function isNarratorLine(line: string): boolean {
  return /^旁白[：:]\s*\S/.test(line);
}

// 判断一行是不是「内心：xxx」
function isInnerLine(line: string): boolean {
  return /^内心[：:]\s*\S/.test(line);
}

// 判断一行是不是「下一场：xxx」
function isNextSceneLine(line: string): boolean {
  return /^下一场[：:]\s*\S/.test(line);
}

// 判断一行是不是选项行（- 开头）
function isChoiceItem(line: string): boolean {
  return line.startsWith('-');
}

// 判断一行是不是注释
function isComment(line: string): boolean {
  return line.startsWith('#');
}

// 判断一行是不是空行
function isEmptyLine(line: string): boolean {
  return line.trim() === '';
}

// 主检测函数
export function validateScript(text: string): ValidationResult {
  const originalLines = text.split('\n');
  const issues: ValidationIssue[] = [];
  const fixes: Map<number, string> = new Map();

  let inChoiceBlock = false;
  let sceneCount = 0;

  for (let i = 0; i < originalLines.length; i++) {
    const lineNum = i + 1;
    const raw = originalLines[i];
    const line = raw.trim();

    // 空行直接跳过（空行是正常排版，不报警）
    if (isEmptyLine(line)) continue;

    // 注释行跳过
    if (isComment(line)) continue;

    // 场景行
    if (isSceneLine(line)) {
      sceneCount++;
      inChoiceBlock = false;

      // 检出场景行里的场景名（去掉后面可能带的 [效果] 标注）
      const sceneName = line.replace(/^场景[：:]\s*/, '').trim().split(/\s+/)[0];

      // ⭐ 场景行的"入场自动增减属性"
      // 语法：场景：xxx [好感度:角色名:5] [自我值:2]
      if (/\[好感度/.test(line)) {
        const plusMatch = line.match(/\[好感度[：:]([^:\]]+)\+(\d+)\]/);
        const colonMatch = line.match(/\[好感度[：:]([^：:\]]+)[：:](\d+)\]/);
        const name = (plusMatch || colonMatch)?.[1]?.trim();
        if (name && !ALL_CHAR_NAMES.includes(name)) {
          issues.push({
            line: lineNum,
            type: 'error',
            message: `场景入场效果里的角色名「${name}」不认识，是不是打错了？`,
            suggestion: `检查角色名：${ALL_CHAR_NAMES.join('、')}`,
            fix: line,
          });
        } else if (!plusMatch && !colonMatch) {
          issues.push({
            line: lineNum,
            type: 'error',
            message: '场景入场效果的好感度写错啦。正确写法：[好感度:角色名:5] 或 [好感度:角色名+5]',
            suggestion: '改成 [好感度:角色名:数值]',
            fix: line,
          });
        }
      }
      if (/\[自我值/.test(line)) {
        const selfMatch = line.match(/\[自我值[：:]([-+]?\d+)\]/);
        const selfPlusMatch = line.match(/\[自我值[+]([-+]?\d+)\]/);
        if (!selfMatch && !selfPlusMatch) {
          issues.push({
            line: lineNum,
            type: 'error',
            message: '场景入场效果的自我值写错啦。正确写法：[自我值:5] 或 [自我值+3]',
            suggestion: '改成 [自我值:数值]',
            fix: line,
          });
        }
      }

      // 检查场景名是否包含「第几天_」
      if (!/第.*?天/.test(sceneName) && !/_\d/.test(sceneName) && !/\d+_/.test(sceneName)) {
        issues.push({
          line: lineNum,
          type: 'warn',
          message: '场景名没带天数，建议加「第几天_」前缀，避免和别的场景重名。',
          suggestion: `改成 "场景：第几天_${sceneName}"`,
          fix: `场景：第几天_${sceneName}`,
        });
      }

      continue;
    }

    // 背景行（英文冒号不报警，翻译器两种都支持）
    if (isBgLine(line)) {
      continue;
    }

    // 旁白行
    if (isNarratorLine(line)) {
      if (line.includes('旁白:')) {
        fixes.set(lineNum, line.replace('旁白:', '旁白：'));
      }
      continue;
    }

    // 内心行
    if (isInnerLine(line)) {
      if (line.includes('内心:')) {
        fixes.set(lineNum, line.replace('内心:', '内心：'));
      }
      continue;
    }

    // 下一场行
    if (isNextSceneLine(line)) {
      inChoiceBlock = false;
      if (line.includes('下一场:')) {
        fixes.set(lineNum, line.replace('下一场:', '下一场：'));
      }
      continue;
    }

    // 选择：
    if (line.startsWith('选择') && (line.includes('：') || line.includes(':'))) {
      inChoiceBlock = true;
      if (line.includes('选择:')) {
        fixes.set(lineNum, '选择：');
      }
      continue;
    }

    // 选项行（- 开头）
    if (isChoiceItem(line)) {
      if (!inChoiceBlock) {
        issues.push({
          line: lineNum,
          type: 'warn',
          message: '选项行前面没有「选择：」，建议补上。',
          suggestion: '在上一行加上「选择：」',
          fix: line,
        });
      }

      // 检查箭头
      if (!/→/.test(line) && !/>/.test(line)) {
        issues.push({
          line: lineNum,
          type: 'error',
          message: '选项没有跳转目标（缺少 → 箭头）。',
          suggestion: '在选项文字后面加 " → 场景名"',
          fix: line,
        });
      }

      // 检查箭头右边有没有场景名
      const arrowMatch = line.match(/[→>]\s*(\S+)/);
      if (arrowMatch) {
        const target = arrowMatch[1];
        // 检查 target 是否包含生日/天数标注
        // 只是检查，不报错
      } else if (/→/.test(line) || />/.test(line)) {
        issues.push({
          line: lineNum,
          type: 'error',
          message: '箭头右边没有场景名。',
          suggestion: '在 "→" 后面写上要跳转的场景名',
          fix: line,
        });
      }

      // 检查好感度格式
      if (/\[好感度/.test(line)) {
        // 检查 + 号格式 [好感度:角色名+5]
        const plusMatch = line.match(/\[好感度[：:]([^:\]]+)\+(\d+)\]/);
        if (plusMatch) {
          const name = plusMatch[1].trim();
          if (!ALL_CHAR_NAMES.includes(name)) {
            issues.push({
              line: lineNum,
              type: 'error',
              message: `好感度里的角色名「${name}」不认识，是不是打错了？`,
              suggestion: `检查角色名：${ALL_CHAR_NAMES.join('、')}`,
              fix: line,
            });
          }
        }
        // 检查 : 号格式 [好感度:角色名:5]
        const colonMatch = line.match(/\[好感度[：:]([^：:\]]+)[：:](\d+)\]/);
        if (colonMatch) {
          const name = colonMatch[1].trim();
          if (!ALL_CHAR_NAMES.includes(name)) {
            issues.push({
              line: lineNum,
              type: 'error',
              message: `好感度里的角色名「${name}」不认识，是不是打错了？`,
              suggestion: `检查角色名：${ALL_CHAR_NAMES.join('、')}`,
              fix: line,
            });
          }
        }
      }

      // 检查自我值格式
      if (/\[自我值/.test(line)) {
        const selfMatch = line.match(/\[自我值[：:](-?\d+)\]/);
        if (!selfMatch) {
          const selfPlusMatch = line.match(/\[自我值\+(-?\d+)\]/);
          if (!selfPlusMatch) {
            issues.push({
              line: lineNum,
              type: 'error',
              message: '自我值格式不对。正确写法： [自我值:5] 或 [自我值+3]',
              suggestion: '改成 [自我值:数值]',
              fix: line,
            });
          }
        }
      }

      // 检查中文括号
      if (/\(/.test(line) && !/（/.test(line)) {
        // 这是角色表情，属于角色说话行，不在选项里检查
      }

      // 检查英文中括号
      if (line.includes('[') && !line.includes('[')) {
        // 实际是检查 [ 是不是用了 [ 但这里不报错
      }

      // 检查英文冒号在选项行里
      if (line.includes(':')) {
        // 选项行里的英文冒号可能是好感度格式，不报错
      }

      // 检查选项里有 [ 但没有 ]
      const openBrackets = (line.match(/\[/g) || []).length;
      const closeBrackets = (line.match(/\]/g) || []).length;
      if (openBrackets !== closeBrackets) {
        issues.push({
          line: lineNum,
          type: 'error',
          message: '中括号不配对，有 [ 但没有对应的 ]。',
          suggestion: '检查每个 [ 是否有对应的 ]',
          fix: line,
        });
      }

      continue;
    }

    // 非空行、非选项行 → 推出选项块
    if (inChoiceBlock && !isChoiceItem(line)) {
      inChoiceBlock = false;
    }

    // 角色对话行：「角色名(表情)：文字」
    const charMatch = line.match(/^([^（(]+?)(?:[（(]([^）)]+)[）)])?[：:](.+)$/);
    if (charMatch) {
      const name = charMatch[1].trim();
      const expr = (charMatch[2] ?? '').trim();
      const text = charMatch[3].trim();

      // 检查角色名
      if (!ALL_CHAR_NAMES.includes(name) && name !== '旁白' && name !== '内心') {
        // 看看是不是很接近
        let suggestion = `检查角色名：${ALL_CHAR_NAMES.join('、')}`;
        // 模糊匹配
        for (const cn of ALL_CHAR_NAMES) {
          if (cn.includes(name) || name.includes(cn) || cn[0] === name[0]) {
            suggestion = `是不是想打「${cn}」？`;
            break;
          }
        }
        issues.push({
          line: lineNum,
          type: 'error',
          message: `角色名「${name}」不认识。`,
          suggestion,
          fix: line,
        });
      }

      // 检查表情
      if (expr && !ALL_EXPRESSIONS.includes(expr)) {
        issues.push({
          line: lineNum,
          type: 'error',
          message: `表情「${expr}」不在列表里。可用：${ALL_EXPRESSIONS.join('、')}`,
          suggestion: `改成正确表情，如 ${expr} → 平常`,
          fix: line.replace(expr, '平常'),
        });
      }

      // 检查对话内容为空
      if (!text) {
        issues.push({
          line: lineNum,
          type: 'warn',
          message: '这句台词后面没有内容。',
          suggestion: '在冒号后面写上角色说的话',
          fix: line,
        });
      }

      // 检查英文冒号
      if (line.includes(':')) {
        // 角色对话可能用英文冒号，不报错，只提示
        // 这里不报错
      }

      // 英文括号不报警（翻译器同时支持英文/中文括号，官方剧本就用英文括号）
      continue;
    }

    // 如果走到了这里，说明这一行不认识
    // 可能是空行（已处理）、注释（已处理），或者格式不对
    if (line.length > 0 && !isComment(line)) {
      // 检查是不是把「场景」写成了「场景:」但缺少内容
      if (/^场景[：:]\s*$/.test(line)) {
        issues.push({
          line: lineNum,
          type: 'error',
          message: '场景行后面没有写场景名。',
          suggestion: '写上场景名，如 "场景：第一天_我的场景"',
          fix: '场景：第一天_新场景',
        });
      } else if (/^旁白[：:]\s*$/.test(line)) {
        issues.push({
          line: lineNum,
          type: 'warn',
          message: '旁白后面没有内容。',
          suggestion: '写上旁白文字',
          fix: '旁白：……',
        });
      } else if (/^内心[：:]\s*$/.test(line)) {
        issues.push({
          line: lineNum,
          type: 'warn',
          message: '内心后面没有内容。',
          suggestion: '写上内心独白文字',
          fix: '内心：……',
        });
      } else {
        issues.push({
          line: lineNum,
          type: 'warn',
          message: '这一行格式不认识，被忽略了。',
          suggestion: '检查格式：场景：/ 旁白：/ 内心：/ 角色名(表情)：',
          fix: line,
        });
      }
    }
  }

  // 检查是否没有任何场景（结构性错误，只给建议，不能一键套用）
  if (sceneCount === 0) {
    issues.push({
      line: 1,
      type: 'error',
      message: '没有找到任何场景。每个场景必须以「场景：」开头。',
      suggestion: '在第一行写上 "场景：第一天_开始"',
    });
  }

  // ★ 关键修复：把「所有」带 fix 的问题都收集进修复表，
  //   这样「套用全部」才能真正一次性修好全部问题（之前只修了零星几个）
  for (const issue of issues) {
    if (issue.fix !== undefined) {
      fixes.set(issue.line, issue.fix);
    }
  }

  const fixedText = applyFixes(originalLines, fixes);
  return { issues, fixedText };
}