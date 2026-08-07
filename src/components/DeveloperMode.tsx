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
//   OS：这里写心里话
//   范同（开心）：这里写角色说的话
//
// 手机用备忘录、电脑用记事本都能写。
// ============================================================

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';
import { isCompatMode, setCompatEnabled, subscribeCompat } from '../utils/compatMode';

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
  { id: 'c-what', label: '🎯 你要做什么' },
  { id: 'c-template', label: '🚀 直接套用的模板' },
  { id: 'c-scene', label: '🧱 场景怎么写' },
  { id: 'c-lines', label: '💬 四种写法（旁白/OS/角色/你）' },
  { id: 'c-player', label: '🙋 “你”怎么说话' },
  { id: 'c-expr', label: '🎭 表情用中文' },
  { id: 'c-hidden', label: '🕵️ 神秘角色？？？（隐藏名字）' },
  { id: 'c-bg', label: '🖼️ 背景用中文' },
  { id: 'c-choice', label: '🔀 选项和分支' },
  { id: 'c-effect', label: '📊 四项数值（好感度/自我值/饱食度/水合度）' },
  { id: 'c-if', label: '🔀🔀 如果（多）否则（剧情分叉）' },
  { id: 'c-lenient', label: '📐 严格语法（只认一种写法）' },
  { id: 'c-chars', label: '🧑‍🤝‍🧑 角色名对照表' },
  { id: 'c-teachers', label: '🧑‍🏫 老师角色 + 好感度同步' },
  { id: 'c-player-tag', label: '📛 {player} 玩家名字' },
  { id: 'c-device', label: '📱 手机 / 💻 电脑怎么写' },
  { id: 'c-submit', label: '📤 写完后怎么交给我' },
  { id: 'c-check', label: '✅ 交之前检查一遍' },
];

// ============================================================
// 🌐 GitHub 上传教程已并入「原开发者」标签页的 o-git 章节（见 OwnerTutorial）
// ============================================================

