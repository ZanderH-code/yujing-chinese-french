/* 语镜 · 数据层：普通话 vs 法语（法国）音系对照
   记音：普通话按北京音，法语按现代标准法语（巴黎一带）。
   tag: same 可直接迁移 / near 近似需微调 / trap 易混陷阱 / only 母语独有 */

const TAGS = {
  same: { label: '可直接迁移', short: '可直接用', color: '#1e7a56' },
  near: { label: '近似，稍作微调', short: '近似', color: '#2c5fa8' },
  trap: { label: '易混陷阱', short: '陷阱', color: '#b3541e' },
  only: { label: '单语独有', short: '独有', color: '#6b4fa3' }
};

/* 中文声母 21 */
const ZH_INITIALS = [
  { s: 'b', ipa: 'p', place: '双唇', manner: '清·不送气·塞音', tag: 'trap', hint: '≈ 法语 p，不是法语 b',
    note: '拼音 b 声带不振动；法语 b 是浊音，必须有嗡振感。「爸 bà」在法国人耳朵里接近 pas。',
    ex: [{ t: '爸', r: 'bà' }] },
  { s: 'p', ipa: 'pʰ', place: '双唇', manner: '清·送气·塞音', tag: 'near', hint: '≈ 法语 p',
    note: '法语 /p/ 在词首本来就会自然送气；不用刻意「喷气」，也别把它读成浊音。',
    ex: [{ t: '怕', r: 'pà' }] },
  { s: 'm', ipa: 'm', place: '双唇', manner: '鼻音', tag: 'same', hint: '= 法语 m', ex: [{ t: '妈', r: 'mā' }] },
  { s: 'f', ipa: 'f', place: '唇齿', manner: '清·擦音', tag: 'same', hint: '= 法语 f', ex: [{ t: '发', r: 'fā' }] },
  { s: 'd', ipa: 't', place: '齿龈', manner: '清·不送气·塞音', tag: 'trap', hint: '≈ 法语 t，不是法语 d',
    note: '法语 d 是浊音。「大 dà」听起来像法语 tas，不像 date。', ex: [{ t: '大', r: 'dà' }] },
  { s: 't', ipa: 'tʰ', place: '齿龈', manner: '清·送气·塞音', tag: 'near', hint: '≈ 法语 t', ex: [{ t: '他', r: 'tā' }] },
  { s: 'n', ipa: 'n', place: '齿龈', manner: '鼻音', tag: 'same', hint: '= 法语 n',
    note: '法语词尾 n 往往只让元音鼻化、自己不出声（bon）；中文的 n 一定发出来。', ex: [{ t: '你', r: 'nǐ' }] },
  { s: 'l', ipa: 'l', place: '齿龈', manner: '边音', tag: 'near', hint: '≈ 法语 l',
    note: '法语 l 舌尖更靠前、更「紧」，不要压成中文的软 l。', ex: [{ t: '来', r: 'lái' }] },
  { s: 'g', ipa: 'k', place: '软腭', manner: '清·不送气·塞音', tag: 'trap', hint: '≈ 法语 k，不是法语 g',
    note: '法语 g 是浊音。', ex: [{ t: '高', r: 'gāo' }] },
  { s: 'k', ipa: 'kʰ', place: '软腭', manner: '清·送气·塞音', tag: 'near', hint: '≈ 法语 k', ex: [{ t: '看', r: 'kàn' }] },
  { s: 'h', ipa: 'x', place: '软腭/喉', manner: '清·擦音', tag: 'trap', hint: '法语没有这个音',
    note: '别用 h 代替法语 r /ʁ/——那是小舌音。', ex: [{ t: '好', r: 'hǎo' }] },
  { s: 'j', ipa: 'tɕ', place: '硬腭（舌面）', manner: '清·不送气·塞擦音', tag: 'only', hint: '法语没有',
    note: '法语无塞擦音，也无舌面音。', ex: [{ t: '家', r: 'jiā' }] },
  { s: 'q', ipa: 'tɕʰ', place: '硬腭（舌面）', manner: '清·送气·塞擦音', tag: 'only', hint: '法语没有',
    ex: [{ t: '去', r: 'qù' }] },
  { s: 'x', ipa: 'ɕ', place: '硬腭（舌面）', manner: '清·擦音', tag: 'only', hint: '≠ 法语 ch /ʃ/',
    note: 'x 比法语 ch 更靠前（硬腭），嘴角别拢圆。', ex: [{ t: '小', r: 'xiǎo' }] },
  { s: 'zh', ipa: 'ʈʂ', place: '卷舌', manner: '清·不送气·塞擦音', tag: 'only', hint: '法语没有', ex: [{ t: '中', r: 'zhōng' }] },
  { s: 'ch', ipa: 'ʈʂʰ', place: '卷舌', manner: '清·送气·塞擦音', tag: 'only', hint: '法语没有', ex: [{ t: '吃', r: 'chī' }] },
  { s: 'sh', ipa: 'ʂ', place: '卷舌', manner: '清·擦音', tag: 'only', hint: '法语没有', ex: [{ t: '是', r: 'shì' }] },
  { s: 'r', ipa: 'ʐ', place: '卷舌', manner: '浊·擦音', tag: 'only', hint: '≠ 法语 j /ʒ/，也 ≠ 法语 r',
    note: '卷舌浊擦音。和法语 jour 的 j 位置完全不同。', ex: [{ t: '人', r: 'rén' }] },
  { s: 'z', ipa: 'ts', place: '齿龈', manner: '清·不送气·塞擦音', tag: 'only', hint: '≠ 法语 z /z/',
    note: '拼音 z 是 [ts]，法语 z 是 [z]——两回事。', ex: [{ t: '在', r: 'zài' }] },
  { s: 'c', ipa: 'tsʰ', place: '齿龈', manner: '清·送气·塞擦音', tag: 'only', hint: '法语没有', ex: [{ t: '菜', r: 'cài' }] },
  { s: 's', ipa: 's', place: '齿龈', manner: '清·擦音', tag: 'same', hint: '= 法语 s', ex: [{ t: '三', r: 'sān' }] }
];

