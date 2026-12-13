import {describe, expect, it} from 'vitest';
import lesson7 from '../content/lessons/lesson-07.json';
import lesson8 from '../content/lessons/lesson-08.json';
import {validateLesson} from '../src/schema';

describe('lesson content structure (not linguistic review)', () => {
  it.each([lesson7, lesson8])('validates $id annotation coverage', lesson => {
    expect(validateLesson(lesson)).toEqual(lesson);
  });
  it('rejects missing published readings, but allows unfinished drafts', () => {
    const lesson = structuredClone(lesson7);
    lesson.lines[0].characters[0].zhuyin = '';
    expect(() => validateLesson(lesson)).toThrow(/line 1: Missing Zhuyin for 東/);
    expect(() => validateLesson({...lesson, status: 'draft'})).not.toThrow();
  });
  it('rejects pronunciation on punctuation', () => {
    const lesson = structuredClone(lesson7);
    lesson.lines[0].characters[2].zhuyin = 'ㄉㄨㄥ';
    expect(() => validateLesson(lesson)).toThrow(/Punctuation/);
  });
  it('rejects misaligned and multi-character annotations', () => {
    const lesson = structuredClone(lesson7);
    lesson.lines[0].characters[0].text = '明';
    expect(() => validateLesson(lesson)).toThrow(/不一致/);
    lesson.lines[0].characters[0].text = '東明';
    expect(() => validateLesson(lesson)).toThrow(/exactly one character/);
  });
  it('rejects malformed readings with lesson/line/character context', () => {
    const lesson = structuredClone(lesson7);
    lesson.lines[0].characters[0].zhuyin = 'dong1';
    expect(() => validateLesson(lesson)).toThrow(/lesson-07, line 1, 東/);
  });
  it('rejects empty dialogues and decks before they can produce undefined cards', () => {
    expect(() => validateLesson({...lesson7, lines: []})).toThrow();
    expect(() => validateLesson({...lesson7, activities: {symptoms: []}})).toThrow();
  });
});
