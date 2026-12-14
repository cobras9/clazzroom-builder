import lesson7 from '../content/lessons/lesson-07.json';
import lesson8 from '../content/lessons/lesson-08.json';
import lesson9 from '../content/lessons/lesson-09.json';
import lesson10 from '../content/lessons/lesson-10.json';
import lesson11 from '../content/lessons/lesson-11.json';
import lesson12 from '../content/lessons/lesson-12.json';
import {validateLesson} from './schema';
export const lessons=[lesson7,lesson8,lesson9,lesson10,lesson11,lesson12].map(lesson=>validateLesson(lesson));
