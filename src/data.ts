import lesson7 from '../content/lessons/lesson-07.json';
import lesson8 from '../content/lessons/lesson-08.json';
import lesson9 from '../content/lessons/lesson-09.json';
import {validateLesson} from './schema';
export const lessons=[validateLesson(lesson7),validateLesson(lesson8),validateLesson(lesson9)];
