// src/data/day01.ts

import { registerScenes } from '../store/gameStore';
import type { Scene } from '../types/game';

const day01Scenes: Scene[] = [

  {
    id: 'day01_morning_start',
    lines: [
      {
        character: 'narrator',
        text: '九月初，七年级开学第一天。',
        background: 'morning_school',
      },
      {
        character: 'narrator',
        text: '校门口堵着人，家长、学生、拖着行李箱的、拿着报到单的，乱哄哄的。',
      },
      {
        character: 'inner',
        text: '比想象中大。',
      },
      {
        character: 'narrator',
        text: '你站在人群里，顺着指示牌找到七年级二班，推开教室门。',
      },
      {
        character: 'narrator',
        text: '里面已经坐了一半人，有人在玩手机，有人东张西望，有人跟旁边已经认识的人说话。',
      },
      {
        character: 'inner',
        text: '不认识任何人。',
      },
      {
        character: 'inner',
        text: '正常，大家都不认识。',
      },
      {
        character: 'narrator',
        text: '你找了个靠窗的位置坐下，把书包放好，然后看着窗外发了一会儿呆。',
      },
      {
        character: 'inner',
        text: '初中了。想不想试着……多认识一些人？',
      },
      {
        character: 'inner',
        text: '以前朋友就那么几个，后来慢慢各上各的学，联系也少了。',
      },
      {
        character: 'inner',
        text: '也不是不想有朋友，就是……不太知道怎么开始。',
      },
    ],
    next: 'day01_morning_fanTong',
  },

  {
    id: 'day01_morning_fanTong',
    lines: [
      {
        character: 'narrator',
        text: '还没想完，旁边椅子腿在地板上划出一声响，有人坐了过来。',
      },
      {
        character: 'fanTong',
        text: '哈，这位置没人吧？我坐这儿了啊。',
        expression: 'happy',
      },
      {
        character: 'narrator',
        text: '男生往椅背上一靠，扫了一圈教室，然后转过来看你，咧嘴笑。',
      },
      {
        character: 'fanTong',
        text: '我叫范同。你呢？',
        expression: 'happy',
      },
      {
        character: 'narrator',
        text: '很自然，像是在问今天天气怎么样。',
      },
    ],
    choices: [
      {
        text: '回他，感觉这人挺好聊的',
        next: 'day01_morning_fanTong_friendly',
        effects: [{ type: 'affinity', target: 'fanTong', value: 5 }],
      },
      {
        text: '报了名字，没有多说什么',
        next: 'day01_morning_fanTong_neutral',
        effects: [{ type: 'affinity', target: 'fanTong', value: 2 }],
      },
    ],
  },

  {
    id: 'day01_morning_fanTong_friendly',
    lines: [
      {
        character: 'narrator',
        text: '你报了名字，顺口接了一句。',
      },
      {
        character: 'fanTong',
        text: '哈，我也是！不过没事，认识不就完了。你哪里人？',
        expression: 'happy',
      },
      {
        character: 'narrator',
        text: '两个人聊了几句，他话题跳得很快，从住在哪里跳到喜欢什么游戏跳到中午食堂怎么样。',
      },
      {
        character: 'inner',
        text: '还挺好聊的。',
      },
    ],
    next: 'day01_morning_luJing',
  },

  {
    id: 'day01_morning_fanTong_neutral',
    lines: [
      {
        character: 'narrator',
        text: '你说了名字。',
      },
      {
        character: 'fanTong',
        text: '好名字。',
        expression: 'normal',
      },
      {
        character: 'narrator',
        text: '然后他转过去跟前排的人搭话了，很快就笑成一团。',
      },
      {
        character: 'inner',
        text: '他好像不需要话题，走到哪里都能聊起来。',
      },
    ],
    next: 'day01_morning_luJing',
  },

  {
    id: 'day01_morning_luJing',
    lines: [
      {
        character: 'narrator',
        text: '早课还没开始，教室里闹哄哄的，有人在传纸条问旁边的人叫什么名字。',
      },
      {
        character: 'narrator',
        text: '一个女生走到你旁边，弯下腰，很自然地问：',
      },
      {
        character: 'luJing',
        text: '同学你好，我叫陆景，你呢？认识一下！',
        expression: 'happy',
      },
      {
        character: 'narrator',
        text: '笑得很灿烂，你有一秒没反应过来。',
      },
      {
        character: 'inner',
        text: '她……是在跟我说话？',
      },
    ],
    choices: [
      {
        text: '回应她，顺着聊了几句',
        next: 'day01_morning_luJing_friendly',
        effects: [{ type: 'affinity', target: 'luJing', value: 5 }],
      },
      {
        text: '报了名字，没太接话',
        next: 'day01_morning_luJing_neutral',
        effects: [{ type: 'affinity', target: 'luJing', value: 1 }],
      },
    ],
  },

  {
    id: 'day01_morning_luJing_friendly',
    lines: [
      {
        character: 'narrator',
        text: '两个人聊了一会儿，她很会带着人说话，问一个接一个，但不让人觉得烦。',
      },
      {
        character: 'luJing',
        text: '太好了，以后我们就是朋友啦！',
        expression: 'happy',
      },
      {
        character: 'inner',
        text: '……"朋友"这个词她说得很随便。',
      },
      {
        character: 'inner',
        text: '但也没什么不好。',
      },
    ],
    next: 'day01_morning_zheFu',
  },

  {
    id: 'day01_morning_luJing_neutral',
    lines: [
      {
        character: 'narrator',
        text: '说了名字，她"哦"了一声，笑了笑，转身去跟别人打招呼了。',
      },
      {
        character: 'narrator',
        text: '你看了一眼，她走到哪里都能聊起来，每个人脸上都有反应。',
      },
      {
        character: 'inner',
        text: '她对谁都这样。',
      },
    ],
    next: 'day01_morning_zheFu',
  },

  {
    id: 'day01_morning_zheFu',
    lines: [
      {
        character: 'narrator',
        text: '早课铃响之前，你起身去倒了杯热水，回来的时候路过教室后排。',
      },
      {
        character: 'narrator',
        text: '角落里坐着一个男生，课本摊开在桌上，不知道在看什么，没有看周围。',
      },
      {
        character: 'narrator',
        text: '周围几个同学在互相介绍，他没有参与，也没有那种刻意回避的感觉，就是……不在这条道上。',
      },
      {
        character: 'inner',
        text: '不太好接近的样子。',
      },
      {
        character: 'inner',
        text: '但第一印象也不一定准。',
      },
    ],
    choices: [
      {
        text: '走过去打个招呼，就当认识一下',
        next: 'day01_morning_zheFu_approach',
        effects: [{ type: 'affinity', target: 'zheFu', value: 8 }],
      },
      {
        text: '算了，他看起来不需要别人搭话',
        next: 'day01_morning_zheFu_skip',
        effects: [{ type: 'affinity', target: 'zheFu', value: 0 }],
      },
    ],
  },

  {
    id: 'day01_morning_zheFu_approach',
    lines: [
      {
        character: 'narrator',
        text: '你走过去，停在他桌边。',
      },
      {
        character: 'narrator',
        text: '「你好，我叫{player}。」',
      },
      {
        character: 'narrator',
        text: '男生抬起头，看了你一眼。',
      },
      {
        character: 'zheFu',
        text: '哲函。',
        expression: 'normal',
      },
      {
        character: 'narrator',
        text: '两个字，然后低下头继续看书。',
      },
      {
        character: 'inner',
        text: '……就这样？',
      },
      {
        character: 'inner',
        text: '不过他眼神没有不耐烦，可能就是不太会聊天。',
      },
    ],
    next: 'day01_morning_shenYan',
  },

  {
    id: 'day01_morning_zheFu_skip',
    lines: [
      {
        character: 'narrator',
        text: '你收回目光，回到自己的位置。',
      },
      {
        character: 'inner',
        text: '有些人可能就是喜欢自己待着。',
      },
      {
        character: 'inner',
        text: '也没什么不好。',
      },
    ],
    next: 'day01_morning_shenYan',
  },

  {
    id: 'day01_morning_shenYan',
    lines: [
      {
        character: 'narrator',
        text: '早课开始，班主任让大家挨个站起来说说自己的名字和来自哪里，就是简单认识一下。',
      },
      {
        character: 'narrator',
        text: '大部分人都说得顺溜，有人顺带说了个冷笑话，引来一片笑声。',
      },
      {
        character: 'narrator',
        text: '轮到靠窗那排一个女生。她站起来，停了一下。',
      },
      {
        character: 'shenYan',
        text: '沈颜。本地人。',
        expression: 'shy',
      },
      {
        character: 'narrator',
        text: '然后坐下了。',
      },
      {
        character: 'narrator',
        text: '有人小声笑了，她没抬头，在本子上写着什么，不像是在意，就是不想多说。',
      },
      {
        character: 'inner',
        text: '……跟我有点像。',
      },
    ],
    next: 'day01_morning_qinZi',
  },

  {
    id: 'day01_morning_qinZi',
    lines: [
      {
        character: 'narrator',
        text: '自我介绍结束，班主任说今天先临时指定一个班长，处理一些开学的杂事。',
      },
      {
        character: 'narrator',
        text: '点了一个男生的名字。',
      },
      {
        character: 'qinZi',
        text: '好。',
        expression: 'normal',
      },
      {
        character: 'narrator',
        text: '站起来，应了一声，坐下。',
      },
      {
        character: 'narrator',
        text: '没有推辞，没有表现得很高兴，就是接下了。',
      },
      {
        character: 'inner',
        text: '芹淄。看起来靠谱。',
      },
    ],
    next: 'day01_afternoon_start',
  },

  {
    id: 'day01_afternoon_start',
    lines: [
      {
        character: 'narrator',
        text: '下午排课，发课本，老师挨个进来做自我介绍，说说这学期的要求。',
        background: 'afternoon_classroom',
      },
      {
        character: 'narrator',
        text: '说了什么你没怎么记住，窗外的操场一直在分神。',
      },
      {
        character: 'narrator',
        text: '第三节课下课，你去了操场。',
      },
    ],
    next: 'day01_afternoon_wangYi',
  },

  {
    id: 'day01_afternoon_wangYi',
    lines: [
      {
        character: 'narrator',
        text: '操场上已经有不少人，跑步的，踢球的，三三两两站着聊天的。',
        background: 'afternoon_playground',
      },
      {
        character: 'narrator',
        text: '靠近主席台那边有一群人围成一圈，笑声很大。',
      },
      {
        character: 'narrator',
        text: '走近了才看清，是在玩丢手绢。一个女生跑来跑去，把整个圈子搞得很热闹。',
      },
      {
        character: 'wangYi',
        text: '来一个！就差一个人了！',
        expression: 'happy',
      },
      {
        character: 'narrator',
        text: '她看到站在旁边的你，直接招手。',
      },
      {
        character: 'inner',
        text: '……我只是路过。',
      },
    ],
    choices: [
      {
        text: '加进去，反正没事',
        next: 'day01_afternoon_wangYi_join',
        effects: [
          { type: 'affinity', target: 'wangYi', value: 8 },
          { type: 'self', value: -3 },
        ],
      },
      {
        text: '摆摆手，找个安静的地方坐着',
        next: 'day01_afternoon_wangYi_skip',
        effects: [
          { type: 'affinity', target: 'wangYi', value: 0 },
          { type: 'self', value: 3 },
        ],
      },
    ],
  },

  {
    id: 'day01_afternoon_wangYi_join',
    lines: [
      {
        character: 'narrator',
        text: '你走了过去，加进了圈子。',
      },
      {
        character: 'wangYi',
        text: '太好了！你叫什么？',
        expression: 'happy',
      },
      {
        character: 'narrator',
        text: '说了名字，她重复了一遍，然后游戏就开始了，没时间多聊。',
      },
      {
        character: 'narrator',
        text: '跑了几圈，你笑了，有点不像自己平时的状态。',
      },
      {
        character: 'inner',
        text: '……她是真的喜欢这些，不是装的。',
      },
    ],
    next: 'day01_evening_start',
  },

  {
    id: 'day01_afternoon_wangYi_skip',
    lines: [
      {
        character: 'narrator',
        text: '你摆了摆手，找了棵树坐到树荫下。',
      },
      {
        character: 'narrator',
        text: '那边的笑声断断续续传过来。',
      },
      {
        character: 'inner',
        text: '不是不想玩，就是……融进去要花力气。',
      },
      {
        character: 'inner',
        text: '今天已经说了不少话了。',
      },
    ],
    next: 'day01_evening_start',
  },

  {
    id: 'day01_evening_start',
    lines: [
      {
        character: 'narrator',
        text: '放学。',
        background: 'evening_school_gate',
      },
      {
        character: 'narrator',
        text: '人从教室里涌出来，走廊一下子挤满了，你等了一会儿，等人少了再出去。',
      },
      {
        character: 'narrator',
        text: '校门口还有家长在等，接到人的一拨一拨走掉。',
      },
      {
        character: 'narrator',
        text: '你一个人走，不急。',
      },
      {
        character: 'inner',
        text: '今天认识了几个人。范同，陆景，沈颜，芹淄，王宜……',
      },
      {
        character: 'inner',
        text: '认识归认识，算不上朋友。',
      },
      {
        character: 'inner',
        text: '但也是开始了。',
      },
      {
        character: 'narrator',
        text: '秋天的傍晚，风里有一点凉，走着走着出了汗也不觉得热。',
      },
      {
        character: 'inner',
        text: '初中，就这么开始了。',
      },
    ],
    next: 'day01_end',
  },

  {
    id: 'day01_end',
    lines: [
      {
        character: 'narrator',
        text: '─── 第一天 完 ───',
      },
    ],
    next: 'day02_morning_start',
  },
];

registerScenes(day01Scenes);

export default day01Scenes;