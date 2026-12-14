import {useState} from 'react';
import {Link} from 'react-router-dom';
import {hasScenarioGame,scenarioGameTitle,type Lesson} from './schema';
import {ZhuyinText} from './ZhuyinText';
import {sentencePuzzles,shuffledOrder} from './sentenceGame';
import {MysteryGame,PhysicalMission} from './PlayGames';
import {nextRandomIndex} from './gameRandom';
import {PlaygroundBoard} from './BoardGame';

export const CLASSROOM_SECTIONS = [
  {id:'overview',title:'課程總覽'},
  {id:'reading',title:'課文閱讀'},
  {id:'patterns',title:'核心句型'},
  {id:'sentences',title:'句子遊戲'},
  {id:'cards',title:'抽牌遊戲'},
  {id:'mission',title:'課堂任務'},
  {id:'mystery',title:'🕵️ 誰是神秘病人？'},
  {id:'physical',title:'🚑 醫院緊急任務'},
  {id:'board',title:'🎲 遊戲大富翁'},
  {id:'quiz',title:'課堂小測驗'}
] as const;
export type ClassroomSection = typeof CLASSROOM_SECTIONS[number]['id'];

const classroomMissions:Partial<Record<number,{title:string;text:string}>> = {
  7:{title:'🏥 小小中文診所',text:'四人輪流當醫生、病人、護士與朋友，練習五個核心句型。'},
  8:{title:'🎪 遊戲嘉年華',text:'四個活動站：尋寶、勇氣、動作挑戰、時間句型。第三堂綜合運用。'},
  9:{title:'🏘️ 我的鄰居小地圖',text:'第一堂聽說與搬家，第二堂找位置與比遠近，第三堂反義詞配對與鄰居介紹。小組輪流抽牌，在虛構地圖上說完整句子。'},
  10:{title:'🎎 文化週小小策展人',text:'第一堂認識展品與「除了…還…」，第二堂排練才藝、練習「怎麼辦」「…就好了」，第三堂布置展位並做短介紹。夾豆子用紙團或大毛球代替。'},
  11:{title:'🎡 遊樂園小導遊',text:'第一堂分享經驗「又…了一次」，第二堂用動作練「一會兒…一會兒…」「V來V去」，第三堂規劃路線並扮演導遊，用「更」比較感受。'},
  12:{title:'🎂 生日卡片工作坊',text:'第一堂選圖案「在…上」，第二堂動手做卡片「V好了」，第三堂和同伴交換祝福「收到」「應該」。可用虛構對象，不需公開真實生日。'}
};

export function isClassroomSection(value:string|null):value is ClassroomSection {
  return CLASSROOM_SECTIONS.some(section=>section.id===value);
}

export function ClassroomSidebar({lesson,active}:{lesson:Lesson,active:ClassroomSection}) {
  return <nav className="lesson-nav" aria-label={`第 ${lesson.lesson} 課目錄`}>
    <Link to="/">← 所有課程</Link>
    <p className="lesson-nav-title">第 {lesson.lesson} 課 · {lesson.title}</p>
    <ul>{CLASSROOM_SECTIONS.filter(section=>
      (section.id!=='mystery'||hasScenarioGame(lesson,'mystery'))&&
      (section.id!=='physical'||hasScenarioGame(lesson,'physical'))&&
      (section.id!=='board'||lesson.boardGame)).map(section=><li key={section.id}>
      <Link aria-current={active===section.id?'page':undefined}
        to={section.id==='reading'?`/lessons/${lesson.id}/reading`:
          section.id==='overview'?`/lessons/${lesson.id}`:`/lessons/${lesson.id}?section=${section.id}`}>
        {section.id==='mystery'||section.id==='physical'?scenarioGameTitle(lesson,section.id):
          section.id==='board'?lesson.boardGame?.title?.text??section.title:section.title}
      </Link>
    </li>)}</ul>
  </nav>;
}

export function SentenceGame({lesson}:{lesson:Lesson}) {
  const puzzles = sentencePuzzles(lesson);
  const [index,setIndex] = useState(0);
  const [order,setOrder] = useState(()=>puzzles[0]?shuffledOrder(puzzles[0].pieces):[]);
  const [picked,setPicked] = useState<number[]>([]);
  if (!puzzles.length) return <p className="card">這一課沒有可重組的句子。</p>;
  const current = index<puzzles.length?index:0;
  const puzzle = puzzles[current];
  const pieceOrder = order.length===puzzle.pieces.length?order:puzzle.pieces.map((_,i)=>i);
  const answer = picked.map(i=>puzzle.pieces[i]).join('');
  const done = picked.length===puzzle.pieces.length;
  const correct = done && answer===puzzle.text;
  function next() {
    const nextIndex = (current+1)%puzzles.length;
    setIndex(nextIndex);setOrder(shuffledOrder(puzzles[nextIndex].pieces));setPicked([]);
  }
  return <article className="card sentence-game" aria-label="句子重組遊戲">
    <h3>句子重組 · 第 {current+1}／{puzzles.length} 題</h3>
    <p>依照順序點選片語，排出 <strong>{puzzle.speaker}</strong> 說的話。</p>
    <p className="sentence-answer" data-testid="sentence-answer">{answer||'　'}</p>
    <div className="sentence-pieces" role="group" aria-label="可選片語">{pieceOrder.map(pieceIndex=>
      <button type="button" className="secondary" key={pieceIndex} disabled={picked.includes(pieceIndex)}
        onClick={()=>setPicked(value=>[...value,pieceIndex])}>{puzzle.pieces[pieceIndex]}</button>)}</div>
    <p className="sentence-result" role="status">{!done?'':correct?'✅ 答對了！':`❌ 再試一次。正確答案：${puzzle.text}`}</p>
    <div className="actions">
      <button type="button" className="secondary" disabled={!picked.length} onClick={()=>setPicked([])}>重新排列</button>
      <button type="button" onClick={next}>下一題 →</button>
    </div>
  </article>;
}

