import {expect,it,vi} from 'vitest';
import {lessons} from '../src/data';
import {validateLesson} from '../src/schema';
import {
  STUDIO_STORAGE_KEY,addDraft,createWorkspace,duplicateLesson,moveItem,newLesson,
  nextLessonNumber,readWorkspace,saveWorkspace,updateDialogueText
} from '../src/studioState';

it('creates independent local drafts without mutating classroom lessons',()=>{
  const workspace=createWorkspace(lessons);
  workspace.drafts[0].lesson.lines[0].characters[0].zhuyin='';
  expect(lessons[0].lines[0].characters[0].zhuyin).toBe('ㄉㄨㄥ');
  expect(workspace.drafts[0].lesson.status).toBe('draft');
  expect(lessons[0].status).toBe('published');
});

it('creates and duplicates lessons with a fresh identity and independent nested content',()=>{
  const number=nextLessonNumber(lessons);
  const copy=duplicateLesson(lessons[0],number);
  expect(lessons.map(lesson=>lesson.id)).not.toContain(copy.id);
  expect(copy.id).toBe(`lesson-${String(number).padStart(2,'0')}`);
  expect(copy.status).toBe('draft');
  copy.activities.symptoms[0]='新卡片';
  expect(lessons[0].activities.symptoms[0]).toBe('頭痛');
  const fresh=newLesson(number+1);
  expect(fresh.lines[0].characters).toEqual([]);
  expect(fresh.activities).toEqual({});
  expect(()=>validateLesson(fresh)).toThrow();
});

it('avoids IDs already used even when an author edits lesson numbers independently',()=>{
  const occupied=Math.max(...lessons.map(lesson=>lesson.lesson))+1;
  const id=`lesson-${String(occupied).padStart(2,'0')}`;
  expect(nextLessonNumber([...lessons,{...lessons[0],id}])).toBe(occupied+1);
});

it('adds independent draft versions and rejects duplicate internal keys',()=>{
  const original=createWorkspace(lessons);
  const added=addDraft(original,duplicateLesson(lessons[0],nextLessonNumber(lessons)),'copy');
  expect(added.selected).toBe('copy');
  expect(original.drafts).toHaveLength(lessons.length);
  expect(()=>addDraft(added,lessons[0],'copy')).toThrow(/Duplicate/);
});

it('keeps unchanged prefix and suffix readings while clearing the edited middle',()=>{
  const line={speaker:'老師',text:'你好。',characters:[
    {text:'你',zhuyin:'ㄋㄧˇ'},{text:'好',zhuyin:'ㄏㄠˇ'},{text:'。',zhuyin:''}
  ]};
  expect(updateDialogueText(line,'你們好。').characters).toEqual([
    {text:'你',zhuyin:'ㄋㄧˇ'},{text:'們',zhuyin:''},{text:'好',zhuyin:'ㄏㄠˇ'},{text:'。',zhuyin:''}
  ]);
  expect(updateDialogueText(line,'你嗎。').characters[1]).toEqual({text:'嗎',zhuyin:''});
  expect(updateDialogueText(line,'你。').characters.map(character=>character.text).join('')).toBe('你。');
  expect(line.characters[1].zhuyin).toBe('ㄏㄠˇ');
});

it('aligns Unicode code points rather than UTF-16 halves when editing text',()=>{
  const updated=updateDialogueText({speaker:'甲',text:'',characters:[]},'𠮷，你。');
  expect(updated.characters.map(character=>character.text)).toEqual(['𠮷','，','你','。']);
});

it('reorders patterns, dialogues or cards without mutating their source list',()=>{
  const items=['甲','乙','丙'];
  expect(moveItem(items,2,0)).toEqual(['丙','甲','乙']);
  expect(items).toEqual(['甲','乙','丙']);
  expect(()=>moveItem(items,0,-1)).toThrow(/Invalid/);
});

it('restores incomplete forms and unapplied JSON without pretending they are exportable',()=>{
  const workspace=addDraft(createWorkspace(lessons),newLesson(nextLessonNumber(lessons)),'new');
  workspace.drafts.find(draft=>draft.key==='new')!.rawJson='{unfinished';
  let saved='';
  saveWorkspace({setItem:(key,value)=>{expect(key).toBe(STUDIO_STORAGE_KEY);saved=value;}},workspace);
  const loaded=readWorkspace({getItem:()=>saved},lessons);
  expect(loaded.workspace).toEqual(workspace);
  expect(loaded.canSave).toBe(true);
  expect(()=>validateLesson(loaded.workspace.drafts.find(draft=>draft.key==='new')!.lesson)).toThrow();
});

it.each(['{broken',JSON.stringify({version:2}),JSON.stringify({
  ...createWorkspace(lessons),selected:'missing'
})])('reports corrupt saved data and disallows automatic overwrite',saved=>{
  const loaded=readWorkspace({getItem:()=>saved},lessons);
  expect(loaded.canSave).toBe(false);
  expect(loaded.error).toContain('原有儲存資料未覆寫');
});

it('surfaces storage read and write failures',()=>{
  expect(readWorkspace({getItem:()=>{throw new Error('blocked');}},lessons).error).toContain('blocked');
  const setItem=vi.fn(()=>{throw new Error('quota');});
  expect(()=>saveWorkspace({setItem},createWorkspace(lessons))).toThrow('quota');
});
