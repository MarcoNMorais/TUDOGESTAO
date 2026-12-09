const normalize=s=>String(s||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function statistics(store,studyId){
 const study=store.studies.find(s=>s.id===studyId);if(!study)return null;
 const links=store.links.filter(l=>l.studyId===studyId),groups=new Map();let total=0;
 for(const link of links){const responses=store.responses.filter(r=>r.linkId===link.id);total+=responses.length;
  for(const q of link.snapshot.questions.filter(q=>q.type==='objective')){
   // Aggregate equivalent questions across links and versions, preserving changed scales separately.
   const signature=JSON.stringify([link.snapshot.id,q.id,normalize(q.title),q.options.map(o=>normalize(o.label)).sort()]);
   let group=groups.get(signature);if(!group){group={title:q.title,formTitle:link.snapshot.title,answered:0,unanswered:0,options:q.options.map(o=>({label:o.label,count:0}))};groups.set(signature,group);}
   for(const r of responses){const option=q.options.find(o=>o.id===r.answers[q.id]);if(!option){group.unanswered++;continue;}group.answered++;group.options.find(o=>normalize(o.label)===normalize(option.label)).count++;}
  }
 }
 return {id:study.id,name:study.name,type:study.type,createdAt:study.createdAt,linkCount:links.length,responseCount:total,questions:[...groups.values()].map(g=>({...g,options:g.options.map(o=>({...o,percent:g.answered?Math.round(o.count/g.answered*1000)/10:0}))}))};
}
function companySummary(store,state,companyId){const co=(state.companyProfiles||[]).find(c=>c.id===companyId);if(!co)return null;return {company:{name:co.name,logo:co.logo||''},generatedAt:new Date().toISOString(),studies:store.studies.filter(s=>s.companyId===companyId).map(s=>statistics(store,s.id)),hires:(state.hires||[]).filter(h=>h.companyId===companyId).map(h=>({name:h.name,admissionDate:h.admissionDate||''})).sort((a,b)=>b.admissionDate.localeCompare(a.admissionDate)),history:(co.history||[]).map(h=>({at:h.at,text:h.text})).sort((a,b)=>String(b.at).localeCompare(String(a.at)))};}
module.exports={statistics,companySummary};
