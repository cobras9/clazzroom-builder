import { z } from 'zod';
import {isHanzi, parseZhuyin} from './zhuyin';
export const CharacterSchema = z.object({text:z.string().refine(text=>Array.from(text).length===1,'Each annotation must contain exactly one character'),zhuyin:z.string()});
export const LineSchema = z.object({speaker:z.string().min(1),text:z.string().min(1),characters:z.array(CharacterSchema).min(1)});
const GameTextSchema = LineSchema.omit({speaker:true});
const GameStepSchema = z.object({
  title:z.string().trim().min(1),prompt:GameTextSchema,titleText:GameTextSchema.optional()
});
const ScenarioPresentationSchema=z.object({
  titles:z.object({mystery:GameTextSchema,physical:GameTextSchema}),
  fields:z.array(GameTextSchema).length(4),
  intro:GameTextSchema,safety:GameTextSchema,ready:GameTextSchema,
  complete:GameTextSchema,expiry:GameTextSchema,
  levels:z.array(GameTextSchema).length(3)
});
export const BoardGameSchema = z.object({
  title:GameTextSchema.optional(),
  rounds:z.number().int().min(1).max(10),
  spaces:z.array(z.string()).min(6).max(24),
  tasks:z.array(z.object({
    id:z.string().regex(/^[a-z0-9-]+$/),
    icon:z.string().min(1),
    title:GameTextSchema,
    prompts:z.array(GameTextSchema).length(3),
    examples:z.array(GameTextSchema).length(3),
    stars:z.number().int().min(1).max(3)
  })).min(1).max(24),
  guide:z.object({
    intro:GameTextSchema,safety:GameTextSchema,taskNote:GameTextSchema,waiting:GameTextSchema,
    pending:GameTextSchema,success:GameTextSchema,retry:GameTextSchema,finished:GameTextSchema
  })
}).superRefine((game,context)=>{
  const ids=new Set(game.tasks.map(task=>task.id));
  if(ids.size!==game.tasks.length)context.addIssue({code:'custom',path:['tasks'],message:'Board task IDs must be unique'});
  game.spaces.forEach((id,index)=>{
    if(!ids.has(id))context.addIssue({code:'custom',path:['spaces',index],message:'Board space must reference an existing task'});
  });
});
export const PlayGamesSchema = z.object({
  modes:z.array(z.enum(['mystery','physical'])).min(1).optional(),
  presentation:ScenarioPresentationSchema.optional(),
  patients:z.array(z.object({
    id:z.string().regex(/^[a-z0-9-]+$/),
    name:GameTextSchema,symptoms:GameTextSchema,started:GameTextSchema,clue:GameTextSchema
  })).min(3),
  helpers:z.array(GameTextSchema).min(1),
  mystery:z.object({seconds:z.number().int().min(10).max(1200),stages:z.array(GameStepSchema).length(3)}),
  physical:z.object({seconds:z.number().int().min(10).max(1200),stations:z.array(GameStepSchema).length(3)})
}).superRefine((games,context)=>{
  if(new Set(games.patients.map(patient=>patient.id)).size!==games.patients.length) {
    context.addIssue({code:'custom',path:['patients'],message:'Patient IDs must be unique'});
  }
});
export const LessonDraftSchema = z.object({
  id:z.string(),lesson:z.number(),title:z.string(),status:z.enum(['draft','published']),
  sessions:z.number(),patterns:z.array(z.string()),
  lines:z.array(z.object({speaker:z.string(),text:z.string(),characters:z.array(CharacterSchema)})),
  activities:z.record(z.string(),z.array(z.string())),
  quiz:z.array(z.object({question:z.string(),answer:z.string()})),
  playGames:PlayGamesSchema.optional(),
  boardGame:BoardGameSchema.optional()
});
const nonempty = z.string().trim().min(1);
export const LessonSchema = LessonDraftSchema.extend({
  id:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,'Use a lowercase hyphenated lesson ID'),
  lesson:z.number().int().positive(),title:nonempty,sessions:z.number().int().positive(),
  patterns:z.array(nonempty),lines:z.array(LineSchema.extend({speaker:nonempty})).min(1),
  activities:z.record(nonempty,z.array(nonempty).min(1)),
  quiz:z.array(z.object({question:nonempty,answer:nonempty}))
});
export type Lesson=z.infer<typeof LessonSchema>;
export type GameText=z.infer<typeof GameTextSchema>;
export type PlayGames=z.infer<typeof PlayGamesSchema>;
export type BoardGame=z.infer<typeof BoardGameSchema>;
export function hasScenarioGame(lesson:Lesson,mode:'mystery'|'physical') {
  return !!lesson.playGames&&(!lesson.playGames.modes||lesson.playGames.modes.includes(mode));
}
export function scenarioGameTitle(lesson:Lesson,mode:'mystery'|'physical') {
  return lesson.playGames?.presentation?.titles[mode].text??
    (mode==='mystery'?'🕵️ 誰是神秘病人？':'🚑 醫院緊急任務');
}
export function validateAnnotatedText(line:GameText,context:string,published:boolean) {
  if(line.characters.map(c=>c.text).join('')!==line.text)throw new Error(`${context}: 注音字元與課文不一致`);
  for (const character of line.characters) {
    if (isHanzi(character.text)) {
      if (!character.zhuyin) {
        if (published) throw new Error(`${context}: Missing Zhuyin for ${character.text}`);
      } else {
        try {parseZhuyin(character.zhuyin);}
        catch (error) {throw new Error(`${context}, ${character.text}: ${String(error)}`);}
      }
    } else if (character.zhuyin) {
      throw new Error(`${context}: Punctuation must not have Zhuyin (${character.text})`);
    }
  }
}
export function validateLesson(value:unknown):Lesson {
  const lesson=LessonSchema.parse(value);
  lesson.lines.forEach((line, index)=>{
    const context = `${lesson.id}, line ${index+1}`;
    validateAnnotatedText(line,context,lesson.status==='published');
  });
  if(lesson.playGames) {
    const games=lesson.playGames;
    if(games.presentation) {
      const p=games.presentation;
      for(const text of [...Object.values(p.titles),...p.fields,p.intro,p.safety,p.ready,p.complete,p.expiry,...p.levels]) {
        validateAnnotatedText(text,`${lesson.id}, game presentation`,lesson.status==='published');
      }
    }
    games.patients.forEach(patient=>{
      for(const field of ['name','symptoms','started','clue'] as const) {
        validateAnnotatedText(patient[field],`${lesson.id}, patient ${patient.id}, ${field}`,lesson.status==='published');
      }
    });
    games.helpers.forEach((text,index)=>validateAnnotatedText(text,`${lesson.id}, helper ${index+1}`,lesson.status==='published'));
    for(const [mode,steps] of [['mystery',games.mystery.stages],['physical',games.physical.stations]] as const) {
      steps.forEach((step,index)=>{
        validateAnnotatedText(step.prompt,`${lesson.id}, ${mode} ${index+1}`,lesson.status==='published');
        if(step.titleText)validateAnnotatedText(step.titleText,`${lesson.id}, ${mode} title ${index+1}`,lesson.status==='published');
      });
    }
  }
  if(lesson.boardGame)for(const [field,text] of Object.entries(lesson.boardGame.guide)) {
    validateAnnotatedText(text,`${lesson.id}, board guide ${field}`,lesson.status==='published');
  }
  if(lesson.boardGame?.title)validateAnnotatedText(lesson.boardGame.title,`${lesson.id}, board title`,lesson.status==='published');
  lesson.boardGame?.tasks.forEach(task=>{
    validateAnnotatedText(task.title,`${lesson.id}, board ${task.id}, title`,lesson.status==='published');
    for(const field of ['prompts','examples'] as const) {
      task[field].forEach((text,index)=>validateAnnotatedText(text,`${lesson.id}, board ${task.id}, ${field} ${index+1}`,lesson.status==='published'));
    }
  });
  return lesson;
}
