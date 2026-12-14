import {useEffect,useMemo,useRef,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {ZodError} from 'zod';
import {lessons} from './data';
import {LessonContent,ReadingContent} from './Classroom';
import {validateLesson,hasScenarioGame,scenarioGameTitle,type Lesson} from './schema';
import {isHanzi} from './zhuyin';
import {
  addDraft,createWorkspace,duplicateLesson,moveItem,newLesson,nextLessonNumber,
  readWorkspace,saveWorkspace,updateDialogueText
} from './studioState';

function errorText(error:unknown) {
  return error instanceof ZodError
    ? error.issues.map(issue=>`${issue.path.join('.')}: ${issue.message}`).join('\n')
    : String(error);
}

function ReorderControls({label,index,count,move,remove}:{
  label:string,index:number,count:number,move:(to:number)=>void,remove:()=>void
}) {
  return <div className="studio-reorder">
    <button type="button" className="secondary" aria-label={`上移${label}`}
      disabled={index===0} onClick={()=>move(index-1)}>↑</button>
    <button type="button" className="secondary" aria-label={`下移${label}`}
      disabled={index===count-1} onClick={()=>move(index+1)}>↓</button>
    <button type="button" className="secondary" aria-label={`刪除${label}`} onClick={remove}>刪除</button>
  </div>;
}

export default function Studio() {
  const [search,setSearch] = useSearchParams();
  const [initial] = useState(()=>{
    try {
      const loaded = readWorkspace(window.localStorage,lessons);
      const requested = loaded.workspace.drafts.find(draft=>draft.lesson.id===search.get('lesson'));
      return requested?{...loaded,workspace:{...loaded.workspace,selected:requested.key}}:loaded;
    } catch(error) {
      return {workspace:createWorkspace(lessons),error:`無法使用本機儲存。${String(error)}`,canSave:false};
    }
  });
  const [workspace,setWorkspace] = useState(initial.workspace);
  const [canSave,setCanSave] = useState(initial.canSave);
  const [storageError,setStorageError] = useState(initial.error);
  const [operationError,setOperationError] = useState('');
  const [message,setMessage] = useState('');
  const [newDeck,setNewDeck] = useState('');
  const [previewMode,setPreviewMode] = useState('reading');
  const previewRef = useRef<HTMLElement>(null);
  const editorRef = useRef<HTMLFormElement>(null);
  const active = workspace.drafts.find(draft=>draft.key===workspace.selected)!;
  const lesson = active.lesson;
  const activePreviewMode=(previewMode==='mystery'&&!hasScenarioGame(lesson,'mystery'))||
    (previewMode==='physical'&&!hasScenarioGame(lesson,'physical'))||
    (!lesson.boardGame&&previewMode==='board')?'reading':previewMode;
  const validation = useMemo(()=>{
    try {return {lesson:validateLesson(lesson),error:''};}
    catch(error) {return {lesson:null,error:errorText(error)};}
  },[lesson]);
  const missing = lesson.lines.flatMap(line=>line.characters)
    .filter(character=>isHanzi(character.text)&&!character.zhuyin).length;

  useEffect(()=>{
    if (!canSave) return;
    try {saveWorkspace(window.localStorage,workspace);setStorageError('');}
    catch(error) {setStorageError(`草稿未儲存；請先匯出備份。${String(error)}`);}
  },[workspace,canSave]);

  useEffect(()=>{
    if (search.has('lesson')) {
      const next = new URLSearchParams(search);next.delete('lesson');
      setSearch(next,{replace:true});
    }
  },[search,setSearch]);

  function changeLesson(change:(current:Lesson)=>Lesson) {
    setWorkspace(current=>({...current,drafts:current.drafts.map(draft=>
      draft.key===active.key?{...draft,lesson:change(draft.lesson),rawJson:null}:draft)}));
    setOperationError('');setMessage('');
  }

  function changeLine(index:number,change:(line:Lesson['lines'][number])=>Lesson['lines'][number]) {
    changeLesson(current=>({...current,lines:current.lines.map((line,i)=>i===index?change(line):line)}));
  }

  function addLesson(copy:boolean) {
    const number = nextLessonNumber([...lessons,...workspace.drafts.map(draft=>draft.lesson)]);
    setWorkspace(current=>addDraft(current,copy?duplicateLesson(lesson,number):newLesson(number),crypto.randomUUID()));
    setOperationError('');setMessage('已建立本機草稿。');setNewDeck('');
  }

  function retrySave() {
    try {
      saveWorkspace(window.localStorage,workspace);setCanSave(true);setStorageError('');
      setMessage('已儲存目前草稿。');
    } catch(error) {setStorageError(`仍無法儲存。${String(error)}`);}
  }

  async function importFile(file:File) {
    try {
      const imported = validateLesson(JSON.parse(await file.text()));
      setWorkspace(current=>addDraft(current,imported,crypto.randomUUID()));
      setOperationError('');setMessage('已匯入為新草稿；其他草稿未覆寫。');
    } catch(error) {setOperationError(errorText(error));setMessage('');}
  }

  function applyJson() {
    try {
      const parsed = validateLesson(JSON.parse(active.rawJson??JSON.stringify(lesson)));
      changeLesson(()=>parsed);setMessage('JSON 已驗證並套用。');
    } catch(error) {setOperationError(errorText(error));setMessage('');}
  }

  function check() {
    try {
      validateLesson(active.rawJson===null?lesson:JSON.parse(active.rawJson));
      setOperationError('');
      setMessage(active.rawJson===null?'驗證成功（僅檢查結構，不代表語言審校）。':'JSON 驗證成功；請套用以更新預覽（不代表語言審校）。');
    } catch(error) {setOperationError(errorText(error));setMessage('');}
  }

  function exportJson() {
    try {
      const parsed = validateLesson(active.rawJson===null?lesson:JSON.parse(active.rawJson));
      const url = URL.createObjectURL(new Blob([JSON.stringify(parsed,null,2)+'\n'],{type:'application/json'}));
      const link = document.createElement('a');
      link.href=url;link.download=`${parsed.id}.json`;document.body.append(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),0);
      changeLesson(()=>parsed);setMessage('已匯出驗證後的 JSON；尚未發布到 Classroom。');
    } catch(error) {setOperationError(errorText(error));setMessage('');}
  }

  function addDeck() {
    const name = newDeck.trim();
    if (!name || Object.hasOwn(lesson.activities,name)) {
      setOperationError('卡組名稱不可空白或重複。');setMessage('');return;
    }
    changeLesson(current=>({...current,activities:{...current.activities,[name]:['']}}));
    setNewDeck('');
  }

  return <>
    <Link to="/">← Classroom</Link>
    <h1>✏️ Teacher Studio</h1>
    <p className="lead">本機內容準備 · 表單編輯 → 即時預覽 → 驗證 JSON 匯出</p>
    <p>草稿只儲存在這個瀏覽器，不會更改 Classroom、登入帳號或遠端內容。請定期匯出備份。</p>
    <div className="studio-toolbar">
      <label>編輯課程
        <select value={workspace.selected} onChange={event=>{
          setWorkspace(current=>({...current,selected:event.target.value}));
          setOperationError('');setMessage('');setNewDeck('');
        }}>{workspace.drafts.map((draft,index)=><option value={draft.key} key={draft.key}>
          {index+1}. 第 {draft.lesson.lesson} 課 · {draft.lesson.title} · {draft.lesson.id}
        </option>)}</select>
      </label>
      <div className="actions">
        <button onClick={()=>addLesson(false)}>新增課程</button>
        <button disabled={active.rawJson!==null} onClick={()=>addLesson(true)}>複製課程</button>
        <button onClick={check}>驗證與預覽</button>
        <button onClick={exportJson}>下載 JSON</button>
        <button className="secondary" onClick={()=>{previewRef.current?.scrollIntoView();previewRef.current?.focus();}}>前往即時預覽</button>
      </div>
      <label htmlFor="lesson-import">匯入 JSON 為新草稿</label>
      <input id="lesson-import" type="file" accept=".json,application/json" onChange={event=>{
        const file=event.target.files?.[0];if(file) void importFile(file);event.target.value='';
      }}/>
    </div>
    {storageError?<div role="alert" className="error studio-notice">
      <p>{storageError}</p>
      <button onClick={retrySave}>{canSave?'重試儲存':'以目前草稿覆寫本機儲存'}</button>
    </div>:<p className="studio-notice">草稿自動儲存在這個瀏覽器；重新整理可繼續編輯。</p>}
    {message&&<p role="status">{message}</p>}
    {operationError&&<p role="alert" className="error studio-error">{operationError}</p>}
    <div className="studio-layout">
      <form className="studio-editor" aria-label="課程編輯表單" ref={editorRef} tabIndex={-1} onSubmit={event=>event.preventDefault()}>
        <fieldset disabled={active.rawJson!==null}>
          <legend>課程資訊</legend>
          <div className="studio-fields">
            <label>課程 ID<input value={lesson.id} onChange={event=>changeLesson(current=>({...current,id:event.target.value}))}/></label>
            <label>課次<input type="number" min="1" step="1" value={lesson.lesson}
              onChange={event=>changeLesson(current=>({...current,lesson:Number(event.target.value)}))}/></label>
            <label>課程標題<input value={lesson.title} onChange={event=>changeLesson(current=>({...current,title:event.target.value}))}/></label>
            <label>堂數<input type="number" min="1" step="1" value={lesson.sessions}
              onChange={event=>changeLesson(current=>({...current,sessions:Number(event.target.value)}))}/></label>
            <label>內容狀態<select value={lesson.status}
              onChange={event=>changeLesson(current=>({...current,status:event.target.value==='published'?'published':'draft'}))}>
              <option value="draft">草稿（可留空注音）</option>
              <option value="published">正式內容（需完整注音）</option>
            </select></label>
          </div>
        </fieldset>
        <fieldset disabled={active.rawJson!==null}>
          <legend>對話與逐字注音</legend>
          <p>編輯課文會保留未變動前後段的注音；新字與修改段請重新審校。輕聲可用前置 ˙，其他聲調置於末尾。</p>
          {lesson.lines.map((line,index)=><details className="studio-line" key={`${active.key}-${index}`} open={index===0?true:undefined}>
            <summary>第 {index+1} 句 · {line.speaker||'未填說話者'} · {line.text.slice(0,16)||'未填課文'}</summary>
            <ReorderControls label={`第 ${index+1} 句`} index={index} count={lesson.lines.length}
              move={to=>changeLesson(current=>({...current,lines:moveItem(current.lines,index,to)}))}
              remove={()=>changeLesson(current=>({...current,lines:current.lines.filter((_,i)=>i!==index)}))}/>
            <label>第 {index+1} 句說話者<input value={line.speaker}
              onChange={event=>changeLine(index,current=>({...current,speaker:event.target.value}))}/></label>
            <label>第 {index+1} 句課文<textarea value={line.text}
              onChange={event=>changeLine(index,current=>updateDialogueText(current,event.target.value))}/></label>
            <div className="studio-characters">{line.characters.map((character,i)=>isHanzi(character.text)?
              <label key={i}><span>{character.text}</span><input value={character.zhuyin}
                aria-label={`第 ${index+1} 句第 ${i+1} 字「${character.text}」注音`}
                onChange={event=>changeLine(index,current=>({...current,characters:current.characters.map((c,j)=>
                  j===i?{...c,zhuyin:event.target.value}:c)}))}/></label>:
              <span className="studio-punctuation" key={i}>{character.text}</span>)}</div>
          </details>)}
          <button type="button" onClick={()=>changeLesson(current=>({...current,lines:[...current.lines,{speaker:'老師',text:'',characters:[]}]}))}>新增對話</button>
        </fieldset>
        <fieldset disabled={active.rawJson!==null}>
          <legend>核心句型</legend>
          {lesson.patterns.map((pattern,index)=><div className="studio-list-row" key={index}>
            <label>句型 {index+1}<input value={pattern} onChange={event=>changeLesson(current=>({...current,
              patterns:current.patterns.map((value,i)=>i===index?event.target.value:value)}))}/></label>
            <ReorderControls label={`句型 ${index+1}`} index={index} count={lesson.patterns.length}
              move={to=>changeLesson(current=>({...current,patterns:moveItem(current.patterns,index,to)}))}
              remove={()=>changeLesson(current=>({...current,patterns:current.patterns.filter((_,i)=>i!==index)}))}/>
          </div>)}
          <button type="button" onClick={()=>changeLesson(current=>({...current,patterns:[...current.patterns,'']}))}>新增句型</button>
        </fieldset>
        <fieldset disabled={active.rawJson!==null}>
          <legend>遊戲卡組</legend>
          {Object.entries(lesson.activities).map(([key,cards])=><details className="studio-deck" key={`${active.key}-${key}`}>
            <summary>{key} · {cards.length} 張卡</summary>
            <button type="button" className="secondary" aria-label={`刪除卡組 ${key}`}
              onClick={()=>changeLesson(current=>({...current,activities:Object.fromEntries(Object.entries(current.activities).filter(([name])=>name!==key))}))}>刪除卡組</button>
            {cards.map((card,index)=><div className="studio-list-row" key={index}>
              <label>{key} 卡片 {index+1}<input value={card} onChange={event=>changeLesson(current=>({...current,
                activities:{...current.activities,[key]:cards.map((value,i)=>i===index?event.target.value:value)}}))}/></label>
              <ReorderControls label={`${key} 卡片 ${index+1}`} index={index} count={cards.length}
                move={to=>changeLesson(current=>({...current,activities:{...current.activities,[key]:moveItem(cards,index,to)}}))}
                remove={()=>changeLesson(current=>({...current,activities:{...current.activities,[key]:cards.filter((_,i)=>i!==index)}}))}/>
            </div>)}
            <button type="button" aria-label={`新增 ${key} 卡片`} onClick={()=>changeLesson(current=>({...current,
              activities:{...current.activities,[key]:[...cards,'']}}))}>新增卡片</button>
          </details>)}
          <label>新卡組名稱<input value={newDeck} onChange={event=>setNewDeck(event.target.value)}/></label>
          <button type="button" onClick={addDeck}>新增卡組</button>
        </fieldset>
        <details className="studio-json">
          <summary>進階 JSON 編輯（含既有小測驗）</summary>
          <p>JSON 必須套用才能更新表單與即時預覽；下載會先驗證未套用的 JSON，不會忽略修改。</p>
          <textarea aria-label="Lesson JSON editor" spellCheck={false} value={active.rawJson??JSON.stringify(lesson,null,2)}
            onChange={event=>{setWorkspace(current=>({...current,drafts:current.drafts.map(draft=>
              draft.key===active.key?{...draft,rawJson:event.target.value}:draft)}));setOperationError('');setMessage('');}}/>
          <button type="button" onClick={applyJson}>套用 JSON</button>
          {active.rawJson!==null&&<button type="button" className="secondary" onClick={()=>{
            setWorkspace(current=>({...current,drafts:current.drafts.map(draft=>
              draft.key===active.key?{...draft,rawJson:null}:draft)}));setOperationError('');setMessage('');
          }}>放棄 JSON 修改</button>}
        </details>
      </form>
      <section className="studio-preview" aria-label="Classroom 即時預覽" ref={previewRef} tabIndex={-1}>
        <h2>Classroom 即時預覽</h2>
        <button className="secondary" onClick={()=>{editorRef.current?.scrollIntoView();editorRef.current?.focus();}}>返回編輯</button>
        <p>與學生頁面使用相同閱讀與遊戲元件。結構驗證不代表完整課文或注音的語言審校。</p>
        {active.rawJson!==null&&<p className="studio-notice">JSON 尚未套用；此處預覽目前表單。</p>}
        {missing>0&&<p className="studio-notice">尚有 {missing} 字未填注音；草稿可留空，正式內容不可。</p>}
        {validation.error?<p role="alert" className="error studio-error">{validation.error}</p>:<>
          <label>預覽模式<select value={activePreviewMode} onChange={event=>setPreviewMode(event.target.value)}>
            <option value="reading">課文閱讀</option><option value="lesson">句型與遊戲</option>
            {hasScenarioGame(lesson,'mystery')&&<option value="mystery">{lesson.playGames?.presentation?scenarioGameTitle(lesson,'mystery'):'神秘病人'}</option>}
            {hasScenarioGame(lesson,'physical')&&<option value="physical">{lesson.playGames?.presentation?scenarioGameTitle(lesson,'physical'):'醫院緊急任務'}</option>}
            {lesson.boardGame&&<option value="board">{lesson.boardGame.title?.text??'遊戲大富翁'}</option>}
          </select></label>
          <h3>{validation.lesson!.title}</h3>
          {activePreviewMode==='reading'?<ReadingContent key={active.key} lesson={validation.lesson!} preview/>:
            <LessonContent key={active.key+activePreviewMode} lesson={validation.lesson!}
              section={activePreviewMode==='mystery'?'mystery':activePreviewMode==='physical'?'physical':activePreviewMode==='board'?'board':'overview'}/>}
        </>}
      </section>
    </div>
  </>;
}
