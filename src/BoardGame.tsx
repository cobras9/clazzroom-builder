import {useEffect,useReducer,useRef,useState} from 'react';
import type {BoardGame,GameText} from './schema';
import {ZhuyinText} from './ZhuyinText';
import {nextRandomIndex} from './gameRandom';
import {advanceBoard,createBoardState,type BoardState,type BoardAction} from './boardState';
import {createTeamTurns} from './teamTurns';

function Text({text,visible}:{text:GameText;visible:boolean}) {
  return <ZhuyinText line={{speaker:'',...text}} visible={visible}/>;
}

function Round({game,names,random,onSetup}:{game:BoardGame;names:string[];random:()=>number;onSetup:()=>void}) {
  const [difficulty,setDifficulty]=useState(0);
  const [zhuyin,setZhuyin]=useState(true);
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
      <label>遊戲難度 <select value={difficulty} disabled={!!pending} onChange={event=>setDifficulty(Number(event.target.value))}>
        <option value="0">Level 1：說一句</option><option value="1">Level 2：加細節</option><option value="2">Level 3：加比較或轉折</option>
      </select></label>
      <button type="button" className="secondary" aria-pressed={zhuyin} onClick={()=>setZhuyin(!zhuyin)}>{zhuyin?'隱藏注音':'顯示注音'}</button>
    </div>
    <p className="board-turn" ref={turnRef} tabIndex={-1}>{finished?`${game.rounds} 回合任務完成！`:`第 ${turns.round}/${game.rounds} 回合 · 輪到 ${turns.teams[turns.active].name}`}</p>
    <ul className="team-scores" aria-label="隊伍分數">{turns.teams.map((team,index)=><li key={team.id} aria-current={!finished&&turns.active===index?'true':undefined}>
      <strong>{team.name}</strong><span>⭐ {team.score} · 第 {positions[index]+1} 格</span>
    </li>)}</ul>
    <div className="actions">
      <button type="button" ref={dieRef} disabled={!!pending||finished} onClick={()=>dispatch({type:'roll',die:nextRandomIndex(6,-1,random)+1})}>🎲 擲骰</button>
      <button type="button" className="secondary" onClick={()=>dispatch({type:'reset'})}>重設遊戲</button>
      <button type="button" className="secondary" onClick={onSetup}>重新設定隊伍</button>
    </div>
    <p role="status" className="game-reward">{state.message}{finished?' 全隊一起慶祝中文練習，不比較誰先到終點。':''}</p>
    <div className={`board-play-area${task?' with-task':''}`}>
    {task&&pending&&<section className="board-task" aria-label="本回合任務" ref={taskRef} tabIndex={-1}>
      <h3>骰子 {pending.die} · 第 {pending.to+1} 格 · {task.icon}</h3>
      <Text text={task.prompts[difficulty]} visible={zhuyin}/>
      <details><summary>老師示例／需要時看提示</summary><Text text={task.examples[difficulty]} visible={zhuyin}/></details>
      <p>完成可得 {task.stars} 顆星。老師依本隊難度確認口說；拒絕動作或坐著完成也可以。</p>
      <div className="actions">
        <button type="button" onClick={()=>dispatch({type:'resolve',success:true,stars:task.stars})}>老師確認：完成</button>
        <button type="button" className="secondary" onClick={()=>dispatch({type:'resolve',success:false,stars:0})}>再試一次（留在原地）</button>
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
        {pending?.to===index&&<p className="pending-token">{turns.teams[turns.active].name} · 待確認</p>}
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
  return <article className="card play-game board-game" aria-label="遊戲大富翁">
    <h2>🎲 遊戲大富翁 Playground Adventure</h2>
    <p>2–4 隊合作輪流：擲骰 → 說中文 → 老師確認 → 才能前進。短棋盤繞圈練習，不比誰跑得快。</p>
    <p className="game-safety">只走不跑，不爬高、不強迫動作；可坐著找圖卡、用手勢或傳卡。挑戰格不是耐力比賽。</p>
    {playing?<Round game={game} names={playing} random={random} onSetup={()=>{setPlaying(null);setError('');}}/>:
      <form className="board-setup" onSubmit={event=>{
        event.preventDefault();
        try {const turns=createTeamTurns(names.slice(0,count));setPlaying(turns.teams.map(team=>team.name));setError('');}
        catch(error) {setError(String(error));}
      }}>
        <label>隊伍數量 <select value={count} onChange={event=>setCount(Number(event.target.value))}>
          {[2,3,4].map(number=><option value={number} key={number}>{number} 隊</option>)}
        </select></label>
        {names.slice(0,count).map((name,index)=><label key={index}>第 {index+1} 隊名稱
          <input value={name} maxLength={24} required onChange={event=>setNames(current=>current.map((value,i)=>i===index?event.target.value:value))}/>
        </label>)}
        {error&&<p role="alert" className="error">{error}</p>}
        <button type="submit">開始棋盤遊戲</button>
      </form>}
  </article>;
}
