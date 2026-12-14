import {useEffect,useRef,useState} from 'react';
import type {GameText,PlayGames} from './schema';
import {ZhuyinText} from './ZhuyinText';
import {missionPatients,nextRandomIndex} from './gameRandom';
import {UiText} from './UiText';

function Annotated({text,visible=true}:{text:GameText,visible?:boolean}) {
  return <ZhuyinText line={{speaker:'',...text}} visible={visible}/>;
}

function useCountdown(seconds:number) {
  const [remaining,setRemaining]=useState(seconds);
  const [running,setRunning]=useState(false);
  const remainingRef=useRef(seconds);
  function update(value:number) {remainingRef.current=value;setRemaining(value);}
  useEffect(()=>{
    if(!running)return;
    const deadline=Date.now()+remainingRef.current*1000;
    const interval=window.setInterval(()=>{
      const next=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      remainingRef.current=next;setRemaining(next);
      if(next===0)setRunning(false);
    },100);
    return ()=>window.clearInterval(interval);
  },[running]);
  return {
    remaining,running,
    toggle:()=>setRunning(value=>!value),
    reset:()=>{setRunning(false);update(seconds);},
    pause:()=>setRunning(false)
  };
}

type Countdown=ReturnType<typeof useCountdown>;
function Timer({timer,disabled,expiry,zhuyin=true}:{timer:Countdown,disabled:boolean,expiry?:GameText,zhuyin?:boolean}) {
  if(expiry)return <div className="game-timer">
    <div className="game-clock" role="timer" aria-label={`剩餘 ${timer.remaining} 秒`}>
      ⏱️ {timer.remaining} <UiText text="秒" visible={zhuyin}/>
    </div>
    {timer.remaining===0&&<div role="status"><Annotated text={expiry} visible={zhuyin}/></div>}
    <div className="actions">
      <button type="button" aria-label={timer.running?'暫停倒數':'開始倒數'} disabled={disabled||timer.remaining===0} onClick={timer.toggle}>
        {timer.running?'⏸️':<>▶️ <UiText text="開始" visible={zhuyin}/></>}
      </button>
      <button type="button" className="secondary" aria-label="重設倒數" onClick={timer.reset}>🔄 ⏱️</button>
    </div>
  </div>;
  return <div className="game-timer">
    <p role="timer" aria-label="剩餘秒數">{timer.remaining} 秒</p>
    {timer.remaining===0&&<p role="status">時間到了！可以重設再練習，不扣星星。</p>}
    <div className="actions">
      <button type="button" disabled={disabled||timer.remaining===0} onClick={timer.toggle}>
        {timer.running?'暫停倒數':'開始倒數'}
      </button>
      <button type="button" className="secondary" onClick={timer.reset}>重設倒數</button>
    </div>
  </div>;
}

function PatientCard({patient,zhuyin,presentation}:{patient:PlayGames['patients'][number],zhuyin:boolean,presentation?:PlayGames['presentation']}) {
  return <section className="patient-card" aria-label={presentation?'任務資料':'病人資料'}>
    {!presentation&&<h3>虛構病人卡</h3>}
    {([['病人','name'],['症狀','symptoms'],['開始時間','started'],['原因線索','clue']] as const).map(([label,field])=>
      <div key={field}>{presentation?<Annotated text={presentation.fields[['name','symptoms','started','clue'].indexOf(field)]} visible={zhuyin}/>:<strong>{label}</strong>}<Annotated text={patient[field]} visible={zhuyin}/></div>)}
  </section>;
}