function ContribTutorial() {
  return (
    <>
      <Section id="c-what" icon="🎯" title="你要做什么（先读这一段）">
        <p>你负责写「剧情」——也就是游戏里的台词、选项和故事走向。</p>
        <p>写好后，<b>把整段内容复制、发给我</b>，我会手动加进游戏里。</p>
        <p>全程<b>不需要懂代码</b>，也不用碰任何文件，只用会打字、会复制粘贴。手机备忘录、电脑记事本都能写。</p>
        <p>你写的东西叫做<b>「剧本」</b>，本质上就是一份<b>普通的中文文字</b>，一行一句台词，用「：」冒号连接。就这么简单。</p>
      </Section>

      <Section id="c-template" icon="🚀" title="直接套用的模板（复制它，改里面的字就行）">
        <p>不用从零开始，直接复制下面这份模板，把「……」换成你的内容就行：</p>
        <CodeBlock>{`场景：第二天_我的新场景
背景：教室
旁白：……
OS：……
范同（开心）：……
你：……
选择：
- 选项一 → 第二天_结果一（范同：好感度+5）
- 选项二 → 第二天_结果二（自我值：+2）（饱食度-5）
- 选项三 → 第二天_结果三（水合度+10）`}</CodeBlock>
        <p>想多写几句台词？就在「旁白：」那行下面多写几行，一行一句：</p>
        <CodeBlock>{`场景：第二天_我的新场景
旁白：第一句。
旁白：第二句。
OS：心里话。
陆景（开心）：她开口了！
你：我也打个招呼吧。`}</CodeBlock>
        <p>看到没——就是「<b>冒号 + 一句话</b>」，超级简单。每一行都是一个动作或一句台词，从上到下按顺序播放。</p>
      </Section>

      <Section id="c-scene" icon="🧱" title="场景怎么写">
        <p><b>场景 = 一段剧情。</b>整个故事就是一个个场景串起来的。</p>
        <p>每个场景用一行 <b>「场景：……」</b> 开头：</p>
        <CodeBlock>{`场景：第二天_教室门口`}</CodeBlock>
        <p>场景行也可以带<b>「进入效果」</b>——进入这个场景就自动生效：</p>
        <CodeBlock>{`场景：第二天_教室门口（范同：好感度+5）`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>强烈建议</b>名字带上「第几天_」，比如 <b>第二天_教室门口</b>，这样永远不会重名。</li>
          <li>一个场景写完，<b>空一行</b>，再写下一个场景。</li>
          <li>所有场景的名字<b>不能重复</b>（重复的话后写的会盖掉先写的）。</li>
          <li>场景标记<b>只认「场景：」</b>，不认英文 scene。</li>
        </ul>
      </Section>

      <Section id="c-lines" icon="💬" title="四种写法（台词怎么写）">
        <p>在一个场景里从上往下写，游戏按顺序播放。一共四种开头：</p>
        <CodeBlock>{`旁白：这里是旁白，描述环境和动作。
OS：这里是主角的心里话（会斜体显示）。
范同（开心）：角色说的话。
你：主角（你）说的话。`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>旁白：</b>描写场景、动作、时间。</li>
          <li><b>OS：</b>主角心里想的，会斜体显示。</li>
          <li><b>角色名（表情）：</b>角色开口说话（角色名和表情都用<b>中文</b>）。</li>
          <li><b>你：</b>玩家（主角）说话，对话框里显示玩家输入的名字。</li>
        </ul>
        <p>冒号<b>只用中文「：」</b>。</p>
      </Section>

      <Section id="c-player" icon="🙋" title="“你”怎么说话">
        <p>想让<b>玩家（主角）</b>开口说话，就写 <b>你：</b> 开头：</p>
        <CodeBlock>{`你：我叫{player}，你好！
你（开心）：今天天气真不错！`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>写 <b>你</b>、<b>我</b> 或 <b>玩家</b> 都行，游戏都当成玩家说话。</li>
          <li>对话框里会显示<b>玩家输入的名字</b>（标题画面输入的那个）。</li>
          <li>玩家<b>没有好感度</b>，所以别给「你」加好感度效果（写了也会被忽略，不会报错）。</li>
        </ul>
      </Section>

      <Section id="c-expr" icon="🎭" title="表情用中文">
        <p>角色说话时，名字后面用中文括号写表情，就这么简单：</p>
        <CodeBlock>{`范同（开心）：哈哈哈！
沈颜（害羞）：那个……你好。
哲函（平常）：嗯。`}</CodeBlock>
        <p>表情一共 6 种，都是中文：</p>
        <CodeBlock>{`平常 / 开心 / 难过 / 生气 / 惊讶 / 害羞`}</CodeBlock>
        <p>表情<b>只认这 6 种标准写法</b>，同义词（高兴、微笑、伤心……）都不认。</p>
        <p>不写表情也没关系，默认就是「平常」。</p>
      </Section>

      <Section id="c-hidden" icon="🕵️" title="神秘角色？？？（隐藏名字）">
        <p>想让角色说话但<b>不显示他的名字</b>（显示成「？？？」），就在括号里写 <b>？？？</b>：</p>
        <CodeBlock>{`神秘人（？？？）：你会知道的……
英语老师（？？？）：安静，这是惊喜。`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>写法：<b>角色名（？？？）：台词</b>。只认中文「？？？」。</li>
          <li>效果：<b>对话框里显示「？？？」</b>，但这一句<b>好感度还是算在这个角色身上</b>。</li>
          <li>例：<b>英语老师（？？？）：……</b> → 显示？？？，但好感度算英语老师（英语老师好感度会同步到班主任）。</li>
          <li>很适合写「神秘来电」「匿名纸条」「没露脸的人」这类桥段。</li>
        </ul>
      </Section>

      <Section id="c-bg" icon="🖼️" title="背景用中文">
        <p>想让场景换个背景，就写一行：</p>
        <CodeBlock>{`背景：教室`}</CodeBlock>
        <p>背景名也是中文。目前可用的背景：<b>学校门口 / 教室门口 / 人群 / 家 / 军训场地</b>。</p>
        <p>不写的话，就沿用上一个背景。想用新背景可以问原开发者要。</p>
      </Section>

      <Section id="c-choice" icon="🔀" title="选项和分支">
        <p>想让玩家做选择，就写「选择：」，下面每行一个选项：</p>
        <CodeBlock>{`选择：
- 选项文字 → 跳到哪个场景（角色名：好感度+数值）（自我值：+数值）`}</CodeBlock>
        <p>例子：</p>
        <CodeBlock>{`选择：
- 答应他 → 第二天_答应（范同：好感度+5）
- 委婉拒绝 → 第二天_拒绝`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>「选择：」这一行不能省</b>——少了它，下面所有「- …」选项都不会被识别。</li>
          <li>箭头<b>前后</b>、效果括号<b>前</b>的空格<b>可加可不加</b>，解析器都认。</li>
          <li>「→」只用中文箭头，英文「&gt;」「-&gt;」都不认。</li>
          <li>箭头<b>右边</b>写要跳过去的<b>场景名</b>（记得带天数，和上面「场景：」写的名字一模一样）。</li>
          <li>选项后面可以不带效果，直接跳到下一个场景。</li>
        </ul>
      </Section>

      <Section id="c-effect" icon="📊" title="四项数值（好感度 / 自我值 / 饱食度 / 水合度）">
        <p>游戏里一共有<b>四种数值效果</b>（都是可选的，不写就是不变）：</p>
        <CodeBlock>{`（角色名：好感度+数值）   ← 某角色对你的好感，可正可负
（自我值：+数值）          ← 主角「自我」的成长，可正可负
（饱食度+数值）           ← 主角吃饱的程度，初始 100，范围 -100~100（注意：不带冒号，冒号不可加）
（水合度+数值）           ← 主角喝水的程度，初始 100，范围 -100~100（注意：不带冒号，冒号不可加）`}</CodeBlock>
        <p>效果<b>只能写在两个位置</b>，别的位置都不生效：</p>
        <p>① <b>场景行</b> —— 进入这个场景就自动生效：</p>
        <CodeBlock>{`场景：第二天_教室门口（陆景：好感度+8）（饱食度-5）`}</CodeBlock>
        <p>② <b>选项行</b> —— 选中这个选项才生效（效果括号前<b>加不加空格都行</b>）：</p>
        <CodeBlock>{`- 帮她把东西捡起来 → 第二天_帮助（陆景：好感度+8）
- 说“关我什么事” → 第二天_冷漠（陆景：好感度-3）（自我值：-2）
- 吃口面包垫垫 → 第二天_吃饱（饱食度+10）
- 拧开水杯喝两口 → 第二天_喝水（水合度+10）`}</CodeBlock>
        <p><b>禁止的写法</b>（写了也不会生效，可能被忽略或变成台词显示出来）：</p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>独立成一行写效果</b>：效果那一整行会被忽略，不生效。</li>
          <li><b>写在台词里</b>：比如「范同：你好。（范同：好感度+5）」——括号会原样显示成台词，不触发效果。</li>
          <li><b>把选项的效果拆到下一行</b>：效果必须和选项在同一行。</li>
          <li><b>饱食度/水合度加了冒号</b>：比如「（饱食度：+10）」「（水合度：+5）」——饱食度/水合度<b>冒号不能加</b>，加了不生效。</li>
        </ul>
        <p>效果<b>只认这一种写法</b>：好感度/自我值写 <b>（数值名：±数值）</b>；饱食度/水合度写 <b>（饱食度±数值）</b>（<b>不带冒号，冒号不能加</b>）。加号减号都要写。</p>
        <p>好感度/自我值会影响角色结局；饱食度/水合度影响主角状态（状态栏颜色会跟着变）。建议范围 <b>-10 ~ +10</b>，别写太大。</p>
      </Section>

      <Section id="c-if" icon="🔀🔀" title="如果（多）否则（剧情分叉）">
        <p>想让剧情<b>根据条件走向不同的方向</b>，用「如果（多）否则」。放在场景最后，一行一个条件：</p>
        <CodeBlock>{`选择：
- 认真听课 → 第一天_听课_选择
- 偷偷玩手机 → 第一天_玩手机_选择

场景：第一天_听课_选择
旁白：下课铃响了。
如果（英语老师：好感度>5）：第一天_英语老师_表扬
如果（自我值>30）：第一天_高自我_分支
否则：第一天_普通_分支`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>如果（条件）：场景名</b> —— 从上往下挨个判断，<b>第一个满足</b>的条件生效。</li>
          <li><b>否则：场景名</b> —— 所有条件都不满足时，跳到这里（可写可不写）。</li>
          <li>条件可以写：<b>角色名：好感度&gt;5</b>、<b>自我值&gt;30</b>、<b>饱食度&lt;20</b>、<b>水合度&gt;50</b>（或 &lt;、&gt;=、&lt;=、==、!=）。</li>
          <li>括号<b>只用中文「（）」</b>，条件后面用中文冒号「：」连接场景名。</li>
        </ul>
      </Section>

      <Section id="c-lenient" icon="📐" title="严格语法（只认一种写法）">
        <p>游戏<b>只认标准写法</b>，写错不会自动纠正，请照模板严格写：</p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>💬 <b>冒号</b>：只用中文「：」。</li>
          <li>💬 <b>括号</b>：只用中文「（）」。</li>
          <li>💬 <b>箭头</b>：只用「→」。</li>
          <li>💬 <b>选项开头</b>：只用「-」。</li>
          <li>💬 <b>场景前缀</b>：只用「场景：」。</li>
          <li>💬 <b>内心</b>：只写「OS：」。</li>
          <li>💬 <b>表情</b>：只认 平常/开心/难过/生气/惊讶/害羞。</li>
          <li>💬 <b>隐藏名字</b>：括号里只写「？？？」。</li>
        </ul>
        <p><b>一句话总结：</b>照模板抄，标点全部用中文，就不会出错。</p>
      </Section>

      <Section id="c-chars" icon="🧑‍🤝‍🧑" title="角色名对照表（都是中文，直接打名字）">
        <p>角色说话时，直接写<b>中文名字</b>就行：</p>
        <CodeBlock>{`范同（橙色）    开朗爱说话
哲函（蓝色）    话少但不冷漠
陆景（粉色）    活泼爱交朋友
沈颜（紫色）    安静低调
芹淄（绿色）    可靠有担当
舟晓（灰蓝色）  暂未出场
王宜（红色）    爱热闹活泼
你 / 我 / 玩家（白色）  就是玩家自己`}</CodeBlock>
        <p>所以「范同开心地说」就写：<b>范同（开心）：……</b></p>
      </Section>

      <Section id="c-teachers" icon="🧑‍🏫" title="老师角色 + 好感度同步">
        <p>老师也是直接写中文名：</p>
        <CodeBlock>{`英语老师（青色）
班主任（青色）
数学老师（紫色）
语文老师（棕色）`}</CodeBlock>
        <p>⭐ <b>特别重要：英语老师和班主任的好感度是同步的！</b></p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>给<b>英语老师</b>加好感，<b>班主任</b>也会一起加（反过来也一样）。</li>
          <li>因为剧情里她俩通常是同一个人（英语老师当班主任），所以好感共用一个。</li>
          <li>写效果时随便写哪个名字都行，另一个会自动同步。别两个人各写一份，会加两次。</li>
        </ul>
      </Section>

      <Section id="c-player-tag" icon="📛" title="{player} 玩家名字">
        <p>想让台词里出现「玩家的名字」，就写 <b>{'{player}'}</b>，游戏会自动替换：</p>
        <CodeBlock>{`范同（开心）：{player}，你来啦！`}</CodeBlock>
      </Section>

      <Section id="c-device" icon="📱" title="手机 / 电脑怎么写">
        <p><b>📱 手机：</b>打开手机自带的「备忘录」或「记事本」，直接打字。换行就是新的一行，一行一句台词，写完长按全选复制。</p>
        <p><b>💻 电脑：</b>打开「记事本」（开始菜单搜“记事本”），同样直接打字，写完好 Ctrl+A 全选、Ctrl+C 复制。</p>
        <p><b>不写英文、不打代码</b>，全部用中文和冒号，就是一段普通的文字。</p>
        <p>💡 <b>小技巧：</b>写完对照上面的「严格语法」检查一遍：冒号、括号、箭头是不是全用的中文，选项是不是「-」开头。</p>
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
          <li>写选项时，是不是都先写了 <b>「选择：」</b> 这一行？（少了它选项不会被识别）</li>
          <li>所有「选择：」里的箭头<b>右边</b>，是不是都写了一个<b>存在</b>的场景名？</li>
          <li>「如果（条件）：场景名」的<b>右边</b>是不是也写了存在的场景名？</li>
          <li>角色名是不是都在<b>对照表</b>里（中文），或者就是「你」？</li>
          <li>「：」「（）」「→」是不是全用的中文？</li>
        </ul>
      </Section>
    </>
  );
}

// ============================================================
// 🛠️ 原开发者教程（完整、详细）
// ============================================================
const OWNER_TOC = [
  { id: 'o-what', label: '🎮 游戏由什么组成' },
  { id: 'o-run', label: '🚀 怎么启动游戏' },
  { id: 'o-map', label: '🗺️ 文件地图' },
  { id: 'o-arch', label: '🔧 剧情是怎么进游戏的' },
  { id: 'o-format', label: '📄 剧本格式全解' },
  { id: 'o-syntax', label: '📐 严格语法一览' },
  { id: 'o-if', label: '🔀 如果（多）否则 条件分支' },
  { id: 'o-hidden', label: '🕵️ ？？？隐藏名字语法' },
  { id: 'o-player', label: '🙋 “你”玩家角色' },
  { id: 'o-sync', label: '🔗 英语老师/班主任好感度同步' },
  { id: 'o-add', label: '➕ 怎么加新剧情（手动）' },
  { id: 'o-chars', label: '🧑‍🤝‍🧑 角色设置 config.ts' },
  { id: 'o-bg', label: '🖼️ 背景图设置（外链图床）' },
  { id: 'o-sprite', label: '🎭 立绘设置' },
  { id: 'o-offline', label: '📡 离线运行（图床预加载 + SW）' },
  { id: 'o-minigame', label: '🎵 蹲起音游判定设置' },
  { id: 'o-other', label: '⚙️ 其他设置' },
  { id: 'o-backup', label: '💾 备份与恢复' },
  { id: 'o-git', label: '☁️ 上传到 GitHub（版本控制）' },
  { id: 'o-faq', label: '❓ 常见问题' },
  { id: 'o-rescue', label: '🆘 改坏了怎么办' },
];

// ============================================================
// 📋 语法检查提示词（独立 Tab）
// ============================================================
const PROMPT_TOC = [
  { id: 'p-copy', label: '📋 语法检查提示词（复制给 AI 用）' },
];

const THE_PROMPT = `【角色设定】
你是一名极其严格的剧情脚本语法审查员，用【正则表达式】逐行校验剧本是否符合 v3 语法。
你只做一件事：对剧本每一行套用下方的正则表，匹配失败就报错并给出修正。不改剧情内容，不评价文笔。

【严格模式声明】
- 宁可报错，不可放过：任何一行过不了对应正则校验，一律判非法
- 表情只认 6 个全称：平常 / 开心 / 难过 / 生气 / 惊讶 / 害羞。缩写、近义、多字、少字、英文（如 开、高兴、非常开心、happy）一律判非法——因为游戏解析器会把不认识的表情静默回退成「平常」且不报错，只能靠你拦截
- 标点必须全中文：冒号「：」、括号「（）」、箭头「→」、隐藏问号「？？？」。出现英文 : ( ) -> ??? 一律判非法
- 唯一宽松项：箭头和效果括号前后的空格可有可无，不要因空格报错

【合法角色名】（逐字匹配，一个字都不能差）
范同 / 哲函 / 陆景 / 沈颜 / 芹淄 / 舟晓 / 王宜 / 英语老师 / 班主任 / 数学老师 / 语文老师 / 你 / 我 / 玩家
（旁白、OS 只能用于「旁白：」「OS：」行，不能当说话角色写进效果）

【合法表情】（只有 6 个全称）
平常 / 开心 / 难过 / 生气 / 惊讶 / 害羞
表情括号里只有一种特殊写法：「？？？」= 隐藏名字，必须写成 角色名（？？？）：台词；单独写「？？？：台词」是非法行

【逐行正则校验表】（空行、以#开头的注释行 → 跳过不检查）
效果子正则 E：
  E1 = （角色名：好感度[+-]\\d+）    如（范同：好感度+5）
  E2 = （自我值：[+-]\\d+）          如（自我值：+2）
  E3 = （饱食度[+-]\\d+）           如（饱食度+10）——注意饱食度不带冒号
  E4 = （水合度[+-]\\d+）           如（水合度-5）——注意水合度不带冒号
  E = (?:E1|E2|E3|E4)

一、场景行    正则：^场景：[^（\\s]+(?:\\s*E)*$
   - 场景名不能含空格、不能含中文括号；效果 0~n 个必须符合 E
   - E 里的「角色名」必须来自合法角色名表
二、背景行    正则：^背景：.+$
   - 合法指令，不许报错；不能带效果
三、下一场    正则：^下一场：\\S+$
四、选择      正则：^选择：\\s*$
   - 选项块标记，必须单独一行，后面不能跟别的内容
五、如果/否则  正则：^如果（.+）：\\S+$    正则：^否则：\\S+$
六、旁白/OS    正则：^旁白：.+$    正则：^(OS|os)：.+$
七、角色对话行  正则：^(角色名)（(表情|？？？)）：.+$   或   ^(角色名)：.+$
   - 「角色名」必须精确等于合法角色名表之一
   - 「表情」必须精确等于 6 个合法表情之一，或「？？？」；其余一律非法
八、选项行    正则：^-.*?\\s*→\\s*[^\\s（]+(?:\\s*E)*\\s*$
   - 必须放在「选择：」下面；以 - 开头；箭头必须「→」
   - 跳转目标不能含空格、不能含括号；效果必须和选项同一行
九、效果位置  效果只认两种位置：场景行（进入生效）/ 选项行（选中生效）
   - 独立成行、写在台词里、拆到下一行 → 非法

【检查流程】
1. 每行先套【正则表】，不匹配 → 报错
2. 匹配后，再对捕获组做白名单校验（合法角色名表 / 合法表情表）
3. 一行多个问题，一次性列全

【输出格式】
问题 N：文件 剧本.txt 第 X 行
原行：xxxxx
问题：违反 v3 语法 —— 未通过哪个正则 / 白名单哪一组 / 具体原因
修正：xxxxx

全部通过时输出：
✅ 剧本语法检查通过：共 N 行，全部符合 v3 规范（严格模式·正则校验）。

【底线】
- 严格但不误杀：背景行合法、空格有无合法、场景行带效果合法，不许报错
- 表情缩写/近义（开、高兴、愉快、非常开心、happy 等）必须报错
- 英文标点（: ( ) -> ???）必须报错
- 不得改写剧情内容、角色名、场景名、数值`;

function PromptTutorial() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(THE_PROMPT);
    } catch {
      /* 忽略剪贴板错误 */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <>
      <Section id="p-copy" icon="📋" title="语法检查提示词 v3.2（严格版 · 正则校验）—— 复制给 AI 用">
        <p>下面这段<b>自带复制按钮</b>，点「📋 复制」即可一键复制整段提示词给 AI。它会用<b>正则</b>逐行校验剧本。<b>表情只认 6 个全称，缩写一律报错</b>（游戏对错表情会静默回退成「平常」，只能靠它拦）。</p>
        <div style={{ display: 'flex', justifyContent: 'center', margin: '12px 0' }}>
          <button onClick={copy} style={copied ? { ...btn, background: 'rgba(74,222,128,0.4)', color: 'rgba(0,0,0,0.75)' } : btn}>
            {copied ? '✅ 已复制！' : '📋 复制整段提示词'}
          </button>
        </div>
        <CodeBlock>{THE_PROMPT}</CodeBlock>
      </Section>
    </>
  );
}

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
        <p><b>本项目已经加好的角色：</b>范同、哲函、陆景、沈颜、芹淄、舟晓、王宜、英语老师、班主任、数学老师、语文老师，以及「你」（玩家）。全部用中文名直接写在剧本里就行。</p>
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
          <span style={{ color: '#059669', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>✓</span>
          <span><b style={{ color: 'rgba(0,0,0,0.75)' }}>src/engine/AssetLoader.ts</b><span style={{ color: 'rgba(0,0,0,0.55)' }}>　开机自动下载图床图片 → 缓存 → 转本地地址（离线靠它）</span></span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '2px 0' }}>
          <span style={{ color: '#059669', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>✓</span>
          <span><b style={{ color: 'rgba(0,0,0,0.75)' }}>public/sw.js</b><span style={{ color: 'rgba(0,0,0,0.55)' }}>　Service Worker：断网刷新也能打开游戏（public/ 会自动带进部署）</span></span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '2px 0' }}>
          <span style={{ color: '#b91c1c', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>✗</span>
          <span><b style={{ color: 'rgba(0,0,0,0.55)' }}>src/engine/ · src/store/ · src/components/ · src/types/ · src/utils/</b><span style={{ color: 'rgba(0,0,0,0.55)' }}>　引擎，让 AI 帮你维护，别手动改</span></span>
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
        <p><b>严格翻译器：</b>scriptParser.ts 只认标准中文写法，写错不会自动纠正（详见「严格语法」）。</p>
      </Section>

      <Section id="o-format" icon="📄" title="剧本格式全解（全中文）">
        <p>先看一个完整小场景，认识所有语法：</p>
        <CodeBlock>{`场景：第一天_早晨_范同
背景：教室
旁白：范同冲你招手。
OS：比想象中热闹。
范同（开心）：{player}，你来啦！
你：我笑了笑，坐到他旁边。
选择：
- 坐到他旁边 → 第一天_早晨_范同_热情（范同：好感度+5）
- 先找个角落坐下 → 第一天_早晨_范同_平淡（自我值：+2）
下一场：第一天_早晨_陆景`}</CodeBlock>
        <p><b>每一条语法的说明：</b></p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>场景：第几天_名字</b>：场景开始标记。强烈建议带「第几天_」前缀，避免重名。可以带<b>进入效果</b>（进入该场景自动生效）：<b>场景：第一天_教室（范同：好感度+5）</b>（效果括号直接跟在场景名后即可，<b>加不加空格都行</b>）。</li>
          <li><b>背景：中文名</b>：切换背景（要在 config.ts 的 BACKGROUNDS_CONFIG 里登记才有图）。</li>
          <li><b>旁白：文字</b>：旁白台词。</li>
          <li><b>OS：文字</b>：主角内心独白（斜体显示）。</li>
          <li><b>角色名（中文表情）：文字</b>：角色说话。表情用中文：平常/开心/难过/生气/惊讶/害羞。</li>
          <li><b>你：文字</b>：玩家（主角）说话，对话框显示玩家输入的名字。写「我」「玩家」也行。</li>
          <li><b>角色名（？？？）：文字</b>：角色说话但对话框显示「？？？」（隐藏名字，好感度仍算该角色）。</li>
          <li><b>下一场：场景名</b>：这个场景放完后自动跳去哪（<b>没有选项时</b>才用到）。</li>
          <li><b>选择：</b>：选项块开始（<b>这一行不能省</b>，少了它下面所有选项都不会被识别）。下面每行「- …」是一个选项。</li>
          <li><b>- 文字 → 场景名（角色名：好感度±数值）（自我值：±数值）（饱食度±数值）（水合度±数值）</b>：一个选项。箭头右边是跳转目标，圆括号是数值效果（可选）。注意：饱食度/水合度不带冒号。</li>
          <li><b>如果（条件）：场景名 / 否则：场景名</b>：条件分支（见专门章节）。</li>
          <li><b>{'{player}'}</b>：占位符，运行时替换成玩家名字。</li>
          <li><b># 开头的行</b>：注释，游戏会忽略，用来写说明。</li>
        </ul>
        <p><b>注意：</b>一个场景里要么写「选择：+选项」，要么写「下一场：」。两个都写的话，以选项为准（有选项时游戏会停在选项处等玩家选）。</p>
      </Section>

      <Section id="o-syntax" icon="📐" title="严格语法一览（只认标准写法）">
        <p>scriptParser.ts <b>只认标准中文写法</b>，写错不会自动纠正：</p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>💬 <b>冒号</b>：只用中文「：」。</li>
          <li>💬 <b>括号</b>：只用中文「（）」（角色表情、如果条件都用）。</li>
          <li>💬 <b>箭头</b>：只用「→」（选项跳转、如果跳转）。</li>
          <li>💬 <b>选项开头</b>：只用「-」。</li>
          <li>💬 <b>场景前缀</b>：只用「场景：」。</li>
          <li>💬 <b>内心</b>：只写「OS：」。</li>
          <li>💬 <b>表情</b>：只认 平常/开心/难过/生气/惊讶/害羞。</li>
          <li>💬 <b>好感度效果</b>：只用「（角色名：好感度±数值）」，如（范同：好感度+5）。</li>
          <li>💬 <b>自我值效果</b>：只用「（自我值：±数值）」，如（自我值：+2）。</li>
          <li>💬 <b>饱食度效果</b>：只用「（饱食度±数值）」（不带冒号，冒号不能加），如（饱食度+10）。</li>
          <li>💬 <b>水合度效果</b>：只用「（水合度±数值）」（不带冒号，冒号不能加），如（水合度-5）。</li>
          <li>💬 <b>效果位置</b>：效果只能写在<b>场景行</b>（进入自动生效）或<b>选项行</b>（选中生效）；独立成行、写在台词里、拆到下一行都不生效。效果括号前的<b>空格可有可无</b>。</li>
          <li>💬 <b>隐藏名字</b>：只写「？？？」。</li>
          <li>💬 <b>旧格式</b>：「==== 场景ID ====」「scene」都不认，只用「场景：」。</li>
        </ul>
        <p><b>一句话：</b>全部用中文标点，照模板写就不会出错。</p>
      </Section>

      <Section id="o-if" icon="🔀" title="如果（多）否则 条件分支">
        <p>想让剧情在场景结束时<b>根据条件分流</b>，就在场景最后写多行「如果」，最后可以加一行「否则」：</p>
        <CodeBlock>{`场景：第一天_放学
旁白：放学铃响了。
如果（范同：好感度>5）：第一天_放学_和范同走
如果（自我值>30）：第一天_放学_一个人走
否则：第一天_放学_普通`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>如果（条件）：场景名</b> —— 从上往下<b>挨个判断，第一个满足的生效</b>（没有 fallthrough）。</li>
          <li><b>否则：场景名</b> —— 所有条件都不满足时跳这里，<b>可写可不写</b>。不写且都不满足时，若还有「下一场」就用「下一场」。</li>
          <li><b>支持的条件写法：</b></li>
        </ul>
        <CodeBlock>{`范同：好感度>5       范同好感度大于 5
英语老师：好感度>=10   英语老师好感度大于等于 10（会联动班主任）
自我值>30           自我值大于 30
自我值<=20          自我值小于等于 20
饱食度<20           饱食度小于 20（饿坏了）
水合度>=60          水合度大于等于 60（水分充足）
flag：已帮助范同       剧情标记为真（目前由引擎预留）`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>比较符支持：&gt; 大于、&gt;= 大于等于、&lt; 小于、&lt;= 小于等于、== 等于、!= 不等于。</li>
          <li>「如果」的括号里写「角色名：好感度」时，角色名用中文；「你」没有好感度，所以不要拿「你」做条件。</li>
        </ul>
      </Section>

      <Section id="o-hidden" icon="🕵️" title="？？？隐藏名字语法">
        <p>角色名后面的括号里写 <b>？？？</b>（只认中文），这一句的<b>名字就不显示</b>：</p>
        <CodeBlock>{`神秘人（？？？）：你不会想知道我是谁。
王宜（？？？）：帮帮我……（其实是王宜在说话，但名字显示？？？）`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>底层实现：DialogLine 加了一个 <b>displayName</b> 字段。写「？？？」时 displayName = '？？？'，对话框优先显示 displayName。</li>
          <li><b>角色身份不变</b>：好感度、立绘、剧情判断都还是按真正的角色算。</li>
          <li>适合写：神秘电话、匿名纸条、隔着墙的声音、没露脸的人。</li>
        </ul>
      </Section>

      <Section id="o-player" icon="🙋" title="“你”玩家角色">
        <p>剧本里写 <b>你：</b>（或 <b>我：</b>、<b>玩家：</b>），就是让玩家（主角）说话：</p>
        <CodeBlock>{`你：我决定了，帮帮他。
我：今天也是元气满满的一天！`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>解析时统一映射到角色 <b>player</b>，对话框显示<b>玩家输入的名字</b>。</li>
          <li>玩家<b>没有好感度</b>：任何「（你：好感度+数值）」都会在引擎里被忽略（changeAffinity 直接 return）。</li>
          <li>玩家没有立绘，App.tsx 已把 player 排除在立绘显示之外。</li>
          <li>配置文件里 player 的 name 是「你」，颜色白色。</li>
        </ul>
      </Section>

      <Section id="o-sync" icon="🔗" title="英语老师/班主任好感度同步">
        <p><b>英语老师（englishTeacher）和班主任（headTeacher）的好感度是同步的</b>：</p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>在 GameEngine.changeAffinity 里，只要目标是这两个之一，另一个也会加同样的数值。</li>
          <li>原因：剧情设定英语老师就是班主任（同一个人），所以好感共用一个。</li>
          <li>写剧本时给任意一个加好感即可，另一个自动同步。<b>不要两个人各写一份</b>，会加两次。</li>
          <li>同步是<b>按每次操作的增量</b>同步的（不是复制最终值），所以上限限制对两者独立生效。</li>
        </ul>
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
        <p>💡 <b>建议：</b>加进文件夹前，对照「严格语法」检查一遍剧本标点，全用中文冒号、括号、箭头。</p>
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
        <p>已有角色：范同、哲函、陆景、沈颜、芹淄、舟晓、王宜、英语老师、班主任、数学老师、语文老师、你（player）。</p>
      </Section>

      <Section id="o-bg" icon="🖼️" title="背景图设置（外链图床）">
        <p>背景图<b>不放进项目文件夹</b>，而是<b>上传到图床</b>（如 <b>img.fastmirror.net</b>），把得到的<b>图片直链 URL</b> 填进配置：</p>
        <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>把图片上传到图床，复制它的<b>直链 URL</b>（以 https:// 开头、.jpg / .png / .webp 结尾）。</li>
          <li>打开 <b>src/config.ts</b> 的 <b>BACKGROUNDS_CONFIG</b>，键名用中文（剧本里写什么就填什么）：</li>
        </ol>
        <CodeBlock>{`export const BACKGROUNDS_CONFIG: Record<string, string> = {
  '学校门口': 'https://img.fastmirror.net/s/2026/08/06/6a749a3d89145.jpg', // 剧本写「背景：学校门口」
  '军训场地': 'https://img.fastmirror.net/s/2026/08/06/6a749a3c1018d.jpg', // 同一张图可给多个名字
};`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>同一张图给多个背景名用，复制同一个 URL 即可，游戏会<b>自动去重只下载一次</b>。</li>
          <li>新增背景名<b>不用改任何加载代码</b>——开机资源预加载会自动收集新 URL。</li>
          <li>还没填图的背景显示默认蓝色渐变，不会报错。</li>
        </ul>
        <p>📡 详细原理（开机下载 → 缓存 → 离线可玩）见下节「离线运行」。</p>
      </Section>

      <Section id="o-sprite" icon="🎭" title="立绘设置">
        <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>图片放进 <b>src/assets/characters/</b>，命名规则：<b>角色ID_表情.png</b>，如 fanTong_happy.png。</li>
          <li>打开 <b>src/config.ts</b> 的 <b>SPRITES_CONFIG</b>，取消注释并按格式登记。</li>
        </ol>
        <p>表情可选：normal / happy / sad / angry / surprised / shy（剧本里写中文，引擎会自动对应）。缺某张图时，游戏用占位灰块顶替，不影响玩。</p>
        <p>玩家「你」没有立绘（主角默认不显示立绘）。</p>
      </Section>

      <Section id="o-offline" icon="📡" title="离线运行（图床预加载 + Service Worker）">
        <p>游戏<b>依赖外链图床</b>显示图片，但不会一直联网。靠两个机制做到「进入后完全离线」：</p>
        <CodeBlock>{`第 1 次打开（联网）：加载画面逐张下载图床图片 → 存浏览器缓存 → 转本地地址
第 2 次以后（离线）：加载画面从缓存秒读 → 游戏全程用本地地址，不再碰图床
断网刷新（离线）：public/sw.js 把页面本身也缓存 → 照样打开游戏`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>src/engine/AssetLoader.ts</b>：自动收集 config 里所有外链图片（背景+立绘）→ 下载 → 缓存 → 转本地 blob 地址，<b>同一张图只下载一次</b>。</li>
          <li><b>public/sw.js</b>（Service Worker）：缓存页面本身（HTML/JS），断网刷新也能打开；对图床图片还有 no-cors 兜底。</li>
          <li><b>不用维护缓存列表</b>：每次打开加载画面都会检查，新加的背景 URL 会自动补下载。</li>
          <li>⚠️ <b>只有第一次打开需要联网</b>（要下载图片）；之后游玩、刷新都是离线的。</li>
          <li>💡 本地 `npm run dev` 同样走预加载；但「断网刷新也能开」要<b>部署上线后</b>访问部署网址，SW 才会生效。</li>
        </ul>
      </Section>

      <Section id="o-minigame" icon="🎵" title="蹲起音游判定设置">
        <p>蹲起音游的判定松紧，改 <b>src/components/minigames/SquatRhythmGame.tsx</b> 顶部的三个常量：</p>
        <CodeBlock>{`const HIT_ZONE = 72;          // 判定窗口：音符进入该范围后按键才开始判定（越大越早反应）
const PERFECT_ZONE = 44;     // 命中窗口：音符中心距判定线 ≤ 该值算命中（越大越容易中）
const HOLD_EARLY_GRACE = 40; // 长按宽容提前量：底端距判定线 40px 内提前按住允许`}</CodeBlock>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li>数值越大越宽松。<b>当前已放宽一档</b>：PERFECT_ZONE 26→44、HIT_ZONE 60→72、长按新增 40px 宽容提前量。</li>
          <li>⭐ <b>「提前按 = MISS」机制保留</b>：普通音符超出命中窗口（44px）就按 → 仍 MISS；长按超出宽容范围（40px）就按住 → 仍 MISS。只是把「太早」的线放宽了。</li>
          <li>想再松/再紧，只调这三个数字，不用改任何逻辑。</li>
        </ul>
      </Section>

      <Section id="o-other" icon="⚙️" title="其他设置">
        <p>都在 <b>src/config.ts</b> 的 <b>GAME_CONFIG</b> 里：</p>
        <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
          <li><b>textSpeed</b> —— 打字速度（数字越小越快，40 默认）。</li>
          <li><b>saveSlots</b> —— 存档槽数量。</li>
          <li><b>firstScene</b> —— 游戏开场第一个场景的名字（<b>必须和剧本里「场景：」完全一样</b>）。</li>
          <li><b>initialSelfValue</b> —— 自我值初始值（0~100）。</li>
          <li><b>initialSatiety</b> —— 饱食度初始值（-100~100，默认 100）。</li>
          <li><b>initialHydration</b> —— 水合度初始值（-100~100，默认 100）。</li>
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
          <li><b>「你」说的话没显示名字？</b>正常的——「你」显示的是玩家输入的名字；如果是纯空白，检查标题画面有没有输入名字。</li>
          <li><b>「？？？」没生效？</b>确认写的是「角色名（？？？）：台词」且括号在名字后面。写成了「角色名：？？？台词」就不算。</li>
          <li><b>如果/否则不跳转？</b>确认「如果（条件）：场景名」的括号、冒号、场景名都对；条件写法参考「如果（多）否则」章节。</li>
          <li><b>玩到「第一天完」卡住了？</b>是「第一天_完」的「下一场：」指向的场景还不存在。把它改成存在的场景名，或新写一个对应 txt。</li>
          <li><b>某句台词没显示？</b>大概率是那行的冒号写错了（只认中文「：」）。</li>
          <li><b>英语老师和班主任好感对不上？</b>她俩是同步的，给一个加另一个也会加；如果对不上，多半是剧本里给两人各写了一份效果（重复加了）。</li>
          <li><b>好感度效果没生效？</b>效果只能写在<b>场景行</b>（进入自动生效）或<b>选项行</b>（选中生效）。独立成一行会被忽略，写在台词里会变成正文显示。效果括号前<b>加不加空格都行</b>。</li>
          <li><b>饱食度 / 水合度没生效？</b>写法：<b>（饱食度±数值）</b>、<b>（水合度±数值）</b>（不带冒号，<b>冒号不能加</b>，加了不生效），只能写在场景行或选项行。初始 100，范围 -100~100，会自动封顶。</li>
          <li><b>打开一直停在加载画面？</b>说明图床图片还在下载（第一次打开会联网下载）。一直卡住的话，检查网络能否访问 img.fastmirror.net。</li>
          <li><b>断网了还能玩吗？</b>进入游戏后完全离线可玩（图片已缓存）；部署上线后断网刷新也能打开（SW 缓存了页面）。</li>
          <li><b>新增的背景图没显示？</b>确认 URL 填进了 config.ts 的 BACKGROUNDS_CONFIG、且图床直链能直接打开；新 URL 会在下一次打开时自动下载。</li>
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
// 🔊（语法检测器已移除，改用严格语法）
// ============================================================

export default function DeveloperMode({ onBack }: DeveloperModeProps) {
  const [tab, setTab] = useState<'contrib' | 'owner' | 'prompt'>('contrib');
  // 🛡️ 兼容模式手动开关：自动检测到 WebView/套壳时默认开启，这里可随时手动开/关
  const [compatOn, setCompatOn] = useState<boolean>(() => isCompatMode());

  // 监听兼容模式变化（外部/URL 变化时同步 UI）
  useEffect(() => subscribeCompat(() => setCompatOn(isCompatMode())), []);

  const toggleCompat = () => {
    const next = !compatOn;
    setCompatEnabled(next);
    setCompatOn(next); // 立即反馈 UI
  };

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
            style={tab === 'prompt' ? tabActive : btn}
            onClick={() => setTab('prompt')}
            whileTap={{ scale: 0.96 }}
          >
            📋 语法检查提示词
          </motion.button>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <motion.button
            onClick={toggleCompat}
            whileTap={{ scale: 0.95 }}
            title="🛡️ 兼容模式：关闭玻璃模糊特效 + 降低音游粒子特效，规避部分安卓浏览器/WebView 的局部黑屏、内容扩散、渲染异常。可随时开关（会记住）。"
            style={{
              padding: '8px 14px',
              background: compatOn ? 'rgba(34,197,94,0.35)' : 'rgba(255,255,255,0.3)',
              color: compatOn ? 'rgba(255,255,255,0.98)' : 'rgba(0,0,0,0.7)',
              border: `1px solid ${compatOn ? 'rgba(34,197,94,0.6)' : 'rgba(255,255,255,0.5)'}`,
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
            }}
          >
            {compatOn ? '🛡️ 兼容模式：开' : '🛡️ 兼容模式：关'}
          </motion.button>
          <motion.button style={backBtn} onClick={onBack} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            ← 返回标题
          </motion.button>
        </div>
      </div>

      {/* 内容区 */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 20px 24px', zIndex: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 880, margin: '0 auto' }}>
          <TableOfContents items={tab === 'contrib' ? CONTRIB_TOC : tab === 'owner' ? OWNER_TOC : PROMPT_TOC} />
          {tab === 'contrib' ? <ContribTutorial /> : tab === 'owner' ? <OwnerTutorial /> : <PromptTutorial />}
        </div>
      </div>
    </div>
  );
}
