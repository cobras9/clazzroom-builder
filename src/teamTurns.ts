export type Team = {id:string;name:string;score:number};
export type TeamTurns = {teams:Team[];active:number;round:number};

export function createTeamTurns(names:string[]):TeamTurns {
  const trimmed=names.map(name=>name.trim());
  if(trimmed.length<2||trimmed.length>4)throw new Error('請設定 2–4 隊。');
  if(trimmed.some(name=>!name||name.length>24))throw new Error('隊名需為 1–24 個字元。');
  if(new Set(trimmed).size!==trimmed.length)throw new Error('隊名不可重複。');
  return {teams:trimmed.map((name,index)=>({id:`team-${index+1}`,name,score:0})),active:0,round:1};
}

export function finishTeamTurn(state:TeamTurns,points:number):TeamTurns {
  if(!Number.isInteger(points)||points<0)throw new Error('得分必須是非負整數。');
  return {
    teams:state.teams.map((team,index)=>index===state.active?{...team,score:team.score+points}:team),
    active:(state.active+1)%state.teams.length,
    round:state.round+(state.active===state.teams.length-1?1:0)
  };
}