function Options({zhuyin,setZhuyin,difficulty,setDifficulty,annotated=false}:{
  zhuyin:boolean,setZhuyin:(value:boolean)=>void,difficulty:number,setDifficulty:(value:number)=>void,annotated?:boolean
}) {
  if(annotated)return <div className="game-options">
    <label>🎚️ Level <select aria-label="遊戲難度" value={difficulty} onChange={event=>setDifficulty(Number(event.target.value))}>
      {[0,1,2].map(level=><option key={level} value={level}>Level {level+1}</option>)}
    </select></label>
    <button type="button" className="secondary" aria-label={zhuyin?'隱藏注音':'顯示注音'} aria-pressed={zhuyin} onClick={()=>setZhuyin(!zhuyin)}>
      ㄅㄆㄇ {zhuyin?'✓':'✗'}
    </button>
  </div>;
  return <div className="game-options">
    <label>遊戲難度 <select value={difficulty} onChange={event=>setDifficulty(Number(event.target.value))}>
      <option value={0}>入門：句型提示</option><option value={1}>合作：階段提示</option><option value={2}>挑戰：自己組句</option>
    </select></label>
    <button type="button" className="secondary" aria-pressed={zhuyin} onClick={()=>setZhuyin(!zhuyin)}>
      {zhuyin?'隱藏注音':'顯示注音'}
    </button>
  </div>;
}

export function MysteryGame({games,random=Math.random}:{games:PlayGames,random?:()=>number}) {
  const p=games.presentation;
  const [index,setIndex]=useState(-1);
  const [shown,setShown]=useState(false);
  const [stage,setStage]=useState(0);
  const [stars,setStars]=useState(0);
  const [zhuyin,setZhuyin]=useState(true);
  const [difficulty,setDifficulty]=useState(0);
  const timer=useCountdown(games.mystery.seconds);
  const patient=index<0?null:games.patients[index];
  function next() {
    setIndex(nextRandomIndex(games.patients.length,index,random));
    setShown(false);setStage(0);timer.reset();
  }
  function complete() {
    if(!patient||stage>=3)return;
    setStage(stage+1);
    if(stage===2) {setStars(stars+1);timer.pause();setShown(false);}
  }
  return <article className="card play-game" aria-label={p?p.titles.mystery.text:'神秘病人遊戲'}>
    <h2>{p?<Annotated text={p.titles.mystery} visible={zhuyin}/>:'🕵️ 誰是神秘病人？'}</h2>
    {p?<><Annotated text={p.intro} visible={zhuyin}/><div className="game-safety"><Annotated text={p.safety} visible={zhuyin}/></div></>:<>
      <p>3–4 人合作：一人看卡，其他人問診、傳話、推理。老師確認完成三階段，才得一顆星。</p>
      <p className="game-safety">全是虛構情境，不是診斷。請勿分享真實健康資料；真的不舒服要告訴老師。</p>
    </>}
    <Options {...{zhuyin,setZhuyin,difficulty,setDifficulty}} annotated={!!p}/>
    {p?<Annotated text={p.levels[difficulty]} visible={zhuyin}/>:<p>{['入門：跟著句型說，一次問一個線索。','合作：輪流提問、傳話，每人都要說一句。','挑戰：多問開始時間，提出兩個故事推論或說還不知道。'][difficulty]}</p>}
    <div className="actions">
      {p?<button type="button" aria-label={patient?'🔄 下一張卡':'🎲 產生神秘卡'} onClick={next}>
        {patient?'🔄 ':'🎲 '}<UiText text={patient?'下一張卡':'神秘卡'} visible={zhuyin}/>
      </button>:<button type="button" onClick={next}>{patient?'🔄 下一位病人':'🎲 產生神秘病人'}</button>}
      <button type="button" className="secondary" disabled={!patient} aria-expanded={shown}
        aria-controls="mystery-patient" aria-label={p?(shown?'隱藏任務資料':'顯示任務資料'):undefined} onClick={()=>setShown(!shown)}>
        {p?<>{shown?'🙈 ':'👁️ '}<UiText text={shown?'藏資料':'看資料'} visible={zhuyin}/></>:shown?'隱藏病人資料':'顯示病人資料'}
      </button>
    </div>
    {p?<UiText text="只給看卡的人看。看完了，請藏資料。" visible={zhuyin}/>:
      <p>顯示前請關閉投影或讓其他人轉身，只讓看卡者靠近；看完立即隱藏，再開始問診。</p>}
    {shown&&patient?<div id="mystery-patient"><PatientCard patient={patient} zhuyin={zhuyin} presentation={p}/></div>:
      p?<Annotated text={p.ready} visible={zhuyin}/>:<p className="secret-placeholder">{patient?'病人資料已隱藏，請用問答找出線索。':'按產生按鈕開始。'}</p>}
    <Timer timer={timer} disabled={!patient||stage===3} expiry={p?.expiry} zhuyin={zhuyin}/>
    {p?<button type="button" disabled={!patient||stage===3||shown} onClick={complete}
      aria-label={stage<3?`老師確認：完成${games.mystery.stages[stage].title}`:'本輪已完成'}>
      {stage<3?<>✅ <UiText text="老師說完成" visible={zhuyin}/>{games.mystery.stages[stage].titleText?
        <span className="ui-text"><Annotated text={games.mystery.stages[stage].titleText!} visible={zhuyin}/></span>:games.mystery.stages[stage].title}</>:
        <>✅ <UiText text="完成了" visible={zhuyin}/></>}
    </button>:<button type="button" disabled={!patient||stage===3||shown} onClick={complete}>
      {stage<3?`老師確認：完成${games.mystery.stages[stage].title}`:'本輪已完成'}
    </button>}
    <div role="status" className="game-reward">{p?<>⭐ {stars}{stage===3&&<Annotated text={p.complete} visible={zhuyin}/>}</>:<>⭐ 星星：{stars}{stage===3?' · 三階段完成！換人看卡，再挑戰一次。':''}</>}</div>
    <ol className="game-steps">{games.mystery.stages.map((step,i)=><li key={i} aria-current={stage===i?'step':undefined}>
      <h3>{step.titleText?<Annotated text={step.titleText} visible={zhuyin}/>:step.title} {stage>i?'✓':''}</h3>
      {difficulty===0&&<Annotated text={step.prompt} visible={zhuyin}/>}
    </li>)}</ol>
  </article>;
}

