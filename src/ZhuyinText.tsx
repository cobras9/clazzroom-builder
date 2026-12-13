import type {Lesson} from './schema';
import {isHanzi, parseZhuyin} from './zhuyin';

export function ZhuyinText({line, visible}: {line: Lesson['lines'][number], visible: boolean}) {
  const units: Array<{text:string;zhuyin:string;punctuation:string;index:number}> = [];
  line.characters.forEach((character,index)=>{
    const previous = units[units.length-1];
    if (previous && /^[，。？！、；：,.?!;:\p{Pe}\p{Pf}]$/u.test(character.text)) {
      previous.punctuation += character.text;
    } else {
      units.push({...character,punctuation:'',index});
    }
  });
  return <div className="sentence" role="group" lang="zh-Hant" aria-label={line.text}>
    {units.map(character => {
      if (!isHanzi(character.text)) {
        return <span className="punct" aria-hidden="true" key={character.index}>{character.text}{character.punctuation}</span>;
      }
      const pronunciation = character.zhuyin ? parseZhuyin(character.zhuyin) : null;
      return <span className="glyph" aria-hidden="true" key={character.index}>
        <span className="hanzi">{character.text}</span>
        {visible && pronunciation && <span className="bopo">
          <span className="bopo-symbols">{Array.from(pronunciation.symbols).map((symbol, i) =>
            <span key={i}>{symbol}</span>)}</span>
          {pronunciation.tone && <span className={'tone' + (pronunciation.neutral ? ' neutral' : '')}>
            {pronunciation.neutral ? null : pronunciation.tone}
          </span>}
        </span>}
        {character.punctuation && <span className="punct">{character.punctuation}</span>}
      </span>;
    })}
  </div>;
}
