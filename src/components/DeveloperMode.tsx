// ============================================================
// 🎓 开发者板块 —— 游戏内置说明书（两本教程）
//
// 1.「贡献玩家」：只讲怎么写剧情（txt 剧本），给投稿剧情的玩家看
// 2.「原开发者」：完整教程，给项目主人（你）看
//
// 每本都带「目录」，点一下跳到对应章节。
//
// 现在的剧本格式是全中文的，特别简单：
//   场景：第一天_我的场景
//   旁白：这里写旁白
//   内心：这里写心里话
//   范同(开心)：这里写角色说的话
//
// 手机用备忘录、电脑用记事本都能写。
// ============================================================

import { useState, useCallback, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { motion } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';
import { validateScript } from '../utils/scriptValidator';
import type { ValidationIssue } from '../utils/scriptValidator';

interface DeveloperModeProps {
  onBack: () => void;
}

// ---------- 样式：与游戏保持一致的玻璃拟态风格 ----------
const screen: CSSProperties = {
  width: '100%',
  height: '100%',
  background: 'linear-gradient(to bottom, #0391fd 0%, #3bb1ff 60%, #0391fd 100%)',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  position: 'relative',
};

const glass: CSSProperties = {
  background: 'rgba(255,255,255,0.35)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.6)',
  borderRadius: 20,
  boxShadow: '0 4px 24px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
};

const h3: CSSProperties = {
  color: 'rgba(0,0,0,0.78)',
  fontSize: 17,
  fontWeight: 700,
  marginBottom: 12,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
};

const body: CSSProperties = {
  color: 'rgba(0,0,0,0.66)',
  fontSize: 13.5,
  lineHeight: 2,
};

const codeBox: CSSProperties = {
  background: 'rgba(15,23,42,0.88)',
  color: '#e2e8f0',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  fontSize: 12,
  borderRadius: 12,
  padding: '14px 16px',
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
  lineHeight: 1.8,
  border: '1px solid rgba(255,255,255,0.15)',
  position: 'relative',
};

const btn: CSSProperties = {
  padding: '8px 16px',
  background: 'rgba(255,255,255,0.4)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  color: 'rgba(0,0,0,0.7)',
  border: '1px solid rgba(255,255,255,0.6)',
  borderRadius: 10,
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
};

const tabActive: CSSProperties = {
  ...btn,
  background: 'rgba(255,255,255,0.6)',
  color: 'rgba(15,23,42,0.9)',
  boxShadow: '0 2px 14px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.9)',
};

const primaryBtn: CSSProperties = {
  ...btn,
  background: 'rgba(99,102,241,0.5)',
  color: 'rgba(255,255,255,0.95)',
  border: '1px solid rgba(255,255,255,0.4)',
  fontSize: 14,
  padding: '10px 24px',
};

const issueBox = (type: 'error' | 'warn'): CSSProperties => ({
  background: type === 'error' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)',
  border: '1px solid ' + (type === 'error' ? 'rgba(239,68,68,0.4)' : 'rgba(245,158,11,0.4)'),
  borderRadius: 12,
  padding: '12px 16px',
  marginBottom: 8,
});

const backBtn: CSSProperties = {
  ...btn,
  background: 'rgba(99,102,241,0.35)',
  color: 'rgba(255,255,255,0.95)',
  border: '1px solid rgba(255,255,255,0.4)',
};

const copyBtn: CSSProperties = {
  position: 'absolute',
  top: 8,
  right: 8,
  padding: '4px 10px',
  background: 'rgba(255,255,255,0.15)',
  color: '#cbd5e1',
  border: '1px solid rgba(255,255,255,0.25)',
  borderRadius: 8,
  fontSize: 11,
  cursor: 'pointer',
};

const tocBtn: CSSProperties = {
  padding: '8px 12px',
  background: 'rgba(255,255,255,0.35)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  color: 'rgba(0,0,0,0.7)',
  border: '1px solid rgba(255,255,255,0.6)',
  borderRadius: 10,
  fontSize: 12.5,
  cursor: 'pointer',
  textAlign: 'left',
  boxShadow: '0 1px 6px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.8)',
};

// ---------- 小组件 ----------
function Section({ id, icon, title, children }: { id: string; icon: string; title: string; children: ReactNode }) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      style={{ ...glass, padding: '20px 24px', scrollMarginTop: 16 }}
    >
      <h3 style={h3}>
        <span style={{ fontSize: 20 }}>{icon}</span>
        {title}
      </h3>
      <div style={body}>{children}</div>
    </motion.section>
  );
}

function CodeBlock({ children }: { children: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(children);
    } catch {
      /* 忽略剪贴板错误 */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div style={{ position: 'relative', margin: '6px 0' }}>
      <button onClick={copy} style={copyBtn}>
        {copied ? '✅ 已复制' : '📋 复制'}
      </button>
      <pre style={codeBox}>{children}</pre>
    </div>
  );
}