/* 中文韵母 35 */
const ZH_FINALS = [
  { s: 'a', ipa: 'a', tag: 'same', hint: '= 法语 a', ex: [{ t: '妈', r: 'mā' }] },
  { s: 'o', ipa: 'o', tag: 'near', hint: '≈ 法语 o', note: '作韵母时只在「哦」等感叹词里；bo/po/mo/fo 实际带 u 介音，读 [pwo]。', ex: [{ t: '哦', r: 'ó' }] },
  { s: 'e', ipa: 'ɤ', tag: 'only', hint: '法语没有', note: '不是法语 e /ə/，也不是 eu /ø/。法语母语者常听成「饿」带鼻音感。', ex: [{ t: '饿', r: 'è' }] },
  { s: 'i', ipa: 'i', tag: 'same', hint: '= 法语 i', note: '在 z/c/s 后读 [ɿ]，在 zh/ch/sh/r 后读 [ʅ]。', ex: [{ t: '米', r: 'mǐ' }] },
  { s: 'u', ipa: 'u', tag: 'same', hint: '= 法语 ou', ex: [{ t: '不', r: 'bù' }] },
  { s: 'ü', ipa: 'y', tag: 'same', hint: '★ = 法语 u', note: '同一个音：舌位像 i，嘴唇收圆。', ex: [{ t: '女', r: 'nǚ' }] },
  { s: 'ai', ipa: 'aɪ', tag: 'only', hint: '法语没有双元音', ex: [{ t: '爱', r: 'ài' }] },
  { s: 'ei', ipa: 'eɪ', tag: 'only', hint: '法语没有双元音', ex: [{ t: '黑', r: 'hēi' }] },
  { s: 'ao', ipa: 'ɑʊ', tag: 'only', hint: '法语没有双元音', ex: [{ t: '好', r: 'hǎo' }] },
  { s: 'ou', ipa: 'oʊ', tag: 'only', hint: '法语没有双元音', ex: [{ t: '走', r: 'zǒu' }] },
  { s: 'an', ipa: 'an', tag: 'trap', hint: '≠ 法语 an /ɑ̃/', note: '中文是「元音+n」，法语是元音本身鼻化、没有 n。', ex: [{ t: '三', r: 'sān' }] },
  { s: 'en', ipa: 'ən', tag: 'trap', hint: '≠ 法语 en /ɑ̃/', ex: [{ t: '很', r: 'hěn' }] },
  { s: 'ang', ipa: 'ɑŋ', tag: 'trap', hint: '≠ 法语 on /ɔ̃/', ex: [{ t: '上', r: 'shàng' }] },
  { s: 'eng', ipa: 'ɤŋ', tag: 'trap', hint: '法语没有 /ŋ/ 韵尾', ex: [{ t: '冷', r: 'lěng' }] },
  { s: 'ong', ipa: 'ʊŋ', tag: 'trap', hint: '≠ 法语 on /ɔ̃/', ex: [{ t: '中', r: 'zhōng' }] },
  { s: 'ia', ipa: 'ja', tag: 'near', hint: '≈ 法语 ya', ex: [{ t: '家', r: 'jiā' }] },
  { s: 'ie', ipa: 'jɛ', tag: 'near', hint: '≈ 法语 yè', ex: [{ t: '谢', r: 'xiè' }] },
  { s: 'iao', ipa: 'jɑʊ', tag: 'only', hint: '双元音', ex: [{ t: '小', r: 'xiǎo' }] },
  { s: 'iu', ipa: 'joʊ', tag: 'only', hint: '实为 iou', ex: [{ t: '六', r: 'liù' }] },
  { s: 'ian', ipa: 'jɛn', tag: 'near', hint: '≈ 法语 ien', note: '这里的 a 读 [ɛ]，不是 [a]。', ex: [{ t: '天', r: 'tiān' }] },
  { s: 'in', ipa: 'in', tag: 'near', hint: '≈ 法语 -ine', ex: [{ t: '心', r: 'xīn' }] },
  { s: 'iang', ipa: 'jɑŋ', tag: 'near', hint: '≈ 法语 yang', ex: [{ t: '想', r: 'xiǎng' }] },
  { s: 'ing', ipa: 'iŋ', tag: 'near', hint: '≈ 法语 -ingue', ex: [{ t: '听', r: 'tīng' }] },
  { s: 'iong', ipa: 'jʊŋ', tag: 'only', hint: '≈ 法语 yong', ex: [{ t: '兄', r: 'xiōng' }] },
  { s: 'ua', ipa: 'wa', tag: 'near', hint: '≈ 法语 oua', ex: [{ t: '花', r: 'huā' }] },
  { s: 'uo', ipa: 'wo', tag: 'near', hint: '≈ 法语 oua/o', ex: [{ t: '说', r: 'shuō' }] },
  { s: 'uai', ipa: 'waɪ', tag: 'only', hint: '双元音', ex: [{ t: '快', r: 'kuài' }] },
  { s: 'ui', ipa: 'weɪ', tag: 'only', hint: '实为 uei', ex: [{ t: '水', r: 'shuǐ' }] },
  { s: 'uan', ipa: 'wan', tag: 'near', hint: '≈ 法语 ouane', ex: [{ t: '关', r: 'guān' }] },
  { s: 'un', ipa: 'wən', tag: 'near', hint: '实为 uen', ex: [{ t: '困', r: 'kùn' }] },
  { s: 'uang', ipa: 'wɑŋ', tag: 'near', hint: '≈ 法语 ouang', ex: [{ t: '光', r: 'guāng' }] },
  { s: 'üe', ipa: 'ɥɛ', tag: 'near', hint: '≈ 法语 huile 开头', note: 'ü 在元音前已是半元音 [ɥ]，和法语 huit 的起点相同。', ex: [{ t: '月', r: 'yuè' }] },
  { s: 'üan', ipa: 'ɥɛn', tag: 'near', hint: '≈ 法语 huen', ex: [{ t: '远', r: 'yuǎn' }] },
  { s: 'ün', ipa: 'yn', tag: 'near', hint: '≈ 法语 une', ex: [{ t: '云', r: 'yún' }] }
];

