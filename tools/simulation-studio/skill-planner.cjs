function planWheel(wheel, actions, level, horizon, opening, value) {
  if (!wheel.points || !actions.length) return null;
  const {nodes,ranks}=wheel;
  const byId=new Map(nodes.map(node=>[node.id,node]));
  const owned=id=>Object.hasOwn(ranks,id)?ranks[id]:0;
  const cost=steps=>[...steps.values()].reduce((sum,step)=>sum+step.cost,0);
  const scores=new Map();
  const scoreFor=action=>{
    const key=action.id+":"+action.rank;
    if(!scores.has(key))scores.set(key,value(action));
    return scores.get(key);
  };

  // A route is an ordered union of missing ranks. Shared prerequisites appear once.
  function route(node,rank,steps,visiting) {
    if (owned(node.id)>=rank || steps.has(node.id+":"+rank)) return steps;
    if (visiting.has(node.id) || node.level>horizon || !node.ranks[rank-1]) return null;
    const seen=new Set([...visiting,node.id]);
    let result=new Map(steps);
    if (!owned(node.id)) {
      const via=(link,current)=>link.from==="center"?current:
        byId.has(link.from)?route(byId.get(link.from),link.rank,current,seen):null;
      if (!node.links.length) return null;
      if (node.requireMode==="any") {
        result=node.links.map(link=>via(link,steps)).filter(Boolean)
          .sort((a,b)=>cost(a)-cost(b))[0];
      } else {
        for (const link of node.links) {
          result=via(link,result);
          if (!result) break;
        }
      }
      if (!result) return null;
    }
    for(let next=owned(node.id)+1;next<=rank;next++) {
      const key=node.id+":"+next;
      result.set(key,{...node.ranks[next-1],id:node.id,rank:next,level:node.level});
    }
    return result;
  }

  // While opening, prefer sequences that can spend the entire starting budget.
  const canFinish=(selected,left)=>{
    if (!left) return true;
    const projected=id=>selected.get(id)??owned(id);
    for (const node of nodes) {
      const rank=projected(node.id), next=node.ranks[rank];
      if (!next || next.cost>left || node.level>level) continue;
      if (!rank && !wheel.canOpen(node.id,projected)) continue;
      if (canFinish(new Map([...selected,[node.id,rank+1]]),left-next.cost)) return true;
    }
    return false;
  };
  const immediate=actions.map(action=>({action,score:scoreFor(action)/Math.sqrt(action.cost),
    fills:opening&&canFinish(new Map([[action.id,action.rank]]),wheel.points-action.cost)}))
    .sort((a,b)=>Number(b.fills)-Number(a.fills)||b.score-a.score);
  let best=immediate[0];
  if (opening || horizon<=level) return best;
  for (const node of nodes) {
    if (node.level>horizon) continue;
    for (let rank=owned(node.id)+1;rank<=node.ranks.length;rank++) {
      const steps=route(node,rank,new Map(),new Set());
      if (!steps || !steps.size) continue;
      const first=steps.values().next().value;
      if(first.level>level || (steps.size===1&&first.cost<=wheel.points)) continue;
      const goal={...node.ranks[rank-1],id:node.id,rank};
      const prerequisites=[...steps.values()].slice(0,-1);
      const score=(value(goal,prerequisites)+.25*prerequisites.reduce((sum,step)=>sum+Math.max(0,scoreFor(step)),0))/
        (Math.sqrt(cost(steps))*(1+.12*Math.max(0,node.level-level)));
      if(score<=best.score) continue;
      const action=actions.find(row=>row.id===first.id&&row.rank===first.rank);
      if(action || first.cost>wheel.points) best={action,score};
    }
  }
  return best;
}

module.exports={planWheel};
