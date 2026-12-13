import {expect, it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {ZhuyinText} from '../src/ZhuyinText';
import {parseZhuyin} from '../src/zhuyin';

it.each([
  ['ㄉㄨㄥ', 'ㄉㄨㄥ', '', false],
  ['ㄉㄨㄥˉ', 'ㄉㄨㄥ', '', false],
  ['ㄇㄧㄥˊ', 'ㄇㄧㄥ', 'ˊ', false],
  ['ㄋㄧˇ', 'ㄋㄧ', 'ˇ', false],
  ['ㄗㄞˋ', 'ㄗㄞ', 'ˋ', false],
  ['˙ㄌㄜ', 'ㄌㄜ', '˙', true],
  ['ㄌㄜ˙', 'ㄌㄜ', '˙', true]
])('separates symbols and tone for %s', (value, symbols, tone, neutral) => {
  expect(parseZhuyin(value)).toEqual({symbols, tone, neutral});
});
it.each(['', 'ˊㄋㄧ', '˙ㄌㄜˋ', 'ㄋˇㄧ', 'ㄋㄧˊˋ', 'ㄧㄋ', 'ㄋㄧ ', 'ni3'])(
  'rejects malformed input %s', value => expect(() => parseZhuyin(value)).toThrow()
);
it('keeps missing draft readings as Han characters and punctuation separate', () => {
  const line = {speaker: '甲', text: '你，了', characters: [
    {text: '你', zhuyin: ''}, {text: '，', zhuyin: ''}, {text: '了', zhuyin: '˙ㄌㄜ'}
  ]};
  const shown = renderToStaticMarkup(createElement(ZhuyinText, {line, visible: true}));
  const hidden = renderToStaticMarkup(createElement(ZhuyinText, {line, visible: false}));
  expect(shown).toContain('class="hanzi">你');
  expect(shown).toContain('class="punct"');
  expect(shown).toContain('class="tone neutral"');
  expect(hidden).not.toContain('class="bopo"');
  expect(hidden).toContain('aria-label="你，了"');
});
