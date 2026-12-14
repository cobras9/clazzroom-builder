import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {validateLesson,hasScenarioGame} from '../src/schema';

const lessons=[9,10,11,12].map(n=>JSON.parse(readFileSync(`content/lessons/lesson-${String(n).padStart(2,'0')}.json`,'utf8')));
it('registers exactly two enabled, annotated games for each later lesson',()=>{
  for(const source of lessons){
    const lesson=validateLesson(source);
    expect(Number(hasScenarioGame(lesson,'mystery'))+Number(hasScenarioGame(lesson,'physical'))+Number(!!lesson.boardGame)).toBe(2);
    expect(lesson.playGames!.presentation).toBeDefined();
  }
});
it('rejects missing annotations and misaligned text in the generic presentation',()=>{
  const bad=structuredClone(lessons[0]);
  bad.playGames.presentation.safety.characters[0].zhuyin='';
  expect(()=>validateLesson(bad)).toThrow('game presentation: Missing Zhuyin');
  bad.playGames.presentation.safety.characters[0].zhuyin='ㄓˇ';
  bad.playGames.presentation.fields[0].text='不同';
  expect(()=>validateLesson(bad)).toThrow('game presentation: 注音字元');
});
it('retains contextual readings in new task text',()=>{
  const eleven=validateLesson(lessons[2]);
  const words=eleven.playGames!.patients.flatMap(card=>[card.symptoms,card.clue]);
  const rotation=words.find(w=>w.text.includes('旋轉'))!;
  expect(rotation.characters.find(c=>c.text==='轉')!.zhuyin).toBe('ㄓㄨㄢˇ');
  const safety=eleven.playGames!.presentation!.safety;
  expect(safety.characters.find(c=>c.text==='強')!.zhuyin).toBe('ㄑㄧㄤˇ');
  const twelve=validateLesson(lessons[3]);
  for(const card of twelve.playGames!.patients)expect(card.symptoms.characters.find(c=>c.text==='上')!.zhuyin).toBe('ㄕㄤˋ');
});
it('annotates new-game controls only with reviewed readings',async()=>{
  const {uiText}=await import('../src/UiText');
  expect(uiText('這張卡三站都完成了').characters.every(c=>c.zhuyin)).toBe(true);
  expect(uiText('看看老師說').characters.map(c=>c.zhuyin)).toEqual(['ㄎㄢˋ','ㄎㄢˋ','ㄌㄠˇ','ㄕ','ㄕㄨㄛ']);
  expect(()=>uiText('病人')).toThrow('Missing reviewed UI reading');
});
