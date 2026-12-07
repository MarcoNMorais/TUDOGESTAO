const fs=require('fs'),path=require('path'),crypto=require('crypto');
module.exports=function backup(dataDir,files,label='antes-vagas-20261207'){
 const directory=path.join(dataDir,'backups',label),manifestFile=path.join(directory,'manifest.json');
 if(fs.existsSync(manifestFile)){console.log('Backup anterior a vagas preservado.');return;}
 fs.mkdirSync(directory,{recursive:true,mode:0o700});const manifest={createdAt:new Date().toISOString(),files:[]};
 for(const [name,source] of Object.entries(files)){if(!fs.existsSync(source))continue;const bytes=fs.readFileSync(source);JSON.parse(bytes.toString('utf8'));const dest=path.join(directory,name);fs.writeFileSync(dest,bytes,{mode:0o600});const digest=b=>crypto.createHash('sha256').update(b).digest('hex');if(digest(fs.readFileSync(dest))!==digest(bytes))throw Error('Falha ao verificar backup.');manifest.files.push({name,size:bytes.length,sha256:digest(bytes)});}
 fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2),{mode:0o600});console.log('Backup anterior a vagas verificado: '+manifest.files.length+' arquivos.');
};