/* 法语辅音 17（另有 3 个半元音） */
const FR_CONSONANTS = [
  { s: 'p', ipa: 'p', place: '双唇', manner: '清·塞音', tag: 'near', hint: '≈ 中文 p（词首自然送气）', ex: [{ t: 'pas', r: '[pɑ]' }] },
  { s: 'b', ipa: 'b', place: '双唇', manner: '浊·塞音', tag: 'trap', hint: '≠ 中文 b', note: '声带要振动。中文母语者最容易把它读成「爸」的 b。', ex: [{ t: 'bon', r: '[bɔ̃]' }] },
  { s: 't', ipa: 't', place: '齿龈', manner: '清·塞音', tag: 'near', hint: '≈ 中文 t', ex: [{ t: 'tout', r: '[tu]' }] },
  { s: 'd', ipa: 'd', place: '齿龈', manner: '浊·塞音', tag: 'trap', hint: '≠ 中文 d', ex: [{ t: 'deux', r: '[dø]' }] },
  { s: 'k', ipa: 'k', place: '软腭', manner: '清·塞音', tag: 'near', hint: '≈ 中文 k', ex: [{ t: 'car', r: '[kaʁ]' }] },
  { s: 'g', ipa: 'g', place: '软腭', manner: '浊·塞音', tag: 'trap', hint: '≠ 中文 g', ex: [{ t: 'gare', r: '[ɡaʁ]' }] },
  { s: 'f', ipa: 'f', place: '唇齿', manner: '清·擦音', tag: 'same', hint: '= 中文 f', ex: [{ t: 'faire', r: '[fɛʁ]' }] },
  { s: 'v', ipa: 'v', place: '唇齿', manner: '浊·擦音', tag: 'trap', hint: '中文没有', note: '和 f 同嘴形，加声带振动。别读成 w 或 f。', ex: [{ t: 'vie', r: '[vi]' }] },
  { s: 's', ipa: 's', place: '齿龈', manner: '清·擦音', tag: 'same', hint: '= 中文 s', ex: [{ t: 'sur', r: '[syʁ]' }] },
  { s: 'z', ipa: 'z', place: '齿龈', manner: '浊·擦音', tag: 'trap', hint: '≠ 中文 z [ts]', note: '中文没有浊擦音 z。拼音 z 是塞擦音。', ex: [{ t: 'zéro', r: '[zeʁo]' }] },
  { s: 'ch', ipa: 'ʃ', place: '齿龈后', manner: '清·擦音', tag: 'trap', hint: '夹在中文 x 与 sh 之间', note: '不卷舌、舌面也不抬到硬腭。', ex: [{ t: 'chat', r: '[ʃa]' }] },
  { s: 'j', ipa: 'ʒ', place: '齿龈后', manner: '浊·擦音', tag: 'trap', hint: '中文没有', note: '不是中文 r，也不是中文 j。', ex: [{ t: 'jour', r: '[ʒuʁ]' }] },
  { s: 'm', ipa: 'm', place: '双唇', manner: '鼻音', tag: 'same', hint: '= 中文 m', ex: [{ t: 'main', r: '[mɛ̃]' }] },
  { s: 'n', ipa: 'n', place: '齿龈', manner: '鼻音', tag: 'same', hint: '= 中文 n', ex: [{ t: 'noir', r: '[nwaʁ]' }] },
  { s: 'gn', ipa: 'ɲ', place: '硬腭', manner: '鼻音', tag: 'only', hint: '中文没有', note: '舌面顶硬腭的鼻音，像「捏」的声母但更靠后。', ex: [{ t: 'gagner', r: '[ɡaɲe]' }] },
  { s: 'l', ipa: 'l', place: '齿龈', manner: '边音', tag: 'near', hint: '≈ 中文 l', ex: [{ t: 'lire', r: '[liʁ]' }] },
  { s: 'r', ipa: 'ʁ', place: '小舌', manner: '浊·擦音', tag: 'trap', hint: '中文没有', note: '小舌音，不是中文 h。', ex: [{ t: 'rue', r: '[ʁy]' }] },
  { s: 'y', ipa: 'j', place: '硬腭', manner: '半元音', tag: 'near', hint: '≈ 中文 i 介音（家 jiā）', ex: [{ t: 'pied', r: '[pje]' }] },
  { s: 'ou', ipa: 'w', place: '双唇', manner: '半元音', tag: 'same', hint: '≈ 中文 u 介音（我 wǒ）', ex: [{ t: 'oui', r: '[wi]' }] },
  { s: 'u', ipa: 'ɥ', place: '硬腭+双唇', manner: '半元音', tag: 'only', hint: '≈ 中文 ü 介音（月 yuè）', ex: [{ t: 'huit', r: '[ɥit]' }] },
  { s: 'ng', ipa: 'ŋ', place: '软腭', manner: '鼻音', tag: 'only', hint: '仅外来词', note: 'parking 里才有，可先忽略。', ex: [{ t: 'parking', r: '[paʁkiŋ]' }] }
];

