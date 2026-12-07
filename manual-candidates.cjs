const fs=require('fs'),path=require('path'),crypto=require('crypto'),identity=require('./identity.js');
module.exports=function({url,input,admin,state,data,dataDir,save,send}){
 if(url.pathname!=='/api/candidates/create')return false;
 if(!admin){send(401,{error:'Acesso restrito.'});return true;}
 const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
 const name=text(input.name,120),city=text(input.city,100),email=text(input.email,254).toLowerCase(),phone=identity.phone(input.phone),birthDate=input.birthDate;
 if(name.split(/\s+/).length<2||name.length<3||city.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!identity.validPhone(phone)||!identity.validBirthDate(birthDate)){send(400,{error:'Confira nome completo, nascimento, cidade, e-mail e telefone com DDD.'});return true;}
 let bytes=null,resumeId='';if(input.resume){if(typeof input.resume!=='string'||input.resume.length>7000000||!/^[A-Za-z0-9+/]+={0,2}$/.test(input.resume)){send(400,{error:'Currículo inválido.'});return true;}bytes=Buffer.from(input.resume,'base64');if(bytes.length>5*1024*1024||bytes.length<8||bytes.subarray(0,5).toString()!=='%PDF-'){send(400,{error:'Envie um PDF de até 5 MB.'});return true;}resumeId=crypto.randomBytes(16).toString('hex');}
 const at=new Date().toISOString(),date=at.slice(0,10),id='M'+crypto.randomUUID(),education=text(input.education,300),role=text(input.role,200),experience=text(input.experience,10000),notes=text(input.notes,5000);
 const c={id,name,nameSource:'Cadastro manual pela equipe',source:'site',registrationMethod:'manual',birthDate,emails:[email],senders:[],phones:[phone],city,education:education?[education]:[],declared:role?[role]:[],suggested:[],documents:resumeId?[{filename:'Currículo.pdf',text:'',status:'pending',ocr:false,index:0,date}]:[],kind:'Cadastro manual',notes:[experience?'Experiência profissional: '+experience:'',notes].filter(Boolean),history:[{id:'manual-'+id,date,subject:'Cadastro manual',sender:'Equipe Gestão RH',body:[experience,notes].filter(Boolean).join('\n'),url:''}],sent:1,first:date,last:date,years:[date.slice(0,4)],review:false,...(resumeId?{resumeId}:{})};
 const next=structuredClone(state);next.publicCandidates??=[];next.publicCandidates.push(c);
 const canonical=require('./candidate-unification.cjs').autoIncoming(next,data,c);
 let filename;try{if(bytes){const dir=path.join(dataDir,'curriculos');fs.mkdirSync(dir,{recursive:true,mode:0o700});filename=path.join(dir,resumeId+'.pdf');fs.writeFileSync(filename,bytes,{flag:'wx',mode:0o600});}save(next);}catch(e){if(filename)try{fs.unlinkSync(filename);}catch{}throw e;}
 data.candidates.push(c);require('./candidate-unification.cjs').apply(data,next);send(200,{ok:true,candidate:data.candidates.find(x=>x.id===canonical.id),mergedCandidateIds:next.mergedCandidateIds||[]});return true;
};
