import { z } from 'zod';
export const CharacterSchema = z.object({text:z.string().min(1),zhuyin:z.string()});
export const LineSchema = z.object({speaker:z.string().min(1),text:z.string().min(1),characters:z.array(CharacterSchema)});
export const LessonSchema = z.object({id:z.string(),lesson:z.number(),title:z.string(),status:z.enum(['draft','published']),sessions:z.number().int().positive(),patterns:z.array(z.string()),lines:z.array(LineSchema),activities:z.record(z.string(),z.array(z.string())),quiz:z.array(z.object({question:z.string(),answer:z.string()}))});
export type Lesson=z.infer<typeof LessonSchema>;
export function validateLesson(value:unknown):Lesson { const lesson=LessonSchema.parse(value);for(const line of lesson.lines){if(line.characters.map(c=>c.text).join('')!==line.text)throw new Error('注音字元與課文不一致');}return lesson; }