export function PhysicalMission({games,random=Math.random}:{games:PlayGames,random?:()=>number}) {
  const p=games.presentation;
  const [patients,setPatients]=useState<number[]>([]);
  const [active,setActive]=useState(0);
  const [progress,setProgress]=useState([0,0,0]);
  const [zhuyin,setZhuyin]=useState(true);
  const [difficulty,setDifficulty]=useState(0);
  const timer=useCountdown(games.physical.seconds);
  const patient=patients.length?games.patients[patients[active]]:null;
  const finished=patients.length===3&&progress.every(value=>value===3);
  function generate() {
    setPatients(missionPatients(games.patients.length,random));setActive(0);setProgress([0,0,0]);timer.reset();
  }
  function complete() {
    if(!patient||progress[active]>=3)return;
    const next=progress.map((value,i)=>i===active?value+1:value);
    setProgress(next);
    if(next.every(value=>value===3))timer.pause();
  }
  return <article className="card play-game" aria-label={p?p.titles.physical.text:'醫院緊急任務遊戲'}>
    <h2>{p?<Annotated text={p.titles.physical} visible={zhuyin}/>:'🚑 醫院緊急任務'}</h2>
    {p?<><Annotated text={p.intro} visible={zhuyin}/><div className="game-safety"><Annotated text={p.safety} visible={zhuyin}/></div></>:<>
    <p>合作照顧三位虛構病人。每位完成找病人、找幫手、向老師報告三站，全隊獲得徽章。</p>
    <p className="game-safety">只走不跑，不接觸身體、不搬人、不給醫療建議。可坐著傳卡完成相同任務。</p></>}
    <Options {...{zhuyin,setZhuyin,difficulty,setDifficulty}} annotated={!!p}/>
    {p?<Annotated text={p.levels[difficulty]} visible={zhuyin}/>:<p>{['入門：看提示說一句，可以跟讀或坐著傳卡。','合作：各站換一位說話的人，報告時加上開始時間。','挑戰：報告者先聽傳話，不直接讀卡，再用自己的話報告。'][difficulty]}</p>}
    {p?<button type="button" aria-label={patient?'🔄 產生下一組任務':'🎲 產生任務'} onClick={generate}>
      {patient?'🔄 ':'🎲 '}<UiText text={patient?'下一組任務':'任務'} visible={zhuyin}/>
    </button>:<button type="button" onClick={generate}>{patient?'🔄 產生下一組任務':'🎲 產生任務'}</button>}
    <Timer timer={timer} disabled={!patient||finished} expiry={p?.expiry} zhuyin={zhuyin}/>
    {patient&&<>
      {p?<>
        <div className="actions" role="group" aria-label="三張任務卡進度">{patients.map((index,i)=>
          <button type="button" className="secondary" key={games.patients[index].id} aria-pressed={active===i}
            aria-label={`第 ${i+1} 張卡 · ${progress[i]}/3 站`} onClick={()=>setActive(i)}>🃏 {i+1} · {progress[i]}/3</button>)}</div>
        <div className="actions">
          <button type="button" disabled={progress[active]===3} onClick={complete}
            aria-label={progress[active]===3?'這張卡三站都完成了':`老師確認：完成第 ${progress[active]+1} 站`}>
            {progress[active]===3?<>✅ <UiText text="這張卡三站都完成了" visible={zhuyin}/></>:
              <>✅ <UiText text="老師說完成" visible={zhuyin}/> 🚩 {progress[active]+1}</>}
          </button>
          <button type="button" className="secondary" aria-label="下一張卡 →" onClick={()=>setActive((active+1)%3)}>
            <UiText text="下一張卡" visible={zhuyin}/> →
          </button>
        </div>
      </>:<>
        <div className="actions" role="group" aria-label="三位病人進度">{patients.map((index,i)=>
          <button type="button" className="secondary" key={games.patients[index].id} aria-pressed={active===i}
            onClick={()=>setActive(i)}>第 {i+1} 位 · {progress[i]}/3 站</button>)}</div>
        <div className="actions">
          <button type="button" disabled={progress[active]===3} onClick={complete}>
            {progress[active]===3?'這位病人三站已完成':`老師確認：完成第 ${progress[active]+1} 站`}
          </button>
          <button type="button" className="secondary" onClick={()=>setActive((active+1)%3)}>下一位病人 →</button>
        </div>
      </>}
      <div role="status" className="game-reward">{p?<>🏅 {progress.reduce((sum,value)=>sum+value,0)}/9{finished&&<Annotated text={p.complete} visible={zhuyin}/>}</>:finished?'🏅 過關！小小醫院救援隊 · 三位病人都完成三站！':
        `已完成 ${progress.reduce((sum,value)=>sum+value,0)}/9 個站點`}</div>
      <PatientCard patient={patient} zhuyin={zhuyin} presentation={p}/>
      <ol className="game-steps">{games.physical.stations.map((station,i)=><li key={i}
        aria-current={progress[active]===i?'step':undefined}>
        <h3>{station.titleText?<><span>{i+1} · </span><Annotated text={station.titleText} visible={zhuyin}/></>:<>第 {i+1} 站：{station.title}</>} {progress[active]>i?'✓':''}</h3>
        {difficulty===0&&<Annotated text={station.prompt} visible={zhuyin}/>}
      </li>)}</ol>
      <details><summary>{p?<>🤝 <UiText text="提示卡" visible={zhuyin}/></>:'幫手角色卡（老師備課／入門提示）'}</summary>
        {games.helpers.map((text,i)=><Annotated key={i} text={text} visible={zhuyin}/>)}</details>
    </>}
    {!patient&&<p role="status" className="game-reward">{p?'🏅 0/9':'已完成 0/9 個站點'}</p>}
  </article>;
}
