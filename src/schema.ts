import {z} from 'zod';
export const Token=z.object({text:z.string().min(1),zhuyin:z.string()});
export const Dialogue=z.object({speaker:z.string().min(1),tokens:z.array(Token)});
export const Activity=z.object({id:z.string(),title:z.string(),type:z.enum(['random-card','role-play','quiz']),cards:z.array(z.string()).default([]),instruction:z.string().default('')});
export const Section=z.object({id:z.string(),title:z.string(),kind:z.enum(['overview','reading','patterns','games','mission','assessment']),activityIds:z.array(z.string()).default([])});
export const LessonSchema=z.object({id:z.string(),number:z.number().int(),title:z.string(),sessions:z.number().int().positive(),patterns:z.array(z.string()),dialogue:z.array(Dialogue),activities:z.array(Activity),sections:z.array(Section),assessment:z.array(z.object({question:z.string(),answer:z.string()}))});
export type Lesson=z.infer<typeof LessonSchema>;
export function validateLesson(value:unknown){return LessonSchema.parse(value)}
