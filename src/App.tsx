import {Link,Routes,Route,useParams,useSearchParams} from 'react-router-dom';
import {lessons} from './data';
import {CLASSROOM_SECTIONS,ClassroomSidebar,LessonContent,ReadingContent,isClassroomSection} from './Classroom';
import Studio from './Studio';
function Home(){return <><h1>🌈 小光頭華語教室</h1><p className="lead">情境 → 說 → 玩 → 任務 → 讀與寫</p><div className="grid">{lessons.map(l=><article className="card" key={l.id}><span className="eyebrow">第 {l.lesson} 課 · {l.sessions} 堂</span><h2>{l.title}</h2><p>{l.patterns.join(' · ')}</p><Link className="button" to={'/lessons/'+l.id}>進入課程 →</Link></article>)}</div><Link to="/studio" className="button secondary">✏️ Teacher Studio</Link></>}
function LessonPage(){
  const {id}=useParams();const [params]=useSearchParams();
  const lesson=lessons.find(l=>l.id===id);if(!lesson)return <p>找不到這一課。</p>;
  const requested=params.get('section');
  const section=isClassroomSection(requested)?requested:
    requested==='games'?'cards':requested==='assessment'?'quiz':'overview';
  const title=CLASSROOM_SECTIONS.find(s=>s.id===section)!.title;
  return <div className="lesson-shell"><ClassroomSidebar lesson={lesson} active={section}/><div className="lesson-main">
    <span className="eyebrow">{title}</span>
    <h1>第{lesson.lesson}課｜{lesson.title}</h1>
    {section==='overview'&&<><p className="lead">{lesson.patterns.join('　·　')}</p><div className="actions"><Link className="button" to={'/lessons/'+id+'/reading'}>📖 課文閱讀</Link><Link className="button secondary" to={'/studio?lesson='+id}>✏️ 編輯內容</Link></div></>}
    {requested==='reading'?<ReadingContent key={lesson.id} lesson={lesson}/>:
      <LessonContent key={lesson.id+section} lesson={lesson} section={section}/>}
  </div></div>}
function Reader(){const {id}=useParams();const lesson=lessons.find(l=>l.id===id);if(!lesson)return <p>找不到這一課。</p>;return <div className="lesson-shell"><ClassroomSidebar lesson={lesson} active="reading"/><div className="lesson-main"><Link to={'/lessons/'+id}>← 回教學頁</Link><h1>{lesson.title} · 課文閱讀</h1><ReadingContent key={lesson.id} lesson={lesson}/></div></div>}
export default function App(){return <div className="shell"><header><Link to="/" className="brand">🌈 小光頭 · Clazzroom Builder</Link><nav><Link to="/">課程</Link><Link to="/studio">Teacher Studio</Link></nav></header><main><Routes><Route path="/" element={<Home/>}/><Route path="/lessons/:id" element={<LessonPage/>}/><Route path="/lessons/:id/reading" element={<Reader/>}/><Route path="/studio" element={<Studio/>}/><Route path="*" element={<Home/>}/></Routes></main><footer>小光頭華語教室 · React content-driven prototype</footer></div>}
