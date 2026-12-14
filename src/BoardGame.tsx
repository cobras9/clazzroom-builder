import {useEffect,useReducer,useRef,useState} from 'react';
import type {BoardGame,GameText} from './schema';
import {ZhuyinText} from './ZhuyinText';
import {nextRandomIndex} from './gameRandom';
import {advanceBoard,createBoardState,type BoardState,type BoardAction} from './boardState';
import {createTeamTurns} from './teamTurns';
import {UiText} from './UiText';

function Text({text,visible}:{text:GameText;visible:boolean}) {
  return <ZhuyinText line={{speaker:'',...text}} visible={visible}/>;
}

const UI_READINGS:Record<string,string>={第:'ㄉㄧˋ',回:'ㄏㄨㄟˊ',合:'ㄏㄜˊ',輪:'ㄌㄨㄣˊ',到:'ㄉㄠˋ'};
function ui(text:string):GameText {
  return {text,characters:[...text].map(character=>({text:character,zhuyin:UI_READINGS[character]??''}))};
}

function Round({game,names,random,onSetup,zhuyin,setZhuyin}:{game:BoardGame;names:string[];random:()=>number;onSetup:()=>void;
  zhuyin:boolean;setZhuyin:(value:boolean)=>void}) {
  const [difficulty,setDifficulty]=useState(0);
  const [state,dispatch]=useReducer((state:BoardState,action:BoardAction|{type:'reset'})=>
    action.type==='reset'?createBoardState(names):advanceBoard(state,action,game.spaces.length,game.rounds),names,createBoardState);
  const {turns,pending,positions}=state;
  const finished=turns.round>game.rounds;
  const task=pending?game.tasks.find(task=>task.id===game.spaces[pending.to])!:null;
  const taskRef=useRef<HTMLElement>(null);
  const dieRef=useRef<HTMLButtonElement>(null);
  const turnRef=useRef<HTMLParagraphElement>(null);
  const hadTask=useRef(false);
  useEffect(()=>{
    if(pending) {
      taskRef.current?.focus({preventScroll:true});
      taskRef.current?.scrollIntoView({block:'start'});
      hadTask.current=true;
    } else if(hadTask.current) {
      (finished?turnRef.current:dieRef.current)?.focus({preventScroll:true});
      hadTask.current=false;
    }
  },[pending,finished]);
  return <>
    <div className="game-options">
      {game.title?<>
        <label>🎚️ Level <select aria-label="遊戲難度" value={difficulty} disabled={!!pending} onChange={event=>setDifficulty(Number(event.target.value))}>
          {[0,1,2].map(level=><option key={level} value={level}>Level {level+1}</option>)}
        </select></label>
        <button type="button" className="secondary" aria-label={zhuyin?'隱藏注音':'顯示注音'} aria-pressed={zhuyin} onClick={()=>setZhuyin(!zhuyin)}>ㄅㄆㄇ {zhuyin?'✓':'✗'}</button>
      </>:<>
        <label>遊戲難度 <select value={difficulty} disabled={!!pending} onChange={event=>setDifficulty(Number(event.target.value))}>
          <option value="0">Level 1：說一句</option><option value="1">Level 2：加細節</option><option value="2">Level 3：加比較或轉折</option>
        </select></label>
        <button type="button" className="secondary" aria-pressed={zhuyin} onClick={()=>setZhuyin(!zhuyin)}>{zhuyin?'隱藏注音':'顯示注音'}</button>
      </>}
    </div>
    <div className="board-turn" ref={turnRef} tabIndex={-1}
      aria-label={finished?`${game.rounds} 回合完成`:`第 ${turns.round}/${game.rounds} 回合，輪到 ${turns.teams[turns.active].name}`}>
      {finished?<>🏁 <Text text={ui('回合')} visible={zhuyin}/> {game.rounds}/{game.rounds}</>:<>
        <Text text={ui('第')} visible={zhuyin}/> {turns.round}/{game.rounds} <Text text={ui('回合')} visible={zhuyin}/>
        {' · '}<Text text={ui('輪到')} visible={zhuyin}/> <strong>{turns.teams[turns.active].name}</strong>
      </>}
    </div>
    <ul className="team-scores" aria-label="隊伍分數">{turns.teams.map((team,index)=><li key={team.id} aria-current={!finished&&turns.active===index?'true':undefined}>
      <strong>{team.name}</strong><span aria-label={`${team.score} 顆星，第 ${positions[index]+1} 格`}>⭐ {team.score} · 📍 {positions[index]+1}</span>
    </li>)}</ul>
    <div className="actions">
      <button type="button" ref={dieRef} disabled={!!pending||finished} aria-label="🎲 擲骰" onClick={()=>dispatch({type:'roll',die:nextRandomIndex(6,-1,random)+1})}>🎲 {game.title?<UiText text="擲骰" visible={zhuyin}/>:'擲骰'}</button>
      <button type="button" className="secondary" aria-label="重設遊戲" onClick={()=>dispatch({type:'reset'})}>{game.title?<>🔄 <UiText text="再玩一次" visible={zhuyin}/></>:'重設遊戲'}</button>
      <button type="button" className="secondary" aria-label="重新設定隊伍" onClick={onSetup}>{game.title?<>👥 <UiText text="換隊" visible={zhuyin}/></>:'重新設定隊伍'}</button>
    </div>
    <div role="status" className="game-reward board-status">
      {finished?<Text text={game.guide.finished} visible={zhuyin}/>:<>
        {(state.outcome.kind==='success'||state.outcome.kind==='retry')&&
          <strong>{state.outcome.team}{state.outcome.kind==='success'?` · ⭐ +${state.outcome.stars}`:''}</strong>}
        <Text text={game.guide[state.outcome.kind]} visible={zhuyin}/>
      </>}
    </div>
    <div className={`board-play-area${task?' with-task':''}`}>
    {task&&pending&&<section className="board-task" aria-label="本回合任務" ref={taskRef} tabIndex={-1}>
      <h3 aria-label={`骰子 ${pending.die}，第 ${pending.to+1} 格，${task.title.text}`}>🎲 {pending.die} → 📍 {pending.to+1} · {task.icon}</h3>
      <Text text={task.title} visible={zhuyin}/>
      <Text text={task.prompts[difficulty]} visible={zhuyin}/>
      <details><summary>{game.title?<>💡 <UiText text="看看老師說" visible={zhuyin}/></>:'老師示例／需要時看提示'}</summary><Text text={task.examples[difficulty]} visible={zhuyin}/></details>
      <Text text={game.guide.taskNote} visible={zhuyin}/>
      <p>⭐ +{task.stars}</p>
      <div className="actions">
        <button type="button" aria-label="老師確認：完成" onClick={()=>dispatch({type:'resolve',success:true,stars:task.stars})}>{game.title?<>✅ <UiText text="老師說完成" visible={zhuyin}/></>:'老師確認：完成'}</button>
        <button type="button" className="secondary" aria-label="再試一次（留在原地）" onClick={()=>dispatch({type:'resolve',success:false,stars:0})}>{game.title?<>↩️ <UiText text="再試一次" visible={zhuyin}/></>:'再試一次（留在原地）'}</button>
      </div>
    </section>}
    <ol className="board-spaces" aria-label="遊戲棋盤">{game.spaces.map((id,index)=>{
      const cell=game.tasks.find(task=>task.id===id)!;
      return <li key={index} className={pending?.to===index?'pending-space':''}>
        <span className="board-space-number">{index+1} · {cell.icon}</span>
        <Text text={cell.title} visible={zhuyin}/>
        <ul className="board-tokens" aria-label={`第 ${index+1} 格棋子`}>
          {turns.teams.map((team,i)=>positions[i]===index?<li key={team.id}>{team.name}</li>:null)}
        </ul>
        {pending?.to===index&&<p className="pending-token" aria-label={`${turns.teams[turns.active].name} 待老師確認`}>⏳ {turns.teams[turns.active].name}</p>}
      </li>;
    })}</ol>
    </div>
  </>;
}

