import { z } from 'zod';
import {isHanzi, parseZhuyin} from './zhuyin';
export const CharacterSchema = z.object({text:z.string().refine(text=>Array.from(text).length===1,'Each annotation must contain exactly one character'),zhuyin:z.string()});
export const LineSchema = z.object({speaker:z.string().min(1),text:z.string().min(1),characters:z.array(CharacterSchema).min(1)});
export const LessonDraftSchema = z.object({
  id:z.string(),lesson:z.number(),title:z.string(),status:z.enum(['draft','published']),
  sessions:z.number(),patterns:z.array(z.string()),
  lines:z.array(z.object({speaker:z.string(),text:z.string(),characters:z.array(CharacterSchema)})),
  activities:z.record(z.string(),z.array(z.string())),
  quiz:z.array(z.object({question:z.string(),answer:z.string()}))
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
export function validateLesson(value:unknown):Lesson {
  const lesson=LessonSchema.parse(value);
  lesson.lines.forEach((line, index)=>{
    const context = `${lesson.id}, line ${index+1}`;
    if(line.characters.map(c=>c.text).join('')!==line.text)throw new Error(`${context}: 注音字元與課文不一致`);
    for (const character of line.characters) {
      if (isHanzi(character.text)) {
        if (!character.zhuyin) {
          if (lesson.status==='published') throw new Error(`${context}: Missing Zhuyin for ${character.text}`);
        } else {
          try {parseZhuyin(character.zhuyin);}
          catch (error) {throw new Error(`${context}, ${character.text}: ${String(error)}`);}
        }
      } else if (character.zhuyin) {
        throw new Error(`${context}: Punctuation must not have Zhuyin (${character.text})`);
      }
    }
  });
  return lesson;
}
