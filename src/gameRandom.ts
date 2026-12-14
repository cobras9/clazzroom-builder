export function nextRandomIndex(length:number,previous:number,random:()=>number=Math.random) {
  if (!Number.isInteger(length)||length<1) throw new Error('Cannot draw from an empty deck');
  const value=random();
  if (!Number.isFinite(value)||value<0||value>=1) throw new Error('Random source must return a number in [0, 1)');
  if(length===1)return 0;
  const excludesPrevious=previous>=0&&previous<length;
  const index=Math.floor(value*(excludesPrevious?length-1:length));
  return excludesPrevious&&index>=previous?index+1:index;
}

export function missionPatients(length:number,random:()=>number=Math.random) {
  if(length<3)throw new Error('A mission needs at least three patients');
  const available=Array.from({length},(_,index)=>index);
  return Array.from({length:3},()=>{
    const index=nextRandomIndex(available.length,-1,random);
    return available.splice(index,1)[0];
  });
}
