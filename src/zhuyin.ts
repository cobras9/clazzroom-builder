export const isHanzi = (text: string) => /^\p{Script=Han}$/u.test(text);

// This checks annotation structure, not the context-sensitive reading of a word.
export function parseZhuyin(value: string) {
  const match = /^(˙)?([ㄅ-ㄩ]{1,3})([ˉˊˇˋ˙])?$/u.exec(value);
  if (!match || (match[1] && match[3])) {
    throw new Error(`Invalid Zhuyin: ${value}`);
  }
  const symbols = match[2];
  if (!/^[ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ]?[ㄧㄨㄩ]?[ㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ]?$/u.test(symbols)) {
    throw new Error(`Invalid Zhuyin symbol order: ${value}`);
  }
  const mark = match[1] || match[3] || '';
  return {symbols, tone: mark === 'ˉ' ? '' : mark, neutral: mark === '˙'};
}
