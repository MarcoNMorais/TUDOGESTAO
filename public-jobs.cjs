const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const identity = require('./identity.js');

const attempts = new Map();
const today = () => new Date().toLocaleDateString('sv-SE', {timeZone:'America/Sao_Paulo'});
function available(job) {
  return !job.closed && /^\d{4}-\d{2}-\d{2}$/.test(job.deadline || '') && job.deadline >= today();
}
function publicJob(job,state) {
  const company=(state.companyProfiles||[]).find(c=>c.id===job.companyId);
  return {id:job.id, role:job.role, city:job.city || '', deadline:job.deadline,
    company:job.showCompany ? job.company : '', logo:job.showCompany ? (company?.logo||'') : '', description:job.showDescription ? (job.description || '') : ''};
}
function mergeCandidates(data,state) {
  const publicCandidates = state.publicCandidates || [];
  const ids = new Set(publicCandidates.map(c => c.id));
  data.candidates = data.candidates.filter(c => !ids.has(c.id)).concat(publicCandidates);
}
function handleGet({req,url,admin,state,dataDir,send,res,root}) {
  if (req.method !== 'GET') return false;
  if (['/vagas','/vagas/','/vaga','/vaga/'].includes(url.pathname.toLowerCase())) {
    send(200,fs.readFileSync(path.join(root,'vagas.html')),'text/html'); return true;
  }
  if (url.pathname === '/api/public/vagas') {
    send(200,state.jobs.filter(available).map(job=>publicJob(job,state))); return true;
  }
  const match = url.pathname.match(/^\/api\/curriculos\/([a-f0-9]{32})$/);
  if (match) {
    if (!admin) {send(401,{error:'Acesso restrito.'}); return true;}
    const candidate = (state.publicCandidates || []).find(c => c.resumeId === match[1]);
    if (!candidate) {send(404,{error:'Currículo não encontrado.'}); return true;}
    const filename = path.join(dataDir,'curriculos',match[1]+'.pdf');
    if (!fs.existsSync(filename)) {send(404,{error:'Arquivo indisponível.'}); return true;}
    res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="curriculo.pdf"','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'});
    fs.createReadStream(filename).pipe(res); return true;
  }
  return false;
}
function handlePost({req,url,input,state,data,dataDir,save,send,clientIp}) {
  if (url.pathname !== '/api/public/candidatura') return false;
  const ip=clientIp(req), now=Date.now(), recent=(attempts.get(ip)||[]).filter(t=>now-t<600000);
  if(recent.length>=10){send(429,{error:'Muitas tentativas. Aguarde alguns minutos.'});return true;}
  attempts.set(ip,[...recent,now]);
  const job=state.jobs.find(j=>j.id===input.jobId);
  if(!job || !available(job)){send(409,{error:'Esta vaga não está recebendo candidaturas.'});return true;}
  const name=typeof input.name==='string'?input.name.trim().replace(/\s+/g,' '):'';
  const city=typeof input.city==='string'?input.city.trim().replace(/\s+/g,' '):'';
  const email=typeof input.email==='string'?input.email.trim().toLowerCase():'';
  const phone=identity.phone(input.phone);
  if(name.length<3||name.length>120||name.split(' ').length<2||city.length<2||city.length>100||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!identity.validPhone(phone)||!identity.validBirthDate(input.birthDate)) {
    send(400,{error:'Confira nome completo, nascimento, cidade, e-mail e telefone com DDD.'});return true;
  }
  if(typeof input.resume!=='string'||input.resume.length>7000000||!/^[A-Za-z0-9+/]+={0,2}$/.test(input.resume)) {send(400,{error:'Envie um currículo em PDF de até 5 MB.'});return true;}
  const bytes=Buffer.from(input.resume,'base64');
  if(bytes.length<8||bytes.length>5*1024*1024||bytes.subarray(0,5).toString()!=='%PDF-'){send(400,{error:'Envie um arquivo PDF válido de até 5 MB.'});return true;}
  const resumeId=crypto.randomBytes(16).toString('hex'), id='P'+crypto.randomUUID(), at=new Date().toISOString(), date=at.slice(0,10);
  const candidate={id,name,nameSource:'Candidatura pelo site',birthDate:input.birthDate,emails:[email],senders:[email],phones:[phone],city,education:[],declared:[job.role],suggested:[],documents:[{filename:'Currículo enviado.pdf',text:'',status:'pending',ocr:false,index:0,date}],kind:'Currículo',notes:['Cadastro enviado pelo candidato.'],history:[{id:'public-'+resumeId,date,subject:'Candidatura: '+job.role,sender:email,body:'Candidatura enviada pelo site.',url:''}],sent:1,first:date,last:date,years:[date.slice(0,4)],review:true,resumeId};
  const next=structuredClone(state), target=next.jobs.find(j=>j.id===job.id);
  next.publicCandidates ||= []; next.publicCandidates.push(candidate);
  target.members.push({id,stage:'Em seleção',history:[{stage:'Em seleção',at}],appliedAt:at});
  const directory=path.join(dataDir,'curriculos'), filename=path.join(directory,resumeId+'.pdf');
  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  try {fs.writeFileSync(filename,bytes,{flag:'wx',mode:0o600});save(next);} catch(e) {try{fs.unlinkSync(filename);}catch{} throw e;}
  mergeCandidates(data,next);
  send(200,{ok:true});return true;
}
module.exports={available,mergeCandidates,handleGet,handlePost};
