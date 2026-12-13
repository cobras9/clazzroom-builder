import {useState} from 'react';
import type {Lesson} from './schema';
import {ZhuyinText} from './ZhuyinText';

export function LessonContent({lesson}:{lesson:Lesson}) {
  const [card,setCard] = useState('');
  return <>
    <h2>核心句型</h2>
    <div className="grid">{lesson.patterns.map((pattern,index)=>
      <div className="card" key={index}><h3>{pattern}</h3></div>)}</div>
    <h2>🎴 抽牌遊戲</h2>
    <div className="grid">{Object.entries(lesson.activities).map(([key,items])=>
      <div className="card" key={key}>
        <h3>{key}</h3>
        <p className="big">{card.startsWith(key+':')&&items.includes(card.slice(key.length+1))?card.slice(key.length+1):'準備抽卡'}</p>
        <button onClick={()=>setCard(key+':'+items[Math.floor(Math.random()*items.length)])}>抽一張 🎴</button>
      </div>)}</div>
    <h2>課堂小測驗</h2>
    {lesson.quiz.map((quiz,index)=><details className="card" key={index}>
      <summary>{quiz.question}</summary><p>{quiz.answer}</p>
    </details>)}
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
