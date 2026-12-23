import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remainingCapacity } from './capacity.mjs';
test('remaining availability excludes weekends, absences and pending work', () => {
 const iteration={path:'P/S',attributes:{startDate:'2026-12-21',finishDate:'2026-12-27'}};
 const members=[{teamMember:{id:'a',displayName:'A'},activities:[{capacityPerDay:6}],daysOff:[{start:'2026-12-24',end:'2026-12-24'}]}];
 const tasks=[{fields:{'System.AssignedTo':{id:'a'},'System.IterationPath':'P/S','Microsoft.VSTS.Scheduling.RemainingWork':8}}];
 const result=remainingCapacity(iteration,members,{workingDays:['monday','tuesday','wednesday','thursday','friday']},[{start:'2026-12-25',end:'2026-12-25'}],tasks,'2026-12-23')[0];
 assert.equal(result.days,1); assert.equal(result.available,-2);
 assert.equal(remainingCapacity(iteration,members,{workingDays:['monday']},[],[],'2026-12-28')[0].total,0);
});
