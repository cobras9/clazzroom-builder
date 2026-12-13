import type {Lesson} from './schema';
import {isHanzi, parseZhuyin} from './zhuyin';

export function ZhuyinText({line, visible}: {line: Lesson['lines'][number], visible: boolean}) {
  return <div className="sentence" role="group" lang="zh-Hant" aria-label={line.text}>
    {line.characters.map((character, index) => {
      if (!isHanzi(character.text)) {
        return <span className="punct" aria-hidden="true" key={index}>{character.text}</span>;
      }
      const pronunciation = character.zhuyin ? parseZhuyin(character.zhuyin) : null;
      return <span className="glyph" aria-hidden="true" key={index}>
        <span className="hanzi">{character.text}</span>
        {visible && pronunciation && <span className="bopo">
          <span className="bopo-symbols">{Array.from(pronunciation.symbols).map((symbol, i) =>
            <span key={i}>{symbol}</span>)}</span>
          {pronunciation.tone && <span className={'tone' + (pronunciation.neutral ? ' neutral' : '')}>
            {pronunciation.tone}
          </span>}
        </span>}
      </span>;
    })}
  </div>;
}