/* 法语元音 16（口腔 12 + 鼻化 4） */
const FR_VOWELS = [
  { s: 'i', ipa: 'i', tag: 'same', hint: '= 中文 i', ex: [{ t: 'lit', r: '[li]' }] },
  { s: 'u', ipa: 'y', tag: 'same', hint: '★ = 中文 ü', ex: [{ t: 'lune', r: '[lyn]' }] },
  { s: 'ou', ipa: 'u', tag: 'same', hint: '= 中文 u', ex: [{ t: 'loup', r: '[lu]' }] },
  { s: 'é / er', ipa: 'e', tag: 'near', hint: '≈ 中文 ei 的前半', note: '纯单元音，口型从头到尾不动，不要滑动。', ex: [{ t: 'les', r: '[le]' }] },
  { s: 'è / ai', ipa: 'ɛ', tag: 'near', hint: '≈ 中文 ai 的前半', ex: [{ t: 'lait', r: '[lɛ]' }] },
  { s: 'eu', ipa: 'ø', tag: 'only', hint: '中文没有', note: '圆唇的「e」，嘴唇固定在前。', ex: [{ t: 'peu', r: '[pø]' }] },
  { s: 'eu', ipa: 'œ', tag: 'only', hint: '中文没有', note: '同 /ø/ 但口腔更开。', ex: [{ t: 'peur', r: '[pœʁ]' }] },
  { s: 'e', ipa: 'ə', tag: 'only', hint: '中文没有', note: '弱读元音（schwa），绝不是中文的 e [ɤ]。', ex: [{ t: 'le', r: '[lə]' }] },
  { s: 'o / au', ipa: 'o', tag: 'near', hint: '≈ 中文 o', ex: [{ t: 'mot', r: '[mo]' }] },
  { s: 'o', ipa: 'ɔ', tag: 'near', hint: '≈ 中文 o（更开）', ex: [{ t: 'mort', r: '[mɔʁ]' }] },
  { s: 'a', ipa: 'a', tag: 'same', hint: '= 中文 a', ex: [{ t: 'patte', r: '[pat]' }] },
  { s: 'â', ipa: 'ɑ', tag: 'near', hint: '后 a', note: '现代口音多已并入 /a/，知道即可。', ex: [{ t: 'pâte', r: '[pɑt]' }] },
  { s: 'in / ain', ipa: 'ɛ̃', tag: 'trap', hint: '≠ 中文 an', note: '鼻化元音：元音本身带鼻音，没有 n 韵尾。', ex: [{ t: 'pain', r: '[pɛ̃]' }] },
  { s: 'an / en', ipa: 'ɑ̃', tag: 'trap', hint: '≠ 中文 an / ang', ex: [{ t: 'temps', r: '[tɑ̃]' }] },
  { s: 'on', ipa: 'ɔ̃', tag: 'trap', hint: '≠ 中文 ong', ex: [{ t: 'bon', r: '[bɔ̃]' }] },
  { s: 'un', ipa: 'œ̃', tag: 'only', hint: '中文没有', note: '许多口音已并入 /ɛ̃/。', ex: [{ t: 'brun', r: '[bʁœ̃]' }] }
];

