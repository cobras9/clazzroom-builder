import {createTeamTurns,finishTeamTurn,type TeamTurns} from './teamTurns';

export type BoardOutcome = {kind:'waiting'|'pending'}|{kind:'success'|'retry';team:string;stars:number};
export type BoardState = {
  turns:TeamTurns;
  positions:number[];
  pending:{from:number;to:number;die:number}|null;
  outcome:BoardOutcome;
};
export type BoardAction = {type:'roll';die:number}|{type:'resolve';success:boolean;stars:number};

export function createBoardState(names:string[]):BoardState {
  return {turns:createTeamTurns(names),positions:names.map(()=>0),pending:null,outcome:{kind:'waiting'}};
}

export function advanceBoard(state:BoardState,action:BoardAction,spaces:number,rounds:number):BoardState {
  if(state.turns.round>rounds)return state;
  if(action.type==='roll') {
    if(state.pending)return state;
    if(!Number.isInteger(action.die)||action.die<1||action.die>6)throw new Error('骰子必須是 1–6。');
    const from=state.positions[state.turns.active];
    return {...state,pending:{from,to:(from+action.die)%spaces,die:action.die},outcome:{kind:'pending'}};
  }
  if(!state.pending)return state;
  const team=state.turns.teams[state.turns.active];
  return {
    turns:finishTeamTurn(state.turns,action.success?action.stars:0),
    positions:state.positions.map((position,index)=>index===state.turns.active&&action.success?state.pending!.to:position),
    pending:null,
    outcome:{kind:action.success?'success':'retry',team:team.name,stars:action.success?action.stars:0}
  };
}
