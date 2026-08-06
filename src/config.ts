// src/config.ts
//
// ============================================================
// 【游戏设置中心】
// 这里集中了所有你可能想改的设置
// 你可以大胆改这个文件，不会影响游戏逻辑
// ============================================================


// ============================================================
// 📋 角色设置
// 改这里：角色的名字、在对话框里显示的颜色
//
// 颜色格式：'#十六进制颜色'
// 可以去这里挑颜色：https://colorpicker.me/
// ============================================================
export const CHARACTERS_CONFIG = {
  fanTong:  { name: '范同',  color: '#FF8C42' }, // 橙色，开朗爱说话
  zheFu:    { name: '哲函',  color: '#4A90D9' }, // 蓝色，话少但不冷漠
  luJing:   { name: '陆景',  color: '#F06292' }, // 粉色，活泼爱交朋友
  shenYan:  { name: '沈颜',  color: '#9C6FBA' }, // 紫色，安静低调
  qinZi:    { name: '芹淄',  color: '#4CAF7D' }, // 绿色，可靠有担当
  zhouXiao: { name: '舟晓',  color: '#78909C' }, // 灰蓝色（暂未出场）
  wangYi:   { name: '王宜',  color: '#E57373' }, // 红色，爱热闹活泼
  englishTeacher: { name: '英语老师', color: '#26C6DA' }, // 青色，英语老师
  headTeacher:    { name: '班主任',   color: '#26C6DA' }, // 青色，与英语老师同色（好感度同步）
  mathTeacher:    { name: '数学老师', color: '#AB47BC' }, // 紫色，数学老师
  chineseTeacher: { name: '语文老师', color: '#8D6E63' }, // 棕色，语文老师
  player:         { name: '你',       color: '#FFFFFF' }, // 白色，玩家（没有好感度）
};


// ============================================================
// 🎮 游戏数值设置
// ============================================================
export const GAME_CONFIG = {
  // 打字速度：每个字之间的间隔，单位毫秒
  // 数字越小越快，40 是默认值，20 是很快，60 是慢
  textSpeed: 40,

  // 存档槽数量（默认 10 个）
  saveSlots: 10,

  // 游戏从哪个场景开始（通常不需要改）
  // 注意：要和剧本里的「场景：」名字完全一样
  firstScene: '第一天_早晨_学校门口',

  // 自我值初始值（0-100之间）
  initialSelfValue: 50,
};


// ============================================================
// 🏁 结局设置
// 改这里：每个结局显示的标题
// ============================================================
export const ENDINGS_CONFIG = {
  ending_best:                 { title: '「自己的圈子」' },
  ending_all_friends_lost_self: { title: '「全员好友」' },
  ending_lonely:               { title: '「一个人也挺好」' },
  ending_normal:               { title: '「普通的一学期」' },
};


// ============================================================
// 🖼️ 背景图片设置
// 改这里：剧本里写的背景名字 对应 哪个图片文件
//
// 图片放在：src/assets/backgrounds/ 文件夹里
// 支持 .jpg / .png / .webp
//
// 例：剧本里写「背景：学校门口」
//     这里就要有「学校门口」这一行
// ============================================================
// 有图片后，按下面格式取消注释：
// import morningSchool from './assets/backgrounds/morning_school.jpg?url';
export const BACKGROUNDS_CONFIG: Record<string, string> = {
  // '学校门口':    morningSchool,
  // '教室':         教室图片变量名,
  // '操场':         操场图片变量名,
  // '傍晚校门口':   傍晚校门图片变量名,
};
// 还没有图片时，所有背景都显示默认蓝色渐变，不会报错


// ============================================================
// 🎭 立绘图片设置
// 改这里：每个角色的立绘图片
//
// 图片放在：src/assets/characters/ 文件夹里
// 命名规则：角色ID_表情.png
// 例：fanTong_happy.png、fanTong_normal.png
//
// 表情可选：normal / happy / sad / angry / surprised / shy
// ============================================================
export const SPRITES_CONFIG: Record<string, Record<string, string>> = {
  // 目前没有立绘，等你放好图片再来解注释
  // fanTong: {
  //   normal:  '/src/assets/characters/fanTong_normal.png',
  //   happy:   '/src/assets/characters/fanTong_happy.png',
  // },
};