/* 核心对照卡 */
const BRIDGES = [
  { id: 'u', verdict: 'same', title: 'ü → u：一份免费的礼物',
    zh: { t: '女 nǚ', ipa: '[ny]' }, fr: { t: 'lune', ipa: '[lyn]' },
    body: '中文 ü 和法语 u 是同一个音：舌位像 i，嘴唇收圆向前。这是中文母语者学法语音系里少见的「零成本」难点音，应该一开始就用足——tu、rue、sur、lune 都能直接读。',
    drill: '对着读：nǚ → lyn；qù → ky', filter: 'same' },
  { id: 'bp', verdict: 'trap', title: 'b 不是 b：送气对立 vs 清浊对立',
    zh: { t: '爸 bà / 怕 pà', ipa: '[pa] / [pʰa]' }, fr: { t: 'balle / pâle', ipa: '[bal] / [pɑl]' },
    body: '中文用「送不送气」区分 b / p：b 声带不振动。法语用「清 / 浊」区分：b 必须让声带振动。中文母语者常把 balle 读成「palle」，法国人就听成另一个词。检验法：手按喉咙读 balle，要能感到嗡振。',
    drill: 'balle – balle – balle，再读 pâle：只有喉咙状态变，嘴唇和舌头不动。', filter: 'trap' },
  { id: 'dg', verdict: 'trap', title: 'd、g 同理：dà 听起来像 tas',
    zh: { t: '大 dà / 他 tā', ipa: '[ta] / [tʰa]' }, fr: { t: 'deux / tout', ipa: '[dø] / [tu]' },
    body: '「爸、大、高」这三个不送气塞音在法语里都是清音，对应法语 p、t、k；法语 d、g 需要一直振着声带。把中文 b d g 直接套到法语 b d g 上，是中文口音里最稳定、也最容易被听出的特征。',
    drill: 'gare – car – gare – car；先在 gare 的 g 上「嗡」一下再松开。', filter: 'trap' },
  { id: 'v', verdict: 'trap', title: '法语 v：中文没有的「唇齿振动」',
    zh: { t: '没有 v', ipa: '拼音 v 只用于外来词' }, fr: { t: 'vie · vin', ipa: '[vi] · [vɛ̃]' },
    body: '中文母语者常把 vie 读成「wie」或「fie」。发 /v/ 的嘴形和 f 完全一样（上齿轻触下唇），区别只在声带要振动。',
    drill: 'f — v — f — v；再读 vie、vous、avion。', filter: 'trap' },
  { id: 'zj', verdict: 'trap', title: 'z 与 j：长得像中文，其实不是',
    zh: { t: 'z [ts] · r [ʐ] · j [tɕ]', ipa: '' }, fr: { t: 'zéro · jour', ipa: '[zeʁo] · [ʒuʁ]' },
    body: '拼音 z 是塞擦音 [ts]，法语 z 是浊擦音 [z]；中文的 r 是卷舌音，法语 j 是齿龈后浊擦音。中文母语者常把 zéro 读成「tso」、把 jour 读成「rou」。这两个音要单独练，不要靠字母联想。',
    drill: '先拉长「z——」感受齿龈的振动，再放进 zéro；jour 从「sh——」加振动开始。', filter: 'trap' },
  { id: 'ch', verdict: 'near', title: 'ch：夹在 x 和 sh 中间',
    zh: { t: 'x [ɕ]（西）· sh [ʂ]（是）', ipa: '' }, fr: { t: 'chat', ipa: '[ʃa]' },
    body: '法语 ch 的位置正好在中文 x（硬腭）和 sh（卷舌）之间：舌尖不卷，舌面也不抬太高。三个连续读就能摸到那个中间点。',
    drill: '西 xi → chat → 是 shì → chat；嘴唇不拢圆，舌尖保持平放。', filter: 'near' },
  { id: 'r', verdict: 'trap', title: 'r：中文 h 不是替身',
    zh: { t: 'h [x]（好）', ipa: '' }, fr: { t: 'rue · Paris', ipa: '[ʁy] · [paʁi]' },
    body: '法语 r 是小舌音：喉咙后部的小舌头振动或摩擦，不是中文 h 的舌根摩擦。实在发不出时，法国人自己也有用 [χ] 等变体的，但用 [x] 替代会立刻带口音。',
    drill: '含水漱口时喉咙里那个位置，就是发 r 的位置；先练「啊——」带上去，再放 rue。', filter: 'trap' },
  { id: 'nasal', verdict: 'trap', title: '鼻韵母 vs 鼻化元音：结构性的最大差异',
    zh: { t: '安 ān · 昂 áng', ipa: '[an] · [ɑŋ]' }, fr: { t: 'temps · pain · bon · brun', ipa: '[tɑ̃] [pɛ̃] [bɔ̃] [bʁœ̃]' },
    body: '中文的 -n / -ng 是「元音 + 鼻辅音」，结尾舌头要动；法语的鼻化元音是「整个元音在鼻腔里共鸣」，结尾没有鼻辅音。中文母语者常把 temps 读成「tan」；反过来法国人说中文会吞掉 n/ng 的区别。这是双向都难的。',
    drill: '张嘴读「阿——」，同时让气流从鼻子出，嘴型不收尾——这就是 /ɑ̃/。', filter: 'trap' },
  { id: 'diph', verdict: 'near', title: '拼写像双元音，其实是单元音',
    zh: { t: '爱 ài · 好 hǎo', ipa: '[aɪ] · [ɑʊ]' }, fr: { t: 'les · mot · tout', ipa: '[le] · [mo] · [tu]' },
    body: '法语没有真正的双元音（只有借词里有）。法语 é、o、ou 都是口型稳定的单元音，中文母语者习惯性滑动，会让 les 听起来像「lei」。',
    drill: '对着镜子读 les，嘴唇和下巴全程不动。', filter: 'near' },
  { id: 'cluster', verdict: 'only', title: '辅音丛：中文不能两个辅音连说',
    zh: { t: '没有 st-、pl-、-rbre', ipa: '' }, fr: { t: 'stresse · pluie · arbre', ipa: '[stʁɛs] [plɥi] [aʁbʁ]' },
    body: '中文只有「辅音 + 介音 + 元音」，没有相邻的复辅音。中文母语者会自动补元音：stresse → 「si-tresse」。诀窍是把 s 和 tr 当成一个整体，先慢后快。',
    drill: 's——tresse → stresse；pluie 三连：p-l-ɥ-i 一次呼气。', filter: 'only' },
  { id: 'tone', verdict: 'trap', title: '声调 vs 重音：两种不同的「高低」',
    zh: { t: '妈 mā / 麻 má / 马 mǎ / 骂 mà', ipa: '4 个声调 + 轻声' }, fr: { t: 'un petit livre', ipa: '[œ̃ pəti ˈlivʁ]' },
    body: '中文每个音节自带固定声调，区分词义。法语没有声调：重音落在节奏组最后一个音节，音节本身的音高可以浮动。中文母语者说法语常「每个字都用力」——法语要的是均匀，末尾略重。',
    drill: '读 un petit livre，只在 livre 的 li 上拍一下桌子，前面都不拍。', filter: 'trap' }
];