export function LessonContent({lesson,section='overview'}:{lesson:Lesson,section?:ClassroomSection}) {
  const [card,setCard] = useState('');
  const mission = classroomMissions[lesson.lesson];
  const show = (id:ClassroomSection)=>section==='overview'||section===id;
  function draw(key:string,items:string[]) {
    setCard(previous=>{
      const next=nextRandomIndex(items.length,items.findIndex(item=>previous===key+':'+item));
      return key+':'+items[next];
    });
  }
  return <>
    {lesson.boardGame&&section==='overview'&&<section className="card">
      <h2>棋盤闖關遊戲</h2><Link className="button" to={`/lessons/${lesson.id}?section=board`}>{lesson.boardGame.title?.text??'🎲 遊戲大富翁'}</Link>
    </section>}
    {section==='board'&&(lesson.boardGame?<PlaygroundBoard key={JSON.stringify(lesson.boardGame)} game={lesson.boardGame}/>:<p>這一課尚未設定棋盤遊戲。</p>)}
    {lesson.playGames&&section==='overview'&&<section className="card">
      <h2>合作闖關遊戲</h2><div className="actions">
        {hasScenarioGame(lesson,'mystery')&&<Link className="button" to={`/lessons/${lesson.id}?section=mystery`}>{scenarioGameTitle(lesson,'mystery')}</Link>}
        {hasScenarioGame(lesson,'physical')&&<Link className="button secondary" to={`/lessons/${lesson.id}?section=physical`}>{scenarioGameTitle(lesson,'physical')}</Link>}
      </div>
    </section>}
    {section==='mystery'&&(hasScenarioGame(lesson,'mystery')&&lesson.playGames?<MysteryGame key={JSON.stringify(lesson.playGames)} games={lesson.playGames}/>:<p>這一課尚未設定神秘任務遊戲。</p>)}
    {section==='physical'&&(hasScenarioGame(lesson,'physical')&&lesson.playGames?<PhysicalMission key={JSON.stringify(lesson.playGames)} games={lesson.playGames}/>:<p>這一課尚未設定實體任務遊戲。</p>)}
    {show('patterns')&&<>
      <h2>核心句型</h2>
      <div className="grid">{lesson.patterns.map((pattern,index)=>
        <div className="card" key={index}><h3>{pattern}</h3></div>)}</div>
    </>}
    {show('sentences')&&<>
      <h2>🧩 句子遊戲</h2>
      <SentenceGame key={lesson.id} lesson={lesson}/>
    </>}
    {show('cards')&&<>
      <h2>🎴 抽牌遊戲</h2>
      <div className="grid">{Object.entries(lesson.activities).map(([key,items])=>
        <div className="card" key={key}>
          <h3>{key}</h3>
          <p>先抽牌，再用中文說一句完整的話。</p>
          <p className="big" aria-live="polite">{card.startsWith(key+':')&&items.includes(card.slice(key.length+1))?card.slice(key.length+1):'準備抽卡'}</p>
          <button onClick={()=>draw(key,items)}>抽一張 🎴</button>
        </div>)}</div>
    </>}
    {show('mission')&&mission&&<section className="card">
      <h2>{mission.title}</h2>
      <p>{mission.text}</p>
    </section>}
    {show('quiz')&&<>
      <h2>課堂小測驗</h2>
      {lesson.quiz.map((quiz,index)=><details className="card" key={index}>
        <summary>{quiz.question}</summary><p>{quiz.answer}</p>
      </details>)}
    </>}
  </>;
}

export function ReadingContent({lesson,preview=false}:{lesson:Lesson,preview?:boolean}) {
  const [show,setShow] = useState(true);
  const [focus,setFocus] = useState(-1);
  const activeFocus = focus<lesson.lines.length?focus:-1;
  const dialogueId = preview?'studio-dialogue':'dialogue';
  return <>
    <div className="actions">
      <button aria-pressed={show} aria-controls={dialogueId} onClick={()=>setShow(!show)}>
        {show?'隱藏注音':'顯示注音'}
      </button>
      <button onClick={()=>setFocus(activeFocus>=lesson.lines.length-1?-1:activeFocus+1)}>下一句 →</button>
      <button onClick={()=>setFocus(-1)}>全部顯示</button>
      {!preview && <button onClick={()=>window.print()}>列印</button>}
    </div>
    <div id={dialogueId}>{lesson.lines.map((line,index)=>
      <article key={index} className={'reading '+(activeFocus===index?'focused':activeFocus>=0?'dim':'')}>
        <strong>{line.speaker}</strong><ZhuyinText line={line} visible={show}/>
      </article>)}</div>
  </>;
}
