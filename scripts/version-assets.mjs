import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,dirname,posix} from 'node:path';

const root=process.argv[2];
if(!root)throw new Error('Missing staged directory');
const files=readdirSync(root,{recursive:true,withFileTypes:true})
 .filter(e=>e.isFile()).map(e=>join(e.parentPath,e.name).slice(root.length+1)).sort();
const hash=createHash('sha256');
for(const file of files){
 const data=readFileSync(join(root,file));
 hash.update(JSON.stringify([file,data.length])).update(data);
}
const revision=hash.digest('hex');
for(const file of files){
 const path=join(root,file);
 if(file==='index.html'){
  const html=readFileSync(path,'utf8');
  writeFileSync(path,html.replace(/(href|src)="(style\.css|app\.mjs)"/g,(_,attr,name)=>attr+'="'+name+'?v='+revision+'"'));
 }else if(file.endsWith('.mjs')){
  const source=readFileSync(path,'utf8');
  writeFileSync(path,source.replace(/\bfrom\s+(['"])(\.\/[^'"\s]+\.mjs)\1/g,(all,quote,name)=>{
   const target=posix.normalize(posix.join(dirname(file),name));
   if(!files.includes(target))throw new Error('Unpackaged module: '+target);
   return 'from '+quote+name+'?v='+revision+quote;
  }));
 }
}
