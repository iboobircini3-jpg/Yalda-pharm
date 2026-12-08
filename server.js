// دەرمانخانە – سێرڤەر (بێ پێدڤییا چ پاکێجان) | node server.js
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const PORT=process.env.PORT||3000,PASS=process.env.OWNER_PASSWORD||'1234';
const FILE=path.join(process.env.DATA_DIR||__dirname,'data.json');
let db={};try{db=JSON.parse(fs.readFileSync(FILE,'utf8'))}catch(e){}
let t=null;const save=()=>{clearTimeout(t);t=setTimeout(()=>{fs.writeFileSync(FILE+'.tmp',JSON.stringify(db));fs.renameSync(FILE+'.tmp',FILE)},200)};
const okPath=p=>typeof p==='string'&&/^[\w\-\/]{1,200}$/.test(p);
const secret=p=>p==='income'||p.startsWith('income/')||p==='config';
const cfg=()=>db.config&&db.config.pharmacy;
const dist=(a,b,c,d)=>{const R=6371000,q=Math.PI/180,x=(c-a)*q,y=(d-b)*q,k=Math.sin(x/2)**2+Math.cos(a*q)*Math.cos(c*q)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(k))};
const num=v=>typeof v==='number'&&isFinite(v);
http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x'),own=req.headers['x-owner']===PASS;
  const send=(c,o)=>{res.writeHead(c,{'content-type':'application/json'});res.end(JSON.stringify(o))};
  if(u.pathname==='/api/auth')return own?send(200,{ok:1}):send(401,{});
  if(u.pathname==='/api/config'){const c=cfg();return send(200,{set:!!c,radius:c&&c.radius})}
  if(u.pathname==='/api/setloc'&&req.method==='POST'){if(!own)return send(403,{});
    let b='';req.on('data',c=>b+=c);return req.on('end',()=>{let j;try{j=JSON.parse(b)}catch(e){return send(400,{})}
      if(!num(j.lat)||!num(j.lng)||!num(j.radius)||j.radius<20||j.radius>5000)return send(400,{});
      db.config={pharmacy:{lat:j.lat,lng:j.lng,radius:j.radius}};save();send(200,{ok:1})})}
  if(u.pathname==='/api/col'){const p=u.searchParams.get('path');
    if(!okPath(p))return send(400,{});if(secret(p)&&!own)return send(403,{});
    return send(200,Object.entries(db[p]||{}).map(([id,data])=>({id,data})))}
  if(u.pathname==='/api/doc'&&(req.method==='POST'||req.method==='DELETE')){
    let b='';req.on('data',c=>{b+=c;if(b.length>1e5)req.destroy()});
    return req.on('end',()=>{let j;try{j=JSON.parse(b)}catch(e){return send(400,{})}
      const{path:p,id,data,merge}=j;if(!okPath(p)||!/^[\w\-]{1,100}$/.test(id||''))return send(400,{});
      const col=db[p]=db[p]||{};
      if(req.method==='DELETE'){if(!own)return send(403,{});delete col[id]}
      else{
        if((p==='staff'||p==='config')&&!own)return send(403,{});
        const c=cfg();if(p==='shifts'&&!own&&c){const g=j.geo;
          if(!g||!num(g.lat)||!num(g.lng))return send(403,{error:'noloc'});
          const d=dist(c.lat,c.lng,g.lat,g.lng);if(d-Math.min(num(g.acc)?g.acc:0,50)>c.radius)return send(403,{error:'far',dist:Math.round(d)})}
        if(secret(p)&&col[id]&&!own)return send(403,{});
        if(!data||typeof data!=='object')return send(400,{});
        col[id]=merge&&col[id]?{...col[id],...data}:data}
      save();send(200,{ok:1})})}
  if(u.pathname==='/'||u.pathname==='/owner'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'index.html')))}
  res.writeHead(404);res.end();
}).listen(PORT,'0.0.0.0',()=>{
  console.log('سێرڤەر کار دکەت. وشەیا نهێنی یا خودانی:',PASS==='1234'?'1234 (بگوهۆڕە!)':'***');
  Object.values(os.networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&!i.internal).forEach(i=>console.log('کارمەند: http://'+i.address+':'+PORT+'   خودان: http://'+i.address+':'+PORT+'/owner'));
});
