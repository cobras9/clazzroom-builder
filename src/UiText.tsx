import type {GameText} from './schema';
import {ZhuyinText} from './ZhuyinText';
import {isHanzi} from './zhuyin';

// Readings reuse those already reviewed in the lesson data (plus 秒, which has a single reading).
const READINGS:Record<string,string>={
  一:'ㄧ',下:'ㄒㄧㄚˋ',三:'ㄙㄢ',了:'˙ㄌㄜ',人:'ㄖㄣˊ',任:'ㄖㄣˋ',只:'ㄓˇ',句:'ㄐㄩˋ',
  卡:'ㄎㄚˇ',可:'ㄎㄜˇ',完:'ㄨㄢˊ',再:'ㄗㄞˋ',成:'ㄔㄥˊ',戲:'ㄒㄧˋ',換:'ㄏㄨㄢˋ',提:'ㄊㄧˊ',
  擲:'ㄓˊ',務:'ㄨˋ',料:'ㄌㄧㄠˋ',始:'ㄕˇ',張:'ㄓㄤ',開:'ㄎㄞ',的:'˙ㄉㄜ',看:'ㄎㄢˋ',神:'ㄕㄣˊ',
  示:'ㄕˋ',秘:'ㄇㄧˋ',秒:'ㄇㄧㄠˇ',給:'ㄍㄟˇ',組:'ㄗㄨˇ',老:'ㄌㄠˇ',藏:'ㄘㄤˊ',說:'ㄕㄨㄛ',請:'ㄑㄧㄥˇ',
  資:'ㄗ',試:'ㄕˋ',這:'ㄓㄜˋ',遊:'ㄧㄡˊ',都:'ㄉㄡ',隊:'ㄉㄨㄟˋ',骰:'ㄊㄡˊ',站:'ㄓㄢˋ',次:'ㄘˋ',
  師:'ㄕ',玩:'ㄨㄢˊ'
};

export function uiText(text:string):GameText {
  return {text,characters:Array.from(text).map(character=>{
    if(!isHanzi(character))return {text:character,zhuyin:''};
    const zhuyin=READINGS[character];
    if(!zhuyin)throw new Error(`Missing reviewed UI reading for ${character}`);
    return {text:character,zhuyin};
  })};
}

export function UiText({text,visible}:{text:string;visible:boolean}) {
  return <span className="ui-text"><ZhuyinText line={{speaker:'',...uiText(text)}} visible={visible}/></span>;
}
