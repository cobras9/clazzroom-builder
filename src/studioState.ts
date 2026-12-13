import {z} from 'zod';
import {LessonDraftSchema, type Lesson} from './schema';

export const STUDIO_STORAGE_KEY = 'clazzroom.studio.v1';
const DraftSchema = z.object({key:z.string().min(1),lesson:LessonDraftSchema,rawJson:z.string().nullable()});
export const StudioWorkspaceSchema = z.object({
  version:z.literal(1),selected:z.string(),drafts:z.array(DraftSchema).min(1)
}).superRefine((workspace, context)=>{
  const keys = workspace.drafts.map(draft=>draft.key);
  if (new Set(keys).size!==keys.length || !keys.includes(workspace.selected)) {
    context.addIssue({code:'custom',message:'Invalid draft selection or duplicate draft keys'});
  }
});
export type StudioWorkspace = z.infer<typeof StudioWorkspaceSchema>;

export function createWorkspace(lessons:Lesson[]):StudioWorkspace {
  if (!lessons.length) throw new Error('At least one starting lesson is required');
  return {
    version:1,selected:'source-0',
    drafts:lessons.map((lesson,index)=>({
      key:`source-${index}`,lesson:{...structuredClone(lesson),status:'draft'},rawJson:null
    }))
  };
}

export function readWorkspace(storage:Pick<Storage,'getItem'>,lessons:Lesson[]) {
  try {
    const saved = storage.getItem(STUDIO_STORAGE_KEY);
    return {
      workspace:saved===null?createWorkspace(lessons):StudioWorkspaceSchema.parse(JSON.parse(saved)),
      error:'',canSave:true
    };
  } catch (error) {
    return {
      workspace:createWorkspace(lessons),
      error:`無法讀取本機草稿；原有儲存資料未覆寫。${String(error)}`,
      canSave:false
    };
  }
}

export function saveWorkspace(storage:Pick<Storage,'setItem'>,workspace:StudioWorkspace) {
  storage.setItem(STUDIO_STORAGE_KEY,JSON.stringify(StudioWorkspaceSchema.parse(workspace)));
}

export function nextLessonNumber(lessons:Lesson[]) {
  let number = Math.max(0,...lessons.map(lesson=>lesson.lesson))+1;
  const ids = new Set(lessons.map(lesson=>lesson.id));
  while (ids.has(`lesson-${String(number).padStart(2,'0')}`)) number++;
  return number;
}

export function newLesson(number:number):Lesson {
  return {
    id:`lesson-${String(number).padStart(2,'0')}`,lesson:number,title:'新課程',
    status:'draft',sessions:1,patterns:[],
    lines:[{speaker:'老師',text:'',characters:[]}],activities:{},quiz:[]
  };
}

export function duplicateLesson(lesson:Lesson,number:number):Lesson {
  return {
    ...structuredClone(lesson),id:`lesson-${String(number).padStart(2,'0')}`,
    lesson:number,title:`${lesson.title}（副本）`,status:'draft'
  };
}

export function addDraft(workspace:StudioWorkspace,lesson:Lesson,key:string):StudioWorkspace {
  if (workspace.drafts.some(draft=>draft.key===key)) throw new Error('Duplicate draft key');
  return {...workspace,selected:key,drafts:[...workspace.drafts,{key,lesson,rawJson:null}]};
}

export function moveItem<T>(items:T[],from:number,to:number):T[] {
  if (!Number.isInteger(from) || !Number.isInteger(to) ||
      from<0 || to<0 || from>=items.length || to>=items.length) {
    throw new Error('Invalid reorder position');
  }
  const result = [...items];
  const [item] = result.splice(from,1);
  result.splice(to,0,item);
  return result;
}

export function updateDialogueText(line:Lesson['lines'][number],text:string):Lesson['lines'][number] {
  const before = Array.from(line.text);
  const after = Array.from(text);
  let prefix = 0;
  while (prefix<before.length && prefix<after.length && before[prefix]===after[prefix]) prefix++;
  let suffix = 0;
  while (suffix<before.length-prefix && suffix<after.length-prefix &&
      before[before.length-1-suffix]===after[after.length-1-suffix]) suffix++;
  return {...line,text,characters:after.map((character,index)=>{
    const oldIndex = index<prefix?index:index>=after.length-suffix?before.length-after.length+index:-1;
    const old = oldIndex>=0?line.characters[oldIndex]:undefined;
    return {text:character,zhuyin:old?.text===character?old.zhuyin:''};
  })};
}
