import lesson7 from '../content/lesson-07.json';
import lesson8 from '../content/lesson-08.json';
import {validateLesson} from './schema';
export const lessons=[validateLesson(lesson7),validateLesson(lesson8)];
