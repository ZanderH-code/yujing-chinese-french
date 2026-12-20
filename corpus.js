/* 语镜 · 个人语料库演示内容
   默认条目存于浏览器 localStorage；任何人输入的中文只在本机匹配，不会上传。 */
const SEED_CORPUS = [
  {
    id: 'cat-nickname',
    title: '小臭猫',
    chinese: '我有时候会叫我的猫“小臭猫”：它淘气得让我头疼，但我又特别喜欢它。',
    keys: ['小臭猫', '臭猫', '淘气猫', '调皮猫', '我的猫', '猫又闹', '猫太调皮'],
    contexts: ['affectionate', 'social', 'formal'],
    variants: [
      {
        context: 'affectionate',
        label: '亲昵 · 日常',
        french: 'Ma petite crapule !',
        note: '带着笑叫它“小淘气”或“小坏蛋”，保留了又嫌又爱的感觉。这里的亲昵来自昵称语境；单独的 crapule 也可能是贬义。',
        patterns: [
          { form: 'petit / petite + 名词', meaning: '用“小小的……”把责怪软化成亲昵昵称。', example: 'ma petite crapule' },
          { form: 'ma / mon + 名词', meaning: '所有格常用来表达亲密关系；按后面的法语名词选阴阳性。', example: 'ma petite crapule' }
        ]
      },
      {
        context: 'social',
        label: '活泼 · 夸张',
        french: 'Espèce de petite crapule, va !',
        note: '像逮到它闯祸后笑着喊一句“小坏蛋你呀！”；语气靠亲昵关系和语调成立，别对不熟的人使用。',
        patterns: [
          { form: 'Espèce de + 名词', meaning: '口语里的“你这个……”，可嗔怪也可亲昵，语气决定效果。', example: 'Espèce de petite crapule !' },
          { form: '… , va !', meaning: '句末 va 可加强熟人之间的随口嗔怪。', example: 'Petite crapule, va !' }
        ]
      },
      {
        context: 'formal',
        label: '克制 · 对外讲述',
        french: 'Mon chat a encore fait des siennes.',
        note: '对别人讲猫又淘气时，用 faire des siennes（又闯祸、又搞出点事）自然转达“小坏蛋”的意思，不硬翻昵称。',
        patterns: [
          { form: 'faire des siennes', meaning: '熟人间说某人又做出惯常的淘气事；这里用在猫身上。', example: 'Mon chat a encore fait des siennes.' }
        ]
      }
    ],
    source: {
      label: 'Académie française：称呼动物时 “petite crapule” 可作亲昵称呼',
      url: 'https://www.academie-francaise.fr/voyous-chenapans-et-coquins'
    }
  },
  {
    id: 'cold-and-warm-food',
    title: '天冷，想吃热乎的',
    chinese: '今天天儿可真冷啊，我想吃点热乎的东西！',
    keys: ['今天天儿可真冷', '天气这么冷', '冷得想吃', '冷天想吃', '想吃点热乎的', '热乎的东西'],
    contexts: ['casual', 'formal', 'social'],
    variants: [
      {
        context: 'casual',
        label: '自然 · 闲聊',
        french: 'Il fait un froid de canard aujourd’hui ! J’ai envie de manger un truc bien chaud.',
        note: '很日常。前半句不是“鸭子冷”，而是法语里说天气特别冷的熟语；后半句的 un truc 是随口的“点什么东西”。',
        patterns: [
          { form: 'Il fait un froid de canard !', meaning: '天气冷得厉害；熟语，适合日常聊天。', example: 'Il fait un froid de canard aujourd’hui !' },
          { form: 'J’ai envie de + infinitif', meaning: '“我想做……”；de 后面接动词原形。', example: 'J’ai envie de manger…' },
          { form: 'un truc bien + adjectif', meaning: '口语“一个挺……的东西”；bien 加强描述。', example: 'un truc bien chaud' }
        ]
      },
      {
        context: 'social',
        label: '活泼 · 夸张',
        french: 'Brrr, il caille aujourd’hui ! J’ai trop envie d’un bon truc bien chaud.',
        note: '更放开、更像朋友间吐槽天气。il caille 很口语，意思是“冷死了”；J’ai trop envie 加强“好想要”。',
        patterns: [
          { form: 'Il caille !', meaning: '很口语地说“冷死了 / 冻得慌”。', example: 'Brrr, il caille aujourd’hui !' },
          { form: 'J’ai trop envie de + nom', meaning: '口语“我太想要……了”。', example: 'J’ai trop envie d’un bon truc chaud.' }
        ]
      },
      {
        context: 'formal',
        label: '克制 · 礼貌',
        french: 'Il fait vraiment froid aujourd’hui. J’aimerais manger quelque chose de bien chaud.',
        note: '语气收敛，避免 un truc / il caille 这类随意说法；适合不熟悉的人或比较正式的场合。',
        patterns: [
          { form: 'J’aimerais + infinitif', meaning: '比 J’ai envie de 更礼貌、克制的“我想……”。', example: 'J’aimerais manger…' },
          { form: 'quelque chose de + adjectif', meaning: '“某种……的东西”；形容词前用 de。', example: 'quelque chose de bien chaud' }
        ]
      }
    ],
    source: {
      label: 'Larousse：un froid de canard = 很强烈的寒冷',
      url: 'https://www.larousse.fr/dictionnaires/francais/froid/35351'
    }
  }
];

const CORPUS_CONTEXTS = [
  { id: 'affectionate', label: '亲昵日常', icon: '♡' },
  { id: 'casual', label: '自然闲聊', icon: '◌' },
  { id: 'social', label: '活泼放开', icon: '✳' },
  { id: 'formal', label: '礼貌克制', icon: '⌂' }
];
