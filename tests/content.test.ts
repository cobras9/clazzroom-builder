import {describe, expect, it} from 'vitest';
import lesson7 from '../content/lessons/lesson-07.json';
import lesson8 from '../content/lessons/lesson-08.json';
import lesson9 from '../content/lessons/lesson-09.json';
import lesson10 from '../content/lessons/lesson-10.json';
import lesson11 from '../content/lessons/lesson-11.json';
import lesson12 from '../content/lessons/lesson-12.json';
import legacy7 from '../content/lesson-07.json';
import legacy8 from '../content/lesson-08.json';
import {lessons} from '../src/data';
import {validateLesson} from '../src/schema';

describe('lesson content structure (not linguistic review)', () => {
  it('schedules each registered lesson as three weekly classes', () => {
    for (const lesson of lessons) expect(lesson.sessions).toBe(3);
  });
  it('loads the reviewed unified lessons, not legacy blank-token content', () => {
    expect(lessons).toEqual([lesson7, lesson8, lesson9, lesson10, lesson11, lesson12]);
  });
  it.each([
    [lesson7, legacy7, {symptom:'symptoms',reason:'reasons',reported:'reported',guess:'guesses',company:'accompany'}],
    [lesson8, legacy8, {find:'games',dare:'dare',challenge:'challenge',time:'time'}]
  ] as const)('preserves main-side cards and assessments in the unified model', (lesson, legacy, deckNames) => {
    const activities: Record<string, string[]> = lesson.activities;
    const mappedNames: Record<string, string> = deckNames;
    for (const deck of legacy.activities) {
      for (const card of deck.cards) expect(activities[mappedNames[deck.id]]).toContain(card);
    }
    for (const assessment of legacy.assessment) expect(lesson.quiz).toContainEqual(assessment);
  });
  it.each([
    [lesson7, [
      ['老師', '東明，你怎麼了？為什麼趴在桌子上？'],
      ['張莉', '老師，東明說他身體不舒服，好像生病了。'],
      ['老師', '東明，你的臉有點紅，可能是發燒了。你什麼時候開始覺得不舒服？'],
      ['東明', '早上的時候就有點不舒服，現在喉嚨痛，頭也很痛。'],
      ['老師', '我想你是感冒了。你先休息一下，我給你媽媽打電話。'],
      ['心美', '老師，我的肚子很痛，很想吐。我想去上廁所，可以嗎？'],
      ['張莉', '老師，我陪心美去。'],
      ['老師', '東明，等一下妳媽媽會來接你，帶你去看醫生。']
    ]],
    [lesson9, [
      ['張莉', '聽說你搬家了。新家離學校遠不遠？'],
      ['心美', '離學校有一點遠，我搬到公園路100號。'],
      ['東明', '你家附近有公園嗎?'],
      ['心美', '有一個大公園，就在我家前面。我家旁邊都是房子。'],
      ['張莉', '你認識你的鄰居嗎?'],
      ['心美', '我認識右邊的鄰居，他家有兩個小朋友，還有一隻鳥。'],
      ['東明', '那麼，你認識左邊的鄰居嗎？'],
      ['心美', '我家左邊是一棟很舊的房子，現在沒有人住。']
    ]],
    [lesson10, [
      ['老師', '下個禮拜是文化週，你們要介紹什麼?'],
      ['張莉', '我可以帶毛筆來，教大家寫書法。'],
      ['東明', '我想介紹臺灣小吃，請媽媽幫我做炒米粉。'],
      ['大文', '我很會扯鈴，我要表演扯鈴。'],
      ['心美', '我要教大家怎麼用筷子夾豆子。'],
      ['大文', '除了扯鈴，我還可以踢毽子，我踢毽子也很厲害。'],
      ['老師', '非常好！大家回去好好準備吧！'],
      ['友朋', '我什麼都不會，怎麼辦？'],
      ['心美', '沒關係 ，你跟我一起夾豆子就好了。']
    ]],
    [lesson11, [
      ['心美', '上星期我去遊樂園玩，你們去過嗎？'],
      ['友朋', '我去過很多次，今年又去了一次。'],
      ['心美', '你們覺得什麼最好玩？'],
      ['友朋', '我喜歡旋轉木馬，一會兒上，一會兒下，很好玩。'],
      ['東明', '我最喜歡碰碰車，撞來撞去很有趣。'],
      ['心美', '我覺得摩天輪最好玩，可是到了最高的地方，有點可怕。'],
      ['東明', '你們敢不敢坐雲霄飛車？我敢坐，可是有一點緊張！'],
      ['心美', '我不敢，它太快了，聽到別人大叫，我就更緊張。']
    ]],
    [lesson12, [
      ['大文', '張莉的生日快到了，我想送一張特別的卡片給她。'],
      ['爸爸', '你要自己畫一張卡片嗎？'],
      ['大文', '我同學說可以用電腦做卡片。你可以教我怎麼做嗎？'],
      ['爸爸', '你可以在網路上選一張卡片。你要什麼圖案？'],
      ['大文', '我想要有蛋糕、蠟燭、氣球的圖案。'],
      ['爸爸', '選好了。你要在卡片上寫幾句祝福的話嗎？'],
      ['大文', '我要寫「祝你生日快樂、天天開心」。'],
      ['爸爸', '好，我幫你打字，張莉收到這張卡片應該很高興。']
    ]],
    [lesson8, [
      ['心美', '下課了，我們去教室外面玩吧！'],
      ['大文', '我們來玩捉迷藏，好不好？'],
      ['東明', '我總是找不到你們，不好玩。我們去溜滑梯。'],
      ['張莉', '我不敢溜滑梯，因為太高了。'],
      ['心美', '我們上個星期才學了扯鈴，今天練習一下吧！'],
      ['友朋', '我不想扯鈴，我們來跳繩，看看誰跳得久。'],
      ['心美', '那麼，我們猜拳決定吧！來！剪刀、石頭、布。'],
      ['大文', '哈哈！我贏了，今天玩捉迷藏吧！']
    ]]
  ] as const)('preserves every supplied speaker and dialogue in order', (lesson, supplied) => {
    expect(lesson.lines.map(line => [line.speaker, line.text])).toEqual(supplied);
  });
  it('guards reviewed contextual readings, not dictionary-free pronunciation guesses', () => {
    const readings = (lesson: Pick<typeof lesson7, 'lines'>, word: string) => {
      const line = lesson.lines.find(line => line.text.includes(word))!;
      const start = Array.from(line.text.slice(0, line.text.indexOf(word))).length;
      return line.characters.slice(start, start + Array.from(word).length).map(character => character.zhuyin);
    };
    expect(readings(lesson7, '舒服')).toEqual(['ㄕㄨ', '˙ㄈㄨ']);
    expect(readings(lesson7, '喉嚨')).toEqual(['ㄏㄡˊ', '˙ㄌㄨㄥ']);
    expect(readings(lesson7, '時候')).toEqual(['ㄕˊ', 'ㄏㄡˋ']);
    expect(readings(lesson7, '覺得')).toEqual(['ㄐㄩㄝˊ', '˙ㄉㄜ']);
    expect(readings(lesson7, '想吐')).toEqual(['ㄒㄧㄤˇ', 'ㄊㄨˋ']);
    expect(readings(lesson8, '星期')).toEqual(['ㄒㄧㄥ', 'ㄑㄧˊ']);
    expect(readings(lesson8, '溜滑梯')).toEqual(['ㄌㄧㄡ', 'ㄏㄨㄚˊ', 'ㄊㄧ']);
    expect(readings(lesson8, '看看')).toEqual(['ㄎㄢˋ', '˙ㄎㄢ']);
    expect(readings(lesson8, '石頭')).toEqual(['ㄕˊ', '˙ㄊㄡ']);
    expect(readings(lesson8, '捉迷藏')).toEqual(['ㄓㄨㄛ', 'ㄇㄧˊ', 'ㄘㄤˊ']);
    expect(readings(lesson8, '跳得久')).toEqual(['ㄊㄧㄠˋ', '˙ㄉㄜ', 'ㄐㄧㄡˇ']);
    expect(readings(lesson9, '認識')).toEqual(['ㄖㄣˋ', '˙ㄕ']);
    expect(readings(lesson9, '鄰居')).toEqual(['ㄌㄧㄣˊ', 'ㄐㄩ']);
    expect(readings(lesson9, '房子')).toEqual(['ㄈㄤˊ', '˙ㄗ']);
    expect(readings(lesson9, '還有')).toEqual(['ㄏㄞˊ', 'ㄧㄡˇ']);
    expect(readings(lesson9, '一隻鳥')).toEqual(['ㄧ', 'ㄓ', 'ㄋㄧㄠˇ']);
    expect(readings(lesson9, '一棟')).toEqual(['ㄧ', 'ㄉㄨㄥˋ']);
    expect(readings(lesson9, '沒有人住')).toEqual(['ㄇㄟˊ', 'ㄧㄡˇ', 'ㄖㄣˊ', 'ㄓㄨˋ']);
    expect(readings(lesson10, '扯鈴')).toEqual(['ㄔㄜˇ', 'ㄌㄧㄥˊ']);
    expect(readings(lesson10, '教大家')).toEqual(['ㄐㄧㄠ', 'ㄉㄚˋ', 'ㄐㄧㄚ']);
    expect(readings(lesson10, '毽子')).toEqual(['ㄐㄧㄢˋ', '˙ㄗ']);
    expect(readings(lesson10, '回去')).toEqual(['ㄏㄨㄟˊ', '˙ㄑㄩ']);
    expect(readings(lesson10, '沒關係')).toEqual(['ㄇㄟˊ', 'ㄍㄨㄢ', '˙ㄒㄧ']);
    expect(readings(lesson10, '還可以')).toEqual(['ㄏㄞˊ', 'ㄎㄜˇ', 'ㄧˇ']);
    expect(readings(lesson11, '一會兒')).toEqual(['ㄧ', 'ㄏㄨㄟˇ', 'ㄦ']);
    expect(readings(lesson11, '旋轉')).toEqual(['ㄒㄩㄢˊ', 'ㄓㄨㄢˇ']);
    expect(readings(lesson11, '覺得')).toEqual(['ㄐㄩㄝˊ', '˙ㄉㄜ']);
    expect(readings(lesson11, '地方')).toEqual(['ㄉㄧˋ', '˙ㄈㄤ']);
    expect(readings(lesson11, '更緊張')).toEqual(['ㄍㄥˋ', 'ㄐㄧㄣˇ', 'ㄓㄤ']);
    expect(readings(lesson12, '選好了')).toEqual(['ㄒㄩㄢˇ', 'ㄏㄠˇ', '˙ㄌㄜ']);
    expect(readings(lesson12, '網路上')).toEqual(['ㄨㄤˇ', 'ㄌㄨˋ', 'ㄕㄤˋ']);
    expect(readings(lesson12, '應該')).toEqual(['ㄧㄥ', 'ㄍㄞ']);
  });
  it.each([lesson7, lesson8, lesson9, lesson10, lesson11, lesson12])('validates $id annotation coverage', lesson => {
    expect(validateLesson(lesson)).toEqual(lesson);
  });
  it('keeps the supplied address digits unannotated without rewriting the text', () => {
    expect(lesson9.lines[1].characters.filter(character => /^[0-9]$/.test(character.text)))
      .toEqual([{text:'1',zhuyin:''},{text:'0',zhuyin:''},{text:'0',zhuyin:''}]);
    const invalid = structuredClone(lesson9);
    invalid.lines[1].characters.find(character => character.text === '1')!.zhuyin = 'ㄧ';
    expect(() => validateLesson(invalid)).toThrow(/must not have Zhuyin/);
  });
  it('provides all five supplied patterns as usable three-class game decks', () => {
    expect(lesson9.sessions).toBe(3);
    expect(lesson9.patterns).toEqual(['聽說','A離B遠/近','搬家搬到','就在','新舊/大小/冷熱/胖瘦/長短']);
    expect(Object.keys(lesson9.activities)).toEqual(lesson9.patterns);
    expect(lesson9.activities['新舊/大小/冷熱/胖瘦/長短']).toEqual([
      '房子／新／舊','公園／大／小','飲料／冷／熱','玩具熊／胖／瘦','鉛筆／長／短'
    ]);
  });
  it.each([lesson10, lesson11, lesson12])('$id has three classes, supplied patterns as decks, and quiz answers', lesson => {
    expect(lesson.sessions).toBe(3);
    expect(Object.keys(lesson.activities)).toEqual(lesson.patterns);
    expect(lesson.quiz.length).toBeGreaterThanOrEqual(5);
  });
  it('keeps supplied pattern punctuation and the Lesson 10 space before the comma', () => {
    expect(lesson10.patterns).toEqual(['除了...還...', '怎麼辦', '…就好了', '什麼(N)都...']);
    expect(lesson11.patterns).toEqual(['又（Ｖ）了一次', '一會兒...,一會兒...', '（V）來（Ｖ）去', '更']);
    expect(lesson12.patterns).toEqual(['在...上', '（Ｖ）好（了）', '收到', '應該']);
    expect(lesson10.lines[8].characters.slice(3, 5)).toEqual([{text:' ', zhuyin:''}, {text:'，', zhuyin:''}]);
  });
  it('rejects missing published readings, but allows unfinished drafts', () => {
    const lesson = structuredClone(lesson7);
    lesson.lines[0].characters[0].zhuyin = '';
    expect(() => validateLesson(lesson)).toThrow(/line 1: Missing Zhuyin for 東/);
    expect(() => validateLesson({...lesson, status: 'draft'})).not.toThrow();
  });
  it('rejects pronunciation on punctuation', () => {
    const lesson = structuredClone(lesson7);
    lesson.lines[0].characters[2].zhuyin = 'ㄉㄨㄥ';
    expect(() => validateLesson(lesson)).toThrow(/Punctuation/);
  });
  it('rejects misaligned and multi-character annotations', () => {
    const lesson = structuredClone(lesson7);
    lesson.lines[0].characters[0].text = '明';
    expect(() => validateLesson(lesson)).toThrow(/不一致/);
    lesson.lines[0].characters[0].text = '東明';
    expect(() => validateLesson(lesson)).toThrow(/exactly one character/);
  });
  it('rejects malformed readings with lesson/line/character context', () => {
    const lesson = structuredClone(lesson7);
    lesson.lines[0].characters[0].zhuyin = 'dong1';
    expect(() => validateLesson(lesson)).toThrow(/lesson-07, line 1, 東/);
  });
  it('rejects empty dialogues and decks before they can produce undefined cards', () => {
    expect(() => validateLesson({...lesson7, lines: []})).toThrow();
    expect(() => validateLesson({...lesson7, activities: {symptoms: []}})).toThrow();
  });
  it('rejects incomplete metadata and blank pattern/card entries when exporting',()=>{
    expect(()=>validateLesson({...lesson7,id:'../lesson'})).toThrow(/lesson ID/);
    expect(()=>validateLesson({...lesson7,title:'  '})).toThrow();
    expect(()=>validateLesson({...lesson7,lesson:0})).toThrow();
    expect(()=>validateLesson({...lesson7,patterns:['']})).toThrow();
    expect(()=>validateLesson({...lesson7,activities:{symptoms:['  ']}})).toThrow();
  });
});
