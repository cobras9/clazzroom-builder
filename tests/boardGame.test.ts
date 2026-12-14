import {describe,expect,it} from 'vitest';
import lesson8 from '../content/lessons/lesson-08.json';
import {validateLesson} from '../src/schema';
import {createTeamTurns,finishTeamTurn} from '../src/teamTurns';
import {advanceBoard,createBoardState} from '../src/boardState';
import {createWorkspace,duplicateLesson,readWorkspace,saveWorkspace} from '../src/studioState';

describe('shared teams, turns and scores',()=>{
  it('validates two to four named teams and trims names',()=>{
    expect(createTeamTurns([' 紅隊 ','藍隊']).teams[0].name).toBe('紅隊');
    for(const names of [['一隊'],['a','b','c','d','e'],['a',' '],['a','a'],['a'.repeat(25),'b']]) {
      expect(()=>createTeamTurns(names)).toThrow();
    }
  });
  it('awards only the active team and advances the round after all teams',()=>{
    const original=createTeamTurns(['紅隊','藍隊','綠隊']);
    const first=finishTeamTurn(original,2);
    expect(first.teams.map(team=>team.score)).toEqual([2,0,0]);
    expect(first.active).toBe(1);
    expect(first.round).toBe(1);
    const next=finishTeamTurn(finishTeamTurn(first,0),1);
    expect(next.active).toBe(0);
    expect(next.round).toBe(2);
    expect(original.teams[0].score).toBe(0);
    expect(()=>finishTeamTurn(original,-1)).toThrow();
  });
});

describe('teacher-confirmed circular board',()=>{
  it('keeps a roll provisional, disallows reroll, and commits position and stars only once',()=>{
    const state=createBoardState(['紅隊','藍隊']);
    const rolled=advanceBoard(state,{type:'roll',die:4},12,3);
    expect(rolled.positions).toEqual([0,0]);
    expect(rolled.pending).toEqual({from:0,to:4,die:4});
    expect(advanceBoard(rolled,{type:'roll',die:6},12,3)).toBe(rolled);
    const done=advanceBoard(rolled,{type:'resolve',success:true,stars:2},12,3);
    expect(done.positions).toEqual([4,0]);
    expect(done.turns.teams.map(team=>team.score)).toEqual([2,0]);
    expect(advanceBoard(done,{type:'resolve',success:true,stars:2},12,3)).toBe(done);
  });
  it('leaves position and points on retry, wraps around, and stops after configured rounds',()=>{
    let state=createBoardState(['紅隊','藍隊']);
    state={...state,positions:[11,0]};
    const rolled=advanceBoard(state,{type:'roll',die:6},12,1);
    expect(rolled.pending?.to).toBe(5);
    const retry=advanceBoard(rolled,{type:'resolve',success:false,stars:0},12,1);
    expect(retry.positions).toEqual([11,0]);
    expect(retry.turns.teams[0].score).toBe(0);
    expect(retry.turns.active).toBe(1);
    const finished=advanceBoard(advanceBoard(retry,{type:'roll',die:1},12,1),{type:'resolve',success:true,stars:1},12,1);
    expect(finished.turns.round).toBe(2);
    expect(advanceBoard(finished,{type:'roll',die:1},12,1)).toBe(finished);
    expect(createBoardState(['紅隊','藍隊']).positions).toEqual([0,0]);
    expect(()=>advanceBoard(state,{type:'roll',die:0},12,3)).toThrow();
  });
});

describe('annotated board data and Studio',()=>{
  it('keeps the user-designed comparison on the challenge space at every level',()=>{
    const challenge=lesson8.boardGame.tasks.find(task=>task.id==='challenge')!;
    for(const text of [...challenge.prompts,...challenge.examples].map(text=>text.text)) {
      expect(text).toContain('站得久');
    }
    expect(challenge.prompts.every(text=>text.text.includes('看看誰站得久')||text.text.includes('說出誰站得久'))).toBe(true);
    expect(challenge.examples.every(text=>text.text.startsWith('看看誰站得久'))).toBe(true);
  });
  it('preserves the template in validated JSON, saved drafts and independent duplicates',()=>{
    const lesson=validateLesson(lesson8);
    expect(lesson.boardGame).toEqual(lesson8.boardGame);
    let saved='';
    saveWorkspace({setItem:(_,value)=>{saved=value;}},createWorkspace([lesson]));
    expect(readWorkspace({getItem:()=>saved},[lesson]).workspace.drafts[0].lesson.boardGame).toEqual(lesson.boardGame);
    const copy=duplicateLesson(lesson,13);
    copy.boardGame!.spaces[0]='courage';
    expect(lesson.boardGame!.spaces[0]).toBe('treasure');
  });
  it('rejects dangling IDs, duplicate tasks, invalid rewards and incomplete annotations',()=>{
    const dangling=structuredClone(lesson8);
    dangling.boardGame.spaces[0]='missing';
    expect(()=>validateLesson(dangling)).toThrow('existing task');
    const duplicate=structuredClone(lesson8);
    duplicate.boardGame.tasks[1].id=duplicate.boardGame.tasks[0].id;
    expect(()=>validateLesson(duplicate)).toThrow('unique');
    const missing=structuredClone(lesson8);
    missing.boardGame.tasks[0].prompts[0].characters[0].zhuyin='';
    expect(()=>validateLesson(missing)).toThrow('board treasure, prompts 1: Missing Zhuyin');
    const reward=structuredClone(lesson8);
    reward.boardGame.tasks[0].stars=-1;
    expect(()=>validateLesson(reward)).toThrow();
    const short=structuredClone(lesson8);
    short.boardGame.tasks[0].examples.pop();
    expect(()=>validateLesson(short)).toThrow();
    const guide=structuredClone(lesson8);
    guide.boardGame.guide.intro.characters[0].zhuyin='';
    expect(()=>validateLesson(guide)).toThrow('board guide intro: Missing Zhuyin');
    const {boardGame:_,...old}=lesson8;
    expect(validateLesson(old).boardGame).toBeUndefined();
  });
});