/* 声调 */
const TONES = [
  { no: '1', name: '阴平', contour: '55', val: 5, t: '妈', r: 'mā', desc: '高平——像中音区拉长的「啊——」', path: 'M4,26 C40,22 80,22 116,24' },
  { no: '2', name: '阳平', contour: '35', val: 3.5, t: '麻', r: 'má', desc: '中升——像疑问的「啊？」', path: 'M4,72 C34,66 60,34 116,8' },
  { no: '3', name: '上声', contour: '214', val: 2, t: '马', r: 'mǎ', desc: '降后升——最低、最凹的一个', path: 'M4,34 C26,70 46,92 66,88 C86,84 100,56 116,26' },
  { no: '4', name: '去声', contour: '51', val: 4, t: '骂', r: 'mà', desc: '高降——像果断甩下去的「啊」', path: 'M4,8 C26,30 60,72 116,90' },
  { no: '0', name: '轻声', contour: '·', val: 0, t: '吗', r: 'ma', desc: '又短又轻，音高随前一个字走', path: 'M34,34 C54,40 76,44 114,46' }
];

/* 拼写规则 */
const SPELLING = [
  { group: '元音组合', form: 'ou', ipa: 'u', ex: 'vous', exipa: '[vu]', note: '中文母语者最安稳的组合' },
  { group: '元音组合', form: 'oi', ipa: 'wa', ex: 'moi', exipa: '[mwa]', note: '读作 oua，不是「oi」' },
  { group: '元音组合', form: 'au / eau', ipa: 'o', ex: 'chapeau', exipa: '[ʃapo]' },
  { group: '元音组合', form: 'ai / ei', ipa: 'ɛ', ex: 'mais · seize', exipa: '[mɛ] · [sɛz]' },
  { group: '元音组合', form: 'eu / œu', ipa: 'ø 或 œ', ex: 'deux · fleur', exipa: '[dø] · [flœʁ]' },
  { group: '元音组合', form: 'an / en / am / em', ipa: 'ɑ̃', ex: 'enfant', exipa: '[ɑ̃fɑ̃]', note: '鼻化元音，没有 n' },
  { group: '元音组合', form: 'in / ain / ein', ipa: 'ɛ̃', ex: 'pain · latin', exipa: '[pɛ̃] · [latɛ̃]' },
  { group: '元音组合', form: 'on / om', ipa: 'ɔ̃', ex: 'bon', exipa: '[bɔ̃]' },
  { group: '元音组合', form: 'un', ipa: 'œ̃', ex: 'brun', exipa: '[bʁœ̃]' },
  { group: '元音组合', form: 'ien', ipa: 'jɛ̃', ex: 'bien', exipa: '[bjɛ̃]' },
  { group: '元音组合', form: 'ill', ipa: 'ij', ex: 'fille', exipa: '[fij]', note: '例外：ville [vil]、mille [mil]' },
  { group: '辅音', form: 'ch', ipa: 'ʃ', ex: 'chat', exipa: '[ʃa]' },
  { group: '辅音', form: 'gn', ipa: 'ɲ', ex: 'agneau', exipa: '[aɲo]' },
  { group: '辅音', form: 'qu', ipa: 'k', ex: 'qui', exipa: '[ki]' },
  { group: '辅音', form: 'c + a/o/u', ipa: 'k', ex: 'café', exipa: '[kafe]' },
  { group: '辅音', form: 'c + e/i', ipa: 's', ex: 'cité', exipa: '[site]' },
  { group: '辅音', form: 'ç + a/o/u', ipa: 's', ex: 'garçon', exipa: '[ɡaʁsɔ̃]' },
  { group: '辅音', form: 'g + a/o/u', ipa: 'ɡ', ex: 'gare', exipa: '[ɡaʁ]' },
  { group: '辅音', form: 'g + e/i', ipa: 'ʒ', ex: 'girafe', exipa: '[ʒiʁaf]' },
  { group: '辅音', form: 'j', ipa: 'ʒ', ex: 'jour', exipa: '[ʒuʁ]' },
  { group: '辅音', form: 's 在两个元音之间', ipa: 'z', ex: 'maison', exipa: '[mɛzɔ̃]' },
  { group: '辅音', form: 's（其他位置）', ipa: 's', ex: 'sucre', exipa: '[sykʁ]' },
  { group: '辅音', form: 'x', ipa: 'ks 或 ɡz', ex: 'taxi · examen', exipa: '[taksi] · [ɛɡzamɛ̃]' },
  { group: '辅音', form: 'h', ipa: '不发音', ex: 'hôtel', exipa: '[ɔtɛl]', note: 'h aspiré 虽不发音，但挡连诵' },
  { group: '词尾', form: 's / t / d / x / z / p', ipa: '通常不发音', ex: 'les · petit · grand', exipa: '[le] · [pəti] · [ɡʁɑ̃]' },
  { group: '词尾', form: '-er（动词不定式）', ipa: 'e', ex: 'parler', exipa: '[paʁle]' },
  { group: '词尾', form: '-ent（动词第三人称复数）', ipa: '不发音', ex: 'ils parlent', exipa: '[il paʁl]' },
  { group: '词尾', form: '-tion', ipa: 'sjɔ̃', ex: 'nation', exipa: '[nasjɔ̃]' },
  { group: '词尾', form: '-oir', ipa: 'waʁ', ex: 'savoir', exipa: '[savwaʁ]' },
  { group: '连诵', form: 'les amis', ipa: 'lez ami', ex: 'les amis', exipa: '[le.z‿ami]', note: 's 在元音前复活成 /z/' },
  { group: '连诵', form: 'un grand homme', ipa: 'ɡʁɑ̃.t‿ɔm', ex: 'un grand homme', exipa: '[œ̃ ɡʁɑ̃.t‿ɔm]', note: 'd 变成 /t/ 连过去' },
  { group: '连诵', form: 'vous avez', ipa: 'vu.z‿ave', ex: 'vous avez', exipa: '[vu.z‿ave]' }
];

