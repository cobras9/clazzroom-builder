import {useState} from 'react';
import {Link,Routes,Route,useParams} from 'react-router-dom';
import {lessons} from './data';
import type {Lesson} from './schema';
import {ZhuyinText} from './ZhuyinText';
import {validateLesson} from './schema';
function Home(){return <><h1>🌈 小光頭華語教室</h1><p className="lead">情境 → 說 → 玩 → 任務 → 讀與寫</p><div className="grid">{lessons.map(l=><article className="card" key={l.id}><span className="eyebrow">第 {l.lesson} 課 · {l.sessions} 堂</span><h2>{l.title}</h2><p>{l.patterns.join(' · ')}</p><Link className="button" to={'/lessons/'+l.id}>進入課程 →</Link></article>)}</div><Link to="/studio" className="button secondary">✏️ Teacher Studio</Link></>}
function LessonPage(){const {id}=useParams();const lesson=lessons.find(l=>l.id===id);const [card,setCard]=useState('');if(!lesson)return <p>找不到這一課。</p>;return <><Link to="/">← 所有課程</Link><h1>第{lesson.lesson}課｜{lesson.title}</h1><p className="lead">{lesson.patterns.join('　·　')}</p><div className="actions"><Link className="button" to={'/lessons/'+id+'/reading'}>📖 課文閱讀</Link><Link className="button secondary" to="/studio">✏️ 編輯內容</Link></div><h2>核心句型</h2><div className="grid">{lesson.patterns.map(x=><div className="card" key={x}><h3>{x}</h3></div>)}</div><h2>🎴 抽牌遊戲</h2><div className="grid">{Object.entries(lesson.activities).map(([key,items])=><div className="card" key={key}><h3>{key}</h3><p className="big">{card.startsWith(key+':')?card.slice(key.length+1):'準備抽卡'}</p><button onClick={()=>setCard(key+':'+items[Math.floor(Math.random()*items.length)])}>抽一張 🎴</button></div>)}</div><h2>課堂小測驗</h2>{lesson.quiz.map((q,i)=><details className="card" key={i}><summary>{q.question}</summary><p>{q.answer}</p></details>)}</>}
function Reader(){const {id}=useParams();const lesson=lessons.find(l=>l.id===id);const [show,setShow]=useState(true);const [focus,setFocus]=useState(-1);if(!lesson)return <p>找不到這一課。</p>;return <><Link to={'/lessons/'+id}>← 回教學頁</Link><h1>{lesson.title} · 課文閱讀</h1><div className="actions"><button aria-pressed={show} aria-controls="dialogue" onClick={()=>setShow(!show)}>{show?'隱藏注音':'顯示注音'}</button><button onClick={()=>setFocus(focus>=lesson.lines.length-1?-1:focus+1)}>下一句 →</button><button onClick={()=>setFocus(-1)}>全部顯示</button><button onClick={()=>window.print()}>列印</button></div><div id="dialogue">{lesson.lines.map((line,i)=><article key={i} className={'reading '+(focus===i?'focused':focus>=0?'dim':'')}><strong>{line.speaker}</strong><ZhuyinText line={line} visible={show}/></article>)}</div></>}
function Studio(){
  const [draft,setDraft]=useState(JSON.stringify(lessons[0],null,2));
  const [error,setError]=useState('');
  const [preview,setPreview]=useState<Lesson|null>(null);
  const [name,setName]=useState('lesson-new.json');
  async function load(file:File){
    try {setDraft(await file.text());setName(file.name);setError('');setPreview(null);}
    catch(e){setError(String(e));setPreview(null);}
  }
  function check(){
    try {setPreview(validateLesson(JSON.parse(draft)));setError('');}
    catch(e){setError(String(e));setPreview(null);}
  }
  function download(){
    try{
      const parsed=validateLesson(JSON.parse(draft));
      const file=new Blob([JSON.stringify(parsed,null,2)],{type:'application/json'});
      const a=document.createElement('a');
      a.href=URL.createObjectURL(file);a.download=name;a.click();URL.revokeObjectURL(a.href);
      setError('');
    }catch(e){setError(String(e));setPreview(null);}
  }
  return <><Link to="/">← 回首頁</Link><h1>✏️ Teacher Studio</h1><p>Phase 1: import, validate, preview and export JSON. Changes are local until committed to GitHub.</p><p>Validation checks structure and annotation coverage, not linguistic correctness or dialogue completeness.</p><div className="actions"><label htmlFor="lesson-import">匯入 JSON</label><input id="lesson-import" type="file" accept=".json,application/json" onChange={e=>e.target.files?.[0]&&load(e.target.files[0])}/><button onClick={check}>驗證與預覽</button><button onClick={download}>下載 JSON</button></div><textarea aria-label="Lesson JSON editor" spellCheck={false} value={draft} onChange={e=>{setDraft(e.target.value);setPreview(null);setError('')}}/>{error&&<p role="alert" className="error">{error}</p>}{preview&&<div className="card"><h2>{preview.title}</h2><p>{preview.lines.length} 句對話 · {preview.patterns.length} 個句型 · {preview.sessions} 堂課</p></div>}</>;
}
export default function App(){return <div className="shell"><header><Link to="/" className="brand">🌈 小光頭 · Clazzroom Builder</Link><nav><Link to="/">課程</Link><Link to="/studio">Teacher Studio</Link></nav></header><main><Routes><Route path="/" element={<Home/>}/><Route path="/lessons/:id" element={<LessonPage/>}/><Route path="/lessons/:id/reading" element={<Reader/>}/><Route path="/studio" element={<Studio/>}/><Route path="*" element={<Home/>}/></Routes></main><footer>小光頭華語教室 · React content-driven prototype</footer></div>}
