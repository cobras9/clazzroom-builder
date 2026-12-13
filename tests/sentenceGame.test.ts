import {expect,it} from 'vitest';
import {lessons} from '../src/data';
import {clauses,sentencePuzzles,shuffledOrder} from '../src/sentenceGame';

it('splits dialogue into clauses that keep their punctuation',()=>{
  expect(clauses('東明，你怎麼了？為什麼趴在桌子上？')).toEqual(['東明，','你怎麼了？','為什麼趴在桌子上？']);
  expect(clauses('哈哈！我贏了，今天玩捉迷藏吧！')).toEqual(['哈哈！','我贏了，','今天玩捉迷藏吧！']);
  expect(clauses('')).toEqual([]);
});

it('builds puzzles only from multi-clause lines whose pieces rejoin to the original text',()=>{
  for (const lesson of lessons) {
    const puzzles = sentencePuzzles(lesson);
    expect(puzzles.length).toBeGreaterThan(0);
    for (const puzzle of puzzles) {
      expect(puzzle.pieces.length).toBeGreaterThan(1);
      expect(puzzle.pieces.join('')).toBe(puzzle.text);
    }
  }
  expect(sentencePuzzles({lines:[{speaker:'甲',text:'你好。',characters:[]}]})).toEqual([]);
});

it('shuffles into a permutation that differs from the answer even when the random source keeps the order',()=>{
  const pieces = ['東明，','你怎麼了？','為什麼趴在桌子上？'];
  const identity = shuffledOrder(pieces,()=>0.999999);
  expect([...identity].sort()).toEqual([0,1,2]);
  expect(identity.map(i=>pieces[i]).join('')).not.toBe(pieces.join(''));
  expect(shuffledOrder(['好，','好，'],()=>0)).toHaveLength(2);
});
