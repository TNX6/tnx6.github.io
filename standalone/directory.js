const directory=(()=>{
const publicBoards = Object.freeze(['points','watchtime']);
const text = (value,n=80) => String(value??'').trim().slice(0,n);
const slug = value => text(value,60).toLowerCase();
const count = value => Math.max(0,Number(String(value??0).replaceAll(',','')) || 0);
const cleanTitle = value => text(value,230).replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu,'').replace(/الدنجن\s*/g,'').trim();
function metric(value){
  const fields=[...String(value).matchAll(/(\d+)\s*(d|h|min|s)/g)];
  return fields.length? fields.reduce((total,[,n,u])=>total+Number(n)*({d:86400,h:3600,min:60,s:1})[u],0) : count(value);
}
function asset(url,kind){return kind==='avatar'?picture(url):''}
function normalize([data,catalog,people,awards],index=new Set(),files,portraits){
  if(![data?.points,data?.watchtime,catalog,people,awards].every(Array.isArray)||!data.points.length||!catalog.length)throw new Error('Invalid community feed');
  const members=Object.create(null),boards={},badges=[],winners=[];
  const register=(name,login,url,cache=false)=>{
    const key=slug(login||name);if(!/^[a-z0-9_]{1,40}$/.test(key))return;
    if(!key||Object.hasOwn(Object.prototype,key)||key==='prototype')return;
    const member=members[key]??={name:text(name||login,60)};
    if(!member.avatar&&url) {
      const avatar=asset(url,'avatar',index,cache?files:null,portraits);
      if(avatar)member.avatar=avatar;
    }
    return key;
  };
  for(const category of publicBoards){
    boards[category]=(data[category]||[]).map((row,i)=>{
      const key=register(row.UserName||row.TwitchDisplayName,row.UserLogin,row.AvatarUrl,i<14);
      return [key,text(row.Value,45)];
    }).filter(([key,value])=>key&&value).sort((a,b)=>metric(b[1])-metric(a[1]));
  }
  for(const row of catalog)badges.push({name:text(row.name,40),image:asset(row.image,'badge',index,files)});
  for(const row of people){
    const id=register(row.userName,row.userLogin,row.profileImageUrl);
    if(!id)continue;
    const known=(row.badges||[]).filter(b=>badges.some(item=>slug(b.name)===slug(item.name)));
    members[id].earned=[...new Set(known.map(b=>slug(b.name)))];
    members[id].equipped=known.filter(b=>b.equipped).map(b=>slug(b.name));
    members[id].metrics=[row.points,row.checkins,row.quizCorrect].map(v=>v==null||v===''?null:count(v));
  }
  for (const row of awards) {
    const id=register(row.userName,row.userLogin,row.avatar,true);
    if(!id)continue;
    winners.push({id,award:cleanTitle(row.award),reason:cleanTitle(row.reason),category:row.category==='contest'?'contest':'award',year:text(row.year,4),featured:row.featured===true});
  }
  return {boards,members,badges,winners:winners.sort((a,b)=>b.year.localeCompare(a.year))};
}

let last=0,known=null,loading;
return async function publicCommunity(){
  if(known&&Date.now()-last<120000)return known;
  if(!loading)loading=(async()=>{
    const data=await Promise.all(['leaderboard_data','badges','user_badges','winners'].map(async key=>{
      const response=await fetch('/api/'+key+'.json',{credentials:'omit',signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error();return response.json();
    }));
    const next=normalize(data);
    for(const [id,value] of next.boards.watchtime)next.members[id].minutes=Math.floor(/[dhms]/.test(value)?metric(value)/60:metric(value));
    last=Date.now();known=next;return next;
  })().catch(()=>known).finally(()=>{loading=null});
  return loading;
}
})();