export function PlaygroundBoard({game,random=Math.random}:{game:BoardGame;random?:()=>number}) {
  const [count,setCount]=useState(2);
  const [names,setNames]=useState(['紅隊','藍隊','綠隊','黃隊']);
  const [playing,setPlaying]=useState<string[]|null>(null);
  const [error,setError]=useState('');
  const [zhuyin,setZhuyin]=useState(true);
  return <article className="card play-game board-game" aria-label={game.title?.text??'遊戲大富翁'}>
    <h2>{game.title?<Text text={game.title} visible={zhuyin}/>:'🎲 遊戲大富翁 Playground Adventure'}</h2>
    <Text text={game.guide.intro} visible={zhuyin}/>
    <div className="game-safety"><Text text={game.guide.safety} visible={zhuyin}/></div>
    {playing?<Round game={game} names={playing} random={random} zhuyin={zhuyin} setZhuyin={setZhuyin} onSetup={()=>{setPlaying(null);setError('');}}/>:
      <form className="board-setup" onSubmit={event=>{
        event.preventDefault();
        try {const turns=createTeamTurns(names.slice(0,count));setPlaying(turns.teams.map(team=>team.name));setError('');}
        catch(error) {setError(String(error));}
      }}>
        <label>{game.title?<>👥 <UiText text="隊" visible={zhuyin}/></>:'隊伍數量'} <select aria-label="隊伍數量" value={count} onChange={event=>setCount(Number(event.target.value))}>
          {[2,3,4].map(number=><option value={number} key={number}>{game.title?`👥 ${number}`:`${number} 隊`}</option>)}
        </select></label>
        {names.slice(0,count).map((name,index)=><label key={index}>{game.title?<span>👥 {index+1}</span>:`第 ${index+1} 隊名稱`}
          <input aria-label={`第 ${index+1} 隊名稱`} value={name} maxLength={24} required onChange={event=>setNames(current=>current.map((value,i)=>i===index?event.target.value:value))}/>
        </label>)}
        {error&&<p role="alert" className="error">{error}</p>}
        <button type="submit" aria-label="開始棋盤遊戲">{game.title?<>▶️ <UiText text="開始遊戲" visible={zhuyin}/></>:'開始棋盤遊戲'}</button>
      </form>}
  </article>;
}