/* 对照卡的试听文本（zh 用汉字，fr 用单词） */
const BRIDGE_SAY = {
  u: { zh: '女', fr: 'lune' },
  bp: { zh: '爸，怕', fr: 'balle, pâle' },
  dg: { zh: '大，他', fr: 'deux, tout' },
  v: { zh: null, fr: 'vie, vin' },
  zj: { zh: null, fr: 'zéro, jour' },
  ch: { zh: '西，是', fr: 'chat' },
  r: { zh: '好', fr: 'rue, Paris' },
  nasal: { zh: '安，昂', fr: 'temps, pain, bon, brun' },
  diph: { zh: '爱，好', fr: 'les, mot, tout' },
  cluster: { zh: null, fr: 'stresse, pluie, arbre' },
  tone: { zh: '妈，麻，马，骂', fr: 'un petit livre' }
};

/* 听辨练习（2 选 1） */
const QUIZ = [
  { lang: 'fr', a: { t: 'balle', ipa: '[bal]' }, b: { t: 'pâle', ipa: '[pɑl]' }, tip: 'b 要声带振动；p 是清音' },
  { lang: 'fr', a: { t: 'poisson', ipa: '[pwasɔ̃]' }, b: { t: 'boisson', ipa: '[bwasɔ̃]' }, tip: 'b 是浊音' },
  { lang: 'fr', a: { t: 'doux', ipa: '[du]' }, b: { t: 'tout', ipa: '[tu]' }, tip: 'd /t 清浊对立' },
  { lang: 'fr', a: { t: 'car', ipa: '[kaʁ]' }, b: { t: 'gare', ipa: '[ɡaʁ]' }, tip: 'g 是浊音' },
  { lang: 'fr', a: { t: 'zoo', ipa: '[zo]' }, b: { t: 'seau', ipa: '[so]' }, tip: 'z /s 清浊对立' },
  { lang: 'fr', a: { t: 'les', ipa: '[le]' }, b: { t: 'lait', ipa: '[lɛ]' }, tip: 'é 是闭口单元音，ai 更开' },
  { lang: 'fr', a: { t: 'tout', ipa: '[tu]' }, b: { t: 'tu', ipa: '[ty]' }, tip: 'ou 圆唇向前，u 唇形更扁更紧' },
  { lang: 'fr', a: { t: 'bout', ipa: '[bu]' }, b: { t: 'bu', ipa: '[by]' }, tip: '同上，注意嘴唇' },
  { lang: 'fr', a: { t: 'jour', ipa: '[ʒuʁ]' }, b: { t: 'chou', ipa: '[ʃu]' }, tip: 'j 浊、ch 清' },
  { lang: 'fr', a: { t: 'vie', ipa: '[vi]' }, b: { t: 'lit', ipa: '[li]' }, tip: 'v 是唇齿浊擦音' },
  { lang: 'fr', a: { t: 'pain', ipa: '[pɛ̃]' }, b: { t: 'pan', ipa: '[pɑ̃]' }, tip: 'ɛ̃ 开口小、音位更靠前' },
  { lang: 'fr', a: { t: 'rue', ipa: '[ʁy]' }, b: { t: 'lue', ipa: '[ly]' }, tip: 'r 是小舌音' },
  { lang: 'zh', a: { t: '八', ipa: 'bā [pa]' }, b: { t: '趴', ipa: 'pā [pʰa]' }, tip: '送气 vs 不送气' },
  { lang: 'zh', a: { t: '肚子', ipa: 'dùzi' }, b: { t: '兔子', ipa: 'tùzi' }, tip: 'd 不送气，t 送气' },
  { lang: 'zh', a: { t: '妈', ipa: 'mā' }, b: { t: '马', ipa: 'mǎ' }, tip: '一声高平 vs 三声降升' },
  { lang: 'zh', a: { t: '四', ipa: 'sì' }, b: { t: '十', ipa: 'shí' }, tip: 's 平舌 vs sh 卷舌' }
];
