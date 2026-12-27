const KEY='frontierlords.save';

export function createSaveSlot({getStorage,encode,decode,confirmReplace}){
 let lastRaw=null,blocked=false;
 return {
  restore(){
   try{
    lastRaw=getStorage().getItem(KEY);
    if(lastRaw===null)return {state:null,status:'empty'};
    try{return {state:decode(lastRaw),status:'restored'};}
    catch{return {state:null,status:'reset'};}
   }catch{
    blocked=true;
    return {state:null,status:'unreadable'};
   }
  },
  save(state,explicit=false){
   if(blocked&&!explicit)return 'paused';
   try{
    const storage=getStorage(),existing=storage.getItem(KEY);
    if(existing!==lastRaw)blocked=true;
    if(blocked){
     if(!explicit)return 'conflict';
     if(!confirmReplace())return 'cancelled';
     if(storage.getItem(KEY)!==existing)return 'conflict';
    }
    const raw=encode(state);
    if(storage.getItem(KEY)!==existing){blocked=true;return 'conflict';}
    storage.setItem(KEY,raw);
    lastRaw=raw;
    blocked=false;
    return 'saved';
   }catch{
    return 'failed';
   }
  }
 };
}
