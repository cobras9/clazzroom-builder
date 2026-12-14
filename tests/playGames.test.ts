import {describe,expect,it} from 'vitest';
import lesson7 from '../content/lessons/lesson-07.json';
import {validateLesson} from '../src/schema';
import {missionPatients,nextRandomIndex} from '../src/gameRandom';
import {createWorkspace,duplicateLesson,saveWorkspace,readWorkspace} from '../src/studioState';

describe('reusable cooperative game data',()=>{
  it('keeps annotated templates through validation, Studio persistence and duplication',()=>{
    const lesson=validateLesson(lesson7);
    expect(lesson.playGames).toEqual(lesson7.playGames);
    const workspace=createWorkspace([lesson]);
    let saved='';
    saveWorkspace({setItem:(_,value)=>{saved=value;}},workspace);
    const loaded=readWorkspace({getItem:()=>saved},[lesson]);
    expect(loaded.error).toBe('');
    expect(loaded.workspace.drafts[0].lesson.playGames).toEqual(lesson.playGames);
    const copied=duplicateLesson(lesson,13);
    copied.playGames!.patients[0].name.text='修改';
    expect(lesson.playGames!.patients[0].name.text).toBe('小安');
  });
  it('rejects malformed, duplicate or incomplete game data with field context',()=>{
    const incomplete=structuredClone(lesson7);
    incomplete.playGames.patients[0].name.characters[0].zhuyin='';
    expect(()=>validateLesson(incomplete)).toThrow('patient an, name: Missing Zhuyin for 小');
    const mismatched=structuredClone(lesson7);
    mismatched.playGames.mystery.stages[0].prompt.text='其他文字';
    expect(()=>validateLesson(mismatched)).toThrow('mystery 1: 注音字元與課文不一致');
    const duplicate=structuredClone(lesson7);
    duplicate.playGames.patients[1].id='an';
    expect(()=>validateLesson(duplicate)).toThrow('Patient IDs must be unique');
    const short=structuredClone(lesson7);
    short.playGames.physical.stations.pop();
    expect(()=>validateLesson(short)).toThrow();
    const invalid=structuredClone(lesson7);
    invalid.playGames.physical.seconds=0;
    expect(()=>validateLesson(invalid)).toThrow();
  });
  it('supports lessons with no template, including existing local drafts',()=>{
    const {playGames:_,...lesson}=lesson7;
    expect(validateLesson(lesson).playGames).toBeUndefined();
    const workspace=createWorkspace([validateLesson(lesson)]);
    expect(readWorkspace({getItem:()=>JSON.stringify(workspace)},[validateLesson(lesson)]).error).toBe('');
  });
});

describe('injectable random draws',()=>{
  it('avoids repeats and covers both ends of the remaining deck',()=>{
    expect(nextRandomIndex(4,-1,()=>0)).toBe(0);
    expect(nextRandomIndex(4,0,()=>0)).toBe(1);
    expect(nextRandomIndex(4,2,()=>.999)).toBe(3);
    expect(nextRandomIndex(1,0,()=>0)).toBe(0);
    expect(()=>nextRandomIndex(0,-1)).toThrow('empty deck');
    expect(()=>nextRandomIndex(3,-1,()=>1)).toThrow('Random source');
  });
  it('draws three distinct mission patients deterministically',()=>{
    expect(missionPatients(4,()=>0)).toEqual([0,1,2]);
    expect(missionPatients(4,()=>.999)).toEqual([3,2,1]);
    expect(()=>missionPatients(2)).toThrow('at least three');
  });
});
