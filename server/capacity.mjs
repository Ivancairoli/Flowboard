export function capacityMembers(response) {
  const members = response?.teamMembers ?? response?.value;
  if (!Array.isArray(members)) throw new Error('Unexpected capacity response');
  return members;
}

export function remainingCapacity(iteration, capacities, settings, daysOff, items, today = new Date().toISOString().slice(0, 10)) {
  const start = iteration.attributes?.startDate?.slice(0, 10);
  const end = iteration.attributes?.finishDate?.slice(0, 10);
  if (!start || !end || !Array.isArray(settings.workingDays)) throw new Error('Missing calendar');
  const weekdays = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  const off = (day, ranges) => ranges.some(r => day >= r.start.slice(0,10) && day <= r.end.slice(0,10));
  return capacities.map(entry => {
    let days = 0;
    for (let d = new Date(Math.max(Date.parse(start), Date.parse(today))); d.toISOString().slice(0,10) <= end; d.setUTCDate(d.getUTCDate()+1)) {
      const day = d.toISOString().slice(0,10);
      if (settings.workingDays.map(x=>x.toLowerCase()).includes(weekdays[d.getUTCDay()]) && !off(day, daysOff) && !off(day, entry.daysOff || [])) days++;
    }
    const daily = (entry.activities || []).reduce((n,a)=>n + (Number(a.capacityPerDay)||0),0);
    const assigned = items.filter(i => i.fields['System.AssignedTo']?.id === entry.teamMember.id && i.fields['System.IterationPath']?.toLowerCase() === iteration.path.toLowerCase());
    const pending = assigned.reduce((n,i)=>n + Math.max(0,Number(i.fields['Microsoft.VSTS.Scheduling.RemainingWork'])||0),0);
    return { id: entry.teamMember.id, name: entry.teamMember.displayName, days, total: days*daily, pending, available: days*daily-pending, missing: assigned.filter(i=>i.fields['Microsoft.VSTS.Scheduling.RemainingWork']==null).length };
  });
}