function TableOfContents({ items }: { items: { id: string; label: string }[] }) {
  const go = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <div style={{ ...glass, padding: '18px 22px' }}>
      <div style={{ ...h3, fontSize: 15, marginBottom: 10 }}>
        <span style={{ fontSize: 18 }}>📑</span>目录（点一下跳过去）
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 6 }}>
        {items.map((it, i) => (
          <button key={it.id} onClick={() => go(it.id)} style={tocBtn}>
            <span style={{ color: 'rgba(99,102,241,0.9)', fontWeight: 700, marginRight: 6 }}>{i + 1}</span>
            {it.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// 📝 贡献玩家教程（只讲怎么写剧情，手机电脑都能写）
// ============================================================
const CONTRIB_TOC = [
  { id: 'c-what', label: '你要做什么' },
  { id: 'c-template', label: '🚀 直接套用的模板' },
  { id: 'c-scene', label: '场景怎么写' },
  { id: 'c-lines', label: '四种写法（旁白/内心/角色）' },
  { id: 'c-expr', label: '表情用中文' },
  { id: 'c-bg', label: '背景用中文' },
  { id: 'c-choice', label: '选项和分支' },
  { id: 'c-effect', label: '好感度 / 自我值' },
  { id: 'c-chars', label: '角色名对照表' },
  { id: 'c-player', label: '{player} 玩家名字' },
  { id: 'c-device', label: '📱 手机 / 💻 电脑怎么写' },
  { id: 'c-submit', label: '写完后怎么交给我' },
  { id: 'c-check', label: '交之前检查一遍' },
];

// ============================================================
// 🌐 GitHub 上传教程已并入「原开发者」标签页的 o-git 章节（见 OwnerTutorial）
// ============================================================

function ContribTutorial() {
  return (
    <>
      <Section id="c-what" icon="🎯" title="你要做什么">
        <p>你负责写「剧情」——也就是游戏里的台词、选项和故事走向。</p>
        <p>写好后，<b>把整段内容复制、发给我</b>，我会手动加进游戏里。</p>
        <p>全程<b>不需要懂代码</b>，也不用碰任何文件，只用会打字、会复制粘贴。手机备忘录、电脑记事本都能写。</p>
      </Section>

      <Section id="c-template" icon="🚀" title="直接套用的模板（复制它，改里面的字就行）">
        <p>不用从零开始，直接复制下面这份模板，把「……」换成你的内容就行：</p>
        <CodeBlock>{`场景：第二天_我的新场景
背景：教室
旁白：……
内心：……
范同(开心)：……
选择：
- 选项一 → 第二天_结果一 [好感度:范同:5]
- 选项二 → 第二天_结果二 [自我值:2]`}</CodeBlock>
        <p>想多写几句台词？就在「旁白：」那行下面多写几行，一行一句：</p>
        <CodeBlock>{`场景：第二天_我的新场景
旁白：第一句。
旁白：第二句。
内心：心里话。
陆景(开心)：她开口了！`}</CodeBlock>
        <p>看到没——就是「<b>冒号 + 一句话</b>」，超级简单。</p>
      </Section>

      <Section id="c-scene" icon="🧱" title="场景怎么写">
        <p><b>场景 = 一段剧情。</b>整个故事就是一个个场景串起来的。</p>
        <p>每个场景用一行 <b>「场景：……」</b> 开头：</p>
        <CodeBlock>{`场景：第二天_教室门口`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>强烈建议</b>名字带上「第几天_」，比如 <b>第二天_教室门口</b>，这样永远不会重名。</li>
          <li>一个场景写完，空一行，再写下一个场景。</li>
          <li>所有场景的名字<b>不能重复</b>（重复的话后写的会盖掉先写的）。</li>
        </ul>
      </Section>

      <Section id="c-lines" icon="💬" title="四种写法（台词怎么写）">
        <p>在一个场景里从上往下写，游戏按顺序播放。四种开头：</p>
        <CodeBlock>{`旁白：这里是旁白，描述环境和动作。
内心：这里是主角的心里话（会斜体显示）。
范同(开心)：角色说的话。`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>旁白：</b>描写场景、动作、时间。</li>
          <li><b>内心：</b>主角心里想的。</li>
          <li><b>角色名(表情)：</b>角色开口说话（角色名和表情都用<b>中文</b>）。</li>
        </ul>
        <p>冒号用中文「：」或英文「:」都行。</p>
      </Section>

      <Section id="c-expr" icon="🎭" title="表情用中文">
        <p>角色说话时，名字后面用中文括号写表情，就这么简单：</p>
        <CodeBlock>{`范同(开心)：哈哈哈！
沈颜(害羞)：那个……你好。
哲函(平常)：嗯。`}</CodeBlock>
        <p>表情一共 6 种，都是中文：</p>
        <CodeBlock>{`平常 / 开心 / 难过 / 生气 / 惊讶 / 害羞`}</CodeBlock>
        <p>不写表情也没关系，默认就是「平常」。</p>
      </Section>

      <Section id="c-bg" icon="🖼️" title="背景用中文">
        <p>想让场景换个背景，就写一行：</p>
        <CodeBlock>{`背景：教室`}</CodeBlock>
        <p>背景名也是中文。目前可用的背景：<b>学校门口 / 教室 / 操场 / 傍晚校门口</b>。</p>
        <p>不写的话，就沿用上一个背景。想用新背景可以问原开发者要。</p>
      </Section>

      <Section id="c-choice" icon="🔀" title="选项和分支">
        <p>想让玩家做选择，就写「选择：」，下面每行一个选项：</p>
        <CodeBlock>{`选择：
- 选项文字 → 跳到哪个场景 [好感度:角色名:数值] [自我值:数值]`}</CodeBlock>
        <p>例子：</p>
        <CodeBlock>{`选择：
- 答应他 → 第二天_答应 [好感度:范同:5]
- 委婉拒绝 → 第二天_拒绝`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>「→」用中文箭头（手机输入法一般长按「-」就能找到），或英文「&gt;」也可以。</li>
          <li>箭头<b>右边</b>写要跳过去的<b>场景名</b>（记得带天数，和上面「场景：」写的名字一模一样）。</li>
          <li>选项后面可以不带效果，直接跳到下一个场景。</li>
        </ul>
      </Section>

      <Section id="c-effect" icon="📊" title="好感度 / 自我值">
        <p>选项可以附带两种数值（都是可选的，不写就是 0）：</p>
        <CodeBlock>{`[好感度:角色名:数值]   ← 某角色对你的好感，可正可负
[自我值:数值]          ← 主角「自我」的成长，可正可负`}</CodeBlock>
        <p>例子：</p>
        <CodeBlock>{`- 帮她把东西捡起来 → 第二天_帮助 [好感度:陆景:8]
- 说“关我什么事” → 第二天_冷漠 [好感度:陆景:-3] [自我值:-2]`}</CodeBlock>
        <p>这两个数值会影响角色结局。建议范围 <b>-10 ~ +10</b>，别写太大。</p>
      </Section>

      <Section id="c-chars" icon="🧑‍🤝‍🧑" title="角色名对照表（都是中文，直接打名字）">
        <p>角色说话时，直接写<b>中文名字</b>就行：</p>
        <CodeBlock>{`范同（橙色）    开朗爱说话
哲函（蓝色）    话少但不冷漠
陆景（粉色）    活泼爱交朋友
沈颜（紫色）    安静低调
芹淄（绿色）    可靠有担当
舟晓（灰蓝色）  暂未出场
王宜（红色）    爱热闹活泼`}</CodeBlock>
        <p>所以「范同开心地说」就写：<b>范同(开心)：……</b></p>
      </Section>

      <Section id="c-player" icon="📛" title="{player} 玩家名字">
        <p>想让台词里出现「玩家的名字」，就写 <b>{'{player}'}</b>，游戏会自动替换：</p>
        <CodeBlock>{`范同(开心)：{player}，你来啦！`}</CodeBlock>
      </Section>

      <Section id="c-device" icon="📱" title="手机 / 电脑怎么写">
        <p><b>📱 手机：</b>打开手机自带的「备忘录」或「记事本」，直接打字。换行就是新的一行，一行一句台词，写完长按全选复制。</p>
        <p><b>💻 电脑：</b>打开「记事本」（开始菜单搜“记事本”），同样直接打字，写完好 Ctrl+A 全选、Ctrl+C 复制。</p>
        <p><b>不写英文、不打代码</b>，全部用中文和冒号，就是一段普通的文字。</p>
      </Section>

      <Section id="c-submit" icon="📤" title="写完后怎么交给我">
        <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>把你写的所有内容，从头到尾选中、复制。</li>
          <li>直接粘贴发送给我（聊天软件、邮件都可以）。</li>
          <li>我会手动保存成 .txt 放进剧本文件夹，刷新就能玩到。</li>
        </ol>
      </Section>

      <Section id="c-check" icon="✅" title="交之前检查一遍">
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>每个场景是不是都用 <b>场景：第几天_名字</b> 开头？</li>
          <li>所有「选择：」里的箭头<b>右边</b>，是不是都写了一个<b>存在</b>的场景名？</li>
          <li>角色名是不是都在<b>对照表</b>里（中文）？</li>
          <li>「：」是不是都用对了（中文冒号或英文冒号都行）？</li>
        </ul>
      </Section>
    </>
  );
}

// ============================================================
// 🛠️ 原开发者教程（完整、详细）
// ============================================================
const OWNER_TOC = [
  { id: 'o-what', label: '游戏由什么组成' },
  { id: 'o-run', label: '怎么启动游戏' },
  { id: 'o-map', label: '文件地图' },
  { id: 'o-arch', label: '剧情是怎么进游戏的' },
  { id: 'o-format', label: '剧本格式全解' },
  { id: 'o-add', label: '怎么加新剧情（手动）' },
  { id: 'o-chars', label: '角色设置 config.ts' },
  { id: 'o-bg', label: '背景图设置' },
  { id: 'o-sprite', label: '立绘设置' },
  { id: 'o-other', label: '其他设置' },
  { id: 'o-backup', label: '备份与恢复' },
  { id: 'o-git', label: '☁️ 上传到 GitHub（版本控制）' },
  { id: 'o-faq', label: '常见问题' },
  { id: 'o-rescue', label: '改坏了怎么办' },
];

function OwnerTutorial() {
  return (
    <>
      <Section id="o-what" icon="🎮" title="游戏由什么组成">
        <p>这是一个网页文字冒险游戏，像一本「会翻页的小说」。由三样东西组成：</p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>📖 剧情</b> —— 台词、选项、分支。放在 <b>src/data/scripts/</b> 文件夹，是 <b>.txt 文本</b>，全中文。</li>
          <li><b>🎨 画面皮肤</b> —— 角色名字颜色、背景图、立绘。在 <b>src/config.ts</b> 和 <b>src/assets/</b> 里。</li>
          <li><b>⚙️ 游戏引擎</b> —— 让它能跑、能存档读档。在 src/engine、src/store 等，<b>不用碰</b>。</li>
        </ul>
        <p>你只需要管「剧情 txt」和「画面皮肤」，剩下交给引擎和 AI。</p>
      </Section>

      <Section id="o-run" icon="🚀" title="怎么启动游戏">
        <p>1. 打开项目文件夹，在地址栏输入 <b>cmd</b> 回车，打开「终端（命令窗口）」。</p>
        <p>2. 输入下面这行命令，回车：</p>
        <CodeBlock>{`npm run dev`}</CodeBlock>
        <p>3. 看到绿色字后，用浏览器打开 <b>http://localhost:5173</b> 就能玩了。</p>
        <p>4. 想停止：回到终端按 <b>Ctrl + C</b>。</p>
        <p>（第一次运行如果报错，先执行 <b>npm install</b> 再试。）</p>
      </Section>

      <Section id="o-map" icon="🗺️" title="文件地图">
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '2px 0' }}>
          <span style={{ color: '#059669', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>✓</span>
          <span><b style={{ color: 'rgba(0,0,0,0.75)' }}>src/data/scripts/</b><span style={{ color: 'rgba(0,0,0,0.55)' }}>　剧情文件夹，.txt 剧本放这里，自动生效</span></span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '2px 0' }}>
          <span style={{ color: '#059669', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>✓</span>
          <span><b style={{ color: 'rgba(0,0,0,0.75)' }}>src/config.ts</b><span style={{ color: 'rgba(0,0,0,0.55)' }}>　设置中心：角色名字/颜色/打字速度/图片登记</span></span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '2px 0' }}>
          <span style={{ color: '#059669', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>✓</span>
          <span><b style={{ color: 'rgba(0,0,0,0.75)' }}>src/assets/</b><span style={{ color: 'rgba(0,0,0,0.55)' }}>　放背景图、立绘图片的文件夹</span></span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '2px 0' }}>
          <span style={{ color: '#b91c1c', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>✗</span>
          <span><b style={{ color: 'rgba(0,0,0,0.55)' }}>src/engine/ · src/store/ · src/components/ · src/types/</b><span style={{ color: 'rgba(0,0,0,0.55)' }}>　引擎，让 AI 帮你维护，别手动改</span></span>
        </div>
      </Section>

      <Section id="o-arch" icon="🔧" title="剧情是怎么进游戏的">
        <p>现在的架构是「<b>文字写剧本 + 翻译器</b>」，很简单：</p>
        <CodeBlock>{`剧本 txt（src/data/scripts/ 里的 .txt 文件，全中文）
   ↓ 翻译器 scriptParser.ts（自动运行，你不用管）
游戏数据（场景、台词、选项）
   ↓ 注册进游戏
在游戏里播放`}</CodeBlock>
        <p><b>关键好处：</b>不需要为每个剧本建加载文件。凡是丢进 <b>src/data/scripts/</b> 的 .txt，游戏启动时自动全部读取。</p>
      </Section>

      <Section id="o-format" icon="📄" title="剧本格式全解（全中文）">
        <p>先看一个完整小场景，认识所有语法：</p>
        <CodeBlock>{`场景：第一天_早晨_范同
背景：教室
旁白：范同冲你招手。
内心：比想象中热闹。
范同(开心)：{player}，你来啦！
选择：
- 坐到他旁边 → 第一天_早晨_范同_热情 [好感度:范同:5]
- 先找个角落坐下 → 第一天_早晨_范同_平淡 [自我值:2]
下一场：第一天_早晨_陆景`}</CodeBlock>
        <p><b>每一条语法的说明：</b></p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>场景：第几天_名字</b>：场景开始标记。强烈建议带「第几天_」前缀，避免重名。</li>
          <li><b>背景：中文名</b>：切换背景（要在 config.ts 的 BACKGROUNDS_CONFIG 里登记才有图）。</li>
          <li><b>旁白：文字</b>：旁白台词。</li>
          <li><b>内心：文字</b>：主角内心独白（斜体显示）。</li>
          <li><b>角色名(中文表情)：文字</b>：角色说话。表情用中文：平常/开心/难过/生气/惊讶/害羞。</li>
          <li><b>下一场：场景名</b>：这个场景放完后自动跳去哪（<b>没有选项时</b>才用到）。</li>
          <li><b>选择：</b>：选项块开始。下面每行「- …」是一个选项。</li>
          <li><b>- 文字 → 场景名 [好感度:角色名:数值] [自我值:数值]</b>：一个选项。箭头右边是跳转目标，中括号是数值效果（可选）。</li>
          <li><b>{'{player}'}</b>：占位符，运行时替换成玩家名字。</li>
          <li><b># 开头的行</b>：注释，游戏会忽略，用来写说明。</li>
        </ul>
        <p><b>注意：</b>一个场景里要么写「选择：+选项」，要么写「下一场：」。两个都写的话，以选项为准（有选项时游戏会停在选项处等玩家选）。</p>
      </Section>

      <Section id="o-add" icon="➕" title="怎么加新剧情（手动，由你掌控）">
        <p>贡献玩家会把写好的剧本（一段中文文字）发给你。你<b>手动</b>把它加进游戏：</p>
        <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>把对方发来的内容保存成一个 <b>.txt 文件</b>（比如 day02.txt）。<b>注意：</b>Windows 记事本保存时，编码选「UTF-8」。（中文一般默认就是，不用管）</li>
          <li>放进 <b>src/data/scripts/</b> 文件夹。</li>
          <li>回到浏览器<b>刷新一下</b>（dev 正在运行时），新剧情就自动生效了。</li>
          <li>想让它接在第一天后面：把 <b>第一天_完</b> 场景的「下一场：」改成新场景的名字（比如 第二天_早晨_开始）。</li>
        </ol>
        <p><b>检查点：</b>新 txt 里的「场景：」名字不能和已有剧本重复，否则会互相覆盖。文件名随便起，不影响内容。</p>
      </Section>

      <Section id="o-chars" icon="🧑‍🤝‍🧑" title="角色设置 config.ts">
        <p>打开 <b>src/config.ts</b>，找到 <b>CHARACTERS_CONFIG</b>，可以改：</p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>name</b> —— 角色在对话框里显示的名字（中文）。</li>
          <li><b>color</b> —— 名字的颜色（#十六进制，可在 colorpicker.me 挑）。</li>
        </ul>
        <CodeBlock>{`export const CHARACTERS_CONFIG = {
  fanTong: { name: '范同', color: '#FF8C42' },
  // ... 想加新角色，就照着加一行，给个英文ID + 中文名
  newRole: { name: '新角色', color: '#000000' },
};`}</CodeBlock>
        <p>加新角色后，还要在 <b>src/types/game.ts</b> 的 CharacterId 里加一行（让 AI 帮你加）。<b>翻译器会自动认识这个角色的中文名</b>，所以剧本里直接用中文名写就行。</p>
      </Section>

      <Section id="o-bg" icon="🖼️" title="背景图设置">
        <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>图片放进 <b>src/assets/backgrounds/</b>（支持 .jpg / .png / .webp）。</li>
          <li>打开 <b>src/config.ts</b> 的 <b>BACKGROUNDS_CONFIG</b>，按注释登记，键名用中文：</li>
        </ol>
        <CodeBlock>{`export const BACKGROUNDS_CONFIG: Record<string, string> = {
  '学校门口': morningSchool, // 剧本里写「背景：学校门口」就显示这张图
};`}</CodeBlock>
        <p>还没放图也没关系，所有背景显示默认蓝色渐变，不会报错。</p>
      </Section>

      <Section id="o-sprite" icon="🎭" title="立绘设置">
        <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>图片放进 <b>src/assets/characters/</b>，命名规则：<b>角色ID_表情.png</b>，如 fanTong_happy.png。</li>
          <li>打开 <b>src/config.ts</b> 的 <b>SPRITES_CONFIG</b>，取消注释并按格式登记。</li>
        </ol>
        <p>表情可选：normal / happy / sad / angry / surprised / shy（剧本里写中文，引擎会自动对应）。缺某张图时，游戏用占位灰块顶替，不影响玩。</p>
      </Section>

      <Section id="o-other" icon="⚙️" title="其他设置">
        <p>都在 <b>src/config.ts</b> 的 <b>GAME_CONFIG</b> 里：</p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>textSpeed</b> —— 打字速度（数字越小越快，40 默认）。</li>
          <li><b>saveSlots</b> —— 存档槽数量。</li>
          <li><b>firstScene</b> —— 游戏开场第一个场景的名字（<b>必须和剧本里「场景：」完全一样</b>）。</li>
          <li><b>initialSelfValue</b> —— 自我值初始值（0~100）。</li>
        </ul>
        <p>还有 <b>ENDINGS_CONFIG</b>，是各结局显示的标题文字，也在这里改。</p>
      </Section>

      <Section id="o-backup" icon="💾" title="备份与恢复">
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>每次大改动前，把整个 <b>src/data/scripts/</b> 文件夹复制一份存到别处（比如桌面）。</li>
          <li>改坏了？把备份的 .txt 覆盖回去，刷新浏览器就恢复了。</li>
          <li>最保险：用 Git 做版本控制，每次改动前 commit 一次（下面有详细教程）。</li>
        </ul>
      </Section>

      <Section id="o-git" icon="☁️" title="上传到 GitHub（版本控制，重点）">
        <p>这个项目的代码已经托管在 GitHub，仓库地址：</p>
        <CodeBlock>{`https://github.com/OrginBeam/omg-bingo`}</CodeBlock>
        <p>它的作用是：把游戏代码<b>备份到云端</b>、不怕丢，也能随意<b>回退</b>到以前的版本。下面教你怎么用。</p>
      </Section>

      <Section id="o-git-update" icon="🚀" title="上传/更新到 GitHub（每次改完代码都做）">
        <p><b>核心就 3 条命令。</b>先在项目文件夹打开终端（<b>右键 → 在终端中打开 / Open Git Bash here</b>）：</p>
        <CodeBlock>{`cd E:/MyGame/omg-bingo

git add .
git commit -m "这次改了什么"
git push`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>git add .</b>：把所有改动放进“待提交”区。</li>
          <li><b>git commit -m "说明"</b>：打一个存档点，引号里写改了什么。</li>
          <li><b>git push</b>：推送到 GitHub（远程仓库已配好，直接 push）。</li>
        </ul>
        <p style={{ color: 'rgba(0,0,0,0.5)' }}>💡 嫌记命令麻烦？用下面的 GitHub Desktop，全程点鼠标。</p>
      </Section>

      <Section id="o-git-cli" icon="💻" title="命令行完整流程">
        <CodeBlock>{`# 进项目目录
cd E:/MyGame/omg-bingo

# 看看改动了哪些文件（检查用）
git status

# 加入暂存区
git add .

# 提交（引号里写这次做了什么）
git commit -m "更新：新增了第二天剧情"

# 推送到 GitHub
git push`}</CodeBlock>
        <p>想看历史版本：</p>
        <CodeBlock>{`git log --oneline`}</CodeBlock>
      </Section>

      <Section id="o-git-desktop" icon="🖥️" title="GitHub Desktop 版（不用记命令）">
        <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>下载安装 <b>GitHub Desktop</b>（desktop.github.com），打开并登录账号。</li>
          <li>菜单 <b>File → Add local repository…</b>，路径填 <b>E:\MyGame\omg-bingo</b> → <b>Add repository</b>（已识别就跳过）。</li>
          <li>左下角列出改动文件，<b>Summary</b> 写一句说明 → 点 <b>Commit to main</b>。</li>
          <li>点顶部 <b>Push origin</b> 上传。</li>
        </ol>
        <p>以后每次改完，就是 <b>Commit → Push</b> 两步。</p>
      </Section>

      <Section id="o-git-trouble" icon="⚠️" title="GitHub 常见报错">
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>git commit 报 “nothing to commit”</b>：没改动，或忘了先 <b>git add .</b>（顺序：先 add 再 commit）。</li>
          <li><b>git push 报 URL 错误</b>：远程地址没配对。执行 <b>git remote add origin 仓库地址</b>。</li>
          <li><b>报 “Updates were rejected”</b>：GitHub 上有你没有的新提交。<b>千万别用 git push -f 强推</b>。先：</li>
        </ul>
        <CodeBlock>{`git pull origin main --allow-unrelated-histories
# 弹出合并提示就 :wq 回车退出
git push`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>弹窗要登录</b>：用浏览器完成 GitHub 登录授权即可，会记住。</li>
        </ul>
      </Section>

      <Section id="o-git-backup" icon="💾" title="用 Git 备份 + 改坏了急救">
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>最推荐：</b>每次大改前 <b>git add . && git commit -m "改之前"</b> 打存档点，随时能回退。</li>
          <li><b>改坏了想回退：</b>执行 <b>git checkout -- .</b>（还原成上次提交，<b>会丢改动，慎用</b>）。</li>
          <li><b>手动备份：</b>把 <b>src/data/scripts/</b> 整个复制一份存桌面，最简单。</li>
        </ul>
      </Section>

      <Section id="o-faq" icon="❓" title="常见问题">
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>打开是空白 / 报错？</b>确认 `npm run dev` 还在运行，浏览器地址是 http://localhost:5173。</li>
          <li><b>改了 txt 没反应？</b>保存文件后，刷新浏览器。确认 txt 确实在 src/data/scripts/ 里、扩展名是 .txt、编码是 UTF-8。</li>
          <li><b>角色名显示不出来？</b>剧本里角色名和 config.ts 的 name 不一致，或没在 CharacterId 里登记。</li>
          <li><b>玩到「第一天完」卡住了？</b>是「第一天_完」的「下一场：」指向的场景还不存在。把它改成存在的场景名，或新写一个对应 txt。</li>
          <li><b>某句台词没显示？</b>大概率是那行的冒号写错了（要用「：」或「:」）。</li>
        </ul>
      </Section>

      <Section id="o-rescue" icon="🆘" title="改坏了怎么办（三步急救）">
        <p><b>第 1 步：</b>别慌，先刷新浏览器——很多问题刷新就好。</p>
        <p><b>第 2 步：</b>如果剧本 txt 改坏了，用备份覆盖回去。</p>
        <p><b>第 3 步：</b>还不行，把终端或浏览器里的红色报错整段复制给 AI 看，它能帮你修。</p>
      </Section>
    </>
  );
}

// ============================================================
// 🔍 语法检测器组件
// ============================================================

// ---------- 高亮辅助：转义 HTML，防止剧本里的 < > & 破坏渲染 ----------
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// 把剧本文本逐行渲染成 HTML：每一行一个 <div>，有问题的行整行铺高亮色块（错误=红 / 警告=橙）。
// 空行用 <br> 占位，保证「一行 = 一个 div」，读回文本时行号不丢。
function buildLinesHtml(text: string, highlightMap: Map<number, 'error' | 'warn'>): string {
  if (!text) {
    return '<div style="color:rgba(226,232,240,0.4)">把你的剧本贴在这里……</div>';
  }
  const lines = text.split('\n');
  return lines
    .map((line, i) => {
      const type = highlightMap.get(i + 1);
      const escaped = escapeHtml(line) || '<br>'; // 空行也要占一行高度
      if (type) {
        const bg = type === 'error' ? 'rgba(239,68,68,0.40)' : 'rgba(245,158,11,0.40)';
        const bar = type === 'error' ? 'rgba(248,113,113,0.95)' : 'rgba(252,211,77,0.95)';
        return `<div style="white-space:pre;background:${bg};border-left:3px solid ${bar};padding-left:4px;box-sizing:border-box;">${escaped}</div>`;
      }
      return `<div style="white-space:pre;">${escaped}</div>`;
    })
    .join('');
}

// 把 contenteditable 里的每一行 div 读回成纯文本（用 \n 连接）
function readLines(el: HTMLElement): string {
  const divs = Array.from(el.children) as HTMLElement[];
  if (divs.length === 0) return el.textContent ?? '';
  return divs.map(d => d.textContent ?? '').join('\n');
}

// ---------- 高亮编辑器（contenteditable 单元素方案）----------
// 光标、文字、高亮都在同一个可编辑元素上，从根上杜绝
// 「textarea + 覆盖层两层行高对不齐」导致的光标错位。
// 关键设计：输入过程 React 完全不重建 DOM（保护光标与中文输入法），
// 只在「检测语法 / 清空」时由父组件给新的 renderHtml 触发重建，并加上高亮。
export interface HighlightedScriptEditorHandle {
  getText: () => string;
}

interface HighlightedScriptEditorProps {
  /** 要显示的内容（含高亮）的 HTML，由父组件在检测/清空/挂载时计算好传入 */
  renderHtml: string;
  /** 输入时回调（父组件可用来记录“有没有内容”） */
  onTextChange?: (text: string) => void;
}

const HighlightedScriptEditor = forwardRef<HighlightedScriptEditorHandle, HighlightedScriptEditorProps>(
  function HighlightedScriptEditor({ renderHtml, onTextChange }, ref) {
    const rootRef = useRef<HTMLDivElement>(null);
    const composingRef = useRef(false);

    useImperativeHandle(ref, () => ({
      getText: () => (rootRef.current ? readLines(rootRef.current) : ''),
    }));

    // 只在 renderHtml 变化时重建（检测 / 清空 / 首次挂载）。输入过程不触发 → 光标、输入法都正常。
    useEffect(() => {
      const el = rootRef.current;
      if (!el) return;
      el.innerHTML = renderHtml || '<div style="color:rgba(226,232,240,0.4)">把你的剧本贴在这里……</div>';
    }, [renderHtml]);

    const syncText = () => {
      if (composingRef.current) return; // 中文输入法合成期间不同步，避免把中间状态写出去
      const el = rootRef.current;
      if (!el) return;
      onTextChange?.(readLines(el));
    };

    return (
      <div
        ref={rootRef}
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        role="textbox"
        aria-multiline="true"
        onInput={syncText}
        onCompositionStart={() => { composingRef.current = true; }}
        onCompositionEnd={() => { composingRef.current = false; syncText(); }}
        onKeyDown={(e) => {
          // 统一回车行为：始终产生新行（避免不同浏览器插入 <br> 破坏行结构）
          if (e.key === 'Enter') {
            e.preventDefault();
            document.execCommand('insertLineBreak');
            syncText();
          }
        }}
        style={{
          background: 'rgba(15,23,42,0.88)',
          color: '#e2e8f0',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          fontSize: 12,
          lineHeight: 1.8,
          borderRadius: 12,
          padding: '14px 16px',
          border: '1px solid rgba(255,255,255,0.15)',
          outline: 'none',
          minHeight: 200,
          maxHeight: 440,
          overflowY: 'auto',
          whiteSpace: 'pre-wrap',
          cursor: 'text',
          textAlign: 'left',
        }}
      />
    );
  },
);

function ScriptValidator() {
  const [input, setInput] = useState('');
  const [renderHtml, setRenderHtml] = useState('');
  const [result, setResult] = useState<{ issues: ValidationIssue[]; fixedText: string } | null>(null);
  const editorRef = useRef<HighlightedScriptEditorHandle>(null);

  // 从检测结果构建「行号 → 等级」映射（同一行既有错误又有警告时，按错误显示）
  const buildHighlightMap = (issues: ValidationIssue[]): Map<number, 'error' | 'warn'> => {
    const map = new Map<number, 'error' | 'warn'>();
    for (const issue of issues) {
      const existing = map.get(issue.line);
      if (!existing || (existing === 'warn' && issue.type === 'error')) {
        map.set(issue.line, issue.type);
      }
    }
    return map;
  };

  const handleCheck = useCallback(() => {
    // 优先从编辑器 DOM 读取最新文本（比 state 更准）
    const text = editorRef.current?.getText() ?? input;
    if (!text.trim()) {
      setInput('');
      setResult(null);
      setRenderHtml('');
      return;
    }
    setInput(text);
    const res = validateScript(text);
    setResult(res);
    // 用带高亮的 HTML 重建编辑器（此时才重建，输入过程中不重建 → 光标不跳动）
    setRenderHtml(buildLinesHtml(text, buildHighlightMap(res.issues)));
  }, [input]);

  const handleClear = useCallback(() => {
    setInput('');
    setResult(null);
    setRenderHtml('');
  }, []);

  return (
    <>
      <Section id="v-intro" icon="🔍" title="把你的剧本贴进来，检测语法问题">
        <p>把写好的剧本粘贴到下面，点「检测语法」就能查出问题。</p>
        <p>照着问题描述和💡建议，自己手动改，改完再测，直到全绿。</p>
      </Section>

      <div style={{ ...glass, padding: '20px 24px' }}>
        <HighlightedScriptEditor
          ref={editorRef}
          renderHtml={renderHtml}
          onTextChange={setInput}
        />
        <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
          <motion.button style={primaryBtn} onClick={handleCheck} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            🔍 检测语法
          </motion.button>
          <motion.button style={btn} onClick={handleClear} whileTap={{ scale: 0.95 }}>
            🗑️ 清空
          </motion.button>
        </div>
      </div>

      {result && (
        <div style={{ ...glass, padding: '20px 24px' }}>
          <h3 style={h3}>
            <span style={{ fontSize: 20 }}>📋</span>
            检测结果：
            {result.issues.length === 0 ? (
              <span style={{ color: '#16a34a', fontSize: 15, fontWeight: 600 }}>✅ 没有发现问题，完美！</span>
            ) : (
              <span style={{ color: '#dc2626', fontSize: 15, fontWeight: 600 }}>{result.issues.length} 个问题</span>
            )}
          </h3>

          {result.issues.length > 0 && (
            <div style={{ marginTop: 8 }}>
              {result.issues.map((issue, i) => (
                <div key={i} style={issueBox(issue.type)}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{
                      background: issue.type === 'error' ? 'rgba(239,68,68,0.25)' : 'rgba(245,158,11,0.25)',
                      color: issue.type === 'error' ? '#fca5a5' : '#fcd34d',
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 6,
                      flexShrink: 0,
                    }}>
                      {issue.type === 'error' ? '🔴 错误' : '🟡 警告'}
                    </span>
                    <span style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12, flexShrink: 0 }}>第 {issue.line} 行</span>
                  </div>
                  <div style={{ color: 'rgba(0,0,0,0.75)', fontSize: 13.5, marginTop: 4 }}>{issue.message}</div>
                  <div style={{ color: 'rgba(0,0,0,0.55)', fontSize: 12.5, marginTop: 2 }}>💡 {issue.suggestion}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!result && input.trim() && (
        <div style={{ ...glass, padding: '16px 20px', textAlign: 'center' }}>
          <div style={{ color: 'rgba(0,0,0,0.5)', fontSize: 14 }}>👆 点「检测语法」开始检查</div>
        </div>
      )}
    </>
  );
}

// ---------- 主组件 ----------
export default function DeveloperMode({ onBack }: DeveloperModeProps) {
  const [tab, setTab] = useState<'contrib' | 'owner' | 'validator'>('contrib');

  return (
    <div style={screen}>
      {/* 顶栏 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', zIndex: 10, flexWrap: 'wrap' }}>
        <div style={{ color: 'rgba(255,255,255,0.95)', fontWeight: 800, fontSize: 20, textShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
          🎓 开发者
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <motion.button
            style={tab === 'contrib' ? tabActive : btn}
            onClick={() => setTab('contrib')}
            whileTap={{ scale: 0.96 }}
          >
            📝 贡献玩家
          </motion.button>
          <motion.button
            style={tab === 'owner' ? tabActive : btn}
            onClick={() => setTab('owner')}
            whileTap={{ scale: 0.96 }}
          >
            🛠️ 原开发者
          </motion.button>
          <motion.button
            style={tab === 'validator' ? tabActive : btn}
            onClick={() => setTab('validator')}
            whileTap={{ scale: 0.96 }}
          >
            🔍 语法检测器
          </motion.button>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <motion.button style={backBtn} onClick={onBack} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            ← 返回标题
          </motion.button>
        </div>
      </div>

      {/* 内容区 */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 20px 24px', zIndex: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 880, margin: '0 auto' }}>
          {tab === 'validator' ? (
            <ScriptValidator />
          ) : (
            <>
              <TableOfContents items={tab === 'contrib' ? CONTRIB_TOC : OWNER_TOC} />
              {tab === 'contrib' ? <ContribTutorial /> : <OwnerTutorial />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
