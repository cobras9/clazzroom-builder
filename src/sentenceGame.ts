import type {Lesson} from './schema';

const CLAUSE = /[^，。？！、；：,.?!;:]+[，。？！、；：,.?!;:]*/gu;

export function clauses(text:string) {
  return (text.match(CLAUSE)??[]).map(part=>part.trim()).filter(Boolean);
}

export type SentencePuzzle = {speaker:string,text:string,pieces:string[]};

export function sentencePuzzles(lesson:Pick<Lesson,'lines'>):SentencePuzzle[] {
  return lesson.lines.flatMap(line=>{
    const pieces = clauses(line.text);
    return pieces.length>=2 && new Set(pieces).size>1 ? [{speaker:line.speaker,text:line.text,pieces}] : [];
  });
}

// Returns piece indexes in a shuffled order that differs from the answer whenever possible.
export function shuffledOrder(pieces:string[],random:()=>number=Math.random) {
  const order = pieces.map((_,index)=>index);
  for (let i=order.length-1;i>0;i--) {
    const j = Math.floor(random()*(i+1));
    [order[i],order[j]] = [order[j],order[i]];
  }
  if (order.map(index=>pieces[index]).join('')===pieces.join('')) {
    const first = order.findIndex((index,position)=>pieces[index]!==pieces[order[(position+1)%order.length]]);
    if (first>=0) {
      const next = (first+1)%order.length;
      [order[first],order[next]] = [order[next],order[first]];
    }
  }
  return order;
}
