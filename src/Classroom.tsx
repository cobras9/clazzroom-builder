import {useState} from 'react';
import {Link} from 'react-router-dom';
import type {Lesson} from './schema';
import {ZhuyinText} from './ZhuyinText';
import {sentencePuzzles,shuffledOrder} from './sentenceGame';

export const CLASSROOM_SECTIONS = [
  {id:'overview',title:'課程總覽'},
  {id:'reading',title:'課文閱讀'},
  {id:'patterns',title:'核心句型'},
  {id:'sentences',title:'句子遊戲'},
  {id:'cards',title:'抽牌遊戲'},
  {id:'quiz',title:'課堂小測驗'}
] as const;
export type ClassroomSection = typeof CLASSROOM_SECTIONS[number]['id'];

export function isClassroomSection(value:string|null):value is ClassroomSection {
  return CLASSROOM_SECTIONS.some(section=>section.id===value);
}

export function ClassroomSidebar({lesson,active}:{lesson:Lesson,active:ClassroomSection}) {
  return <nav className="lesson-nav" aria-label={`第 ${lesson.lesson} 課目錄`}>
    <Link to="/">← 所有課程</Link>
    <p className="lesson-nav-title">第 {lesson.lesson} 課 · {lesson.title}</p>
    <ul>{CLASSROOM_SECTIONS.map(section=><li key={section.id}>
      <Link aria-current={active===section.id?'page':undefined}
        to={section.id==='reading'?`/lessons/${lesson.id}/reading`:
          section.id==='overview'?`/lessons/${lesson.id}`:`/lessons/${lesson.id}?section=${section.id}`}>
        {section.title}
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
  const show = (id:ClassroomSection)=>section==='overview'||section===id;
  return <>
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
          <p className="big" aria-live="polite">{card.startsWith(key+':')&&items.includes(card.slice(key.length+1))?card.slice(key.length+1):'準備抽卡'}</p>
          <button onClick={()=>setCard(key+':'+items[Math.floor(Math.random()*items.length)])}>抽一張 🎴</button>
        </div>)}</div>
    </>}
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
