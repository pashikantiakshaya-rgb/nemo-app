const express=require('express'),cors=require('cors'),Database=require('better-sqlite3'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),multer=require('multer');
const SECRET=process.env.JWT_SECRET||'nemo-dev-secret',db=new Database('nemo.db'),up=multer({storage:multer.memoryStorage(),limits:{fileSize:10e6}});
db.exec(`create table if not exists users(id integer primary key,email text unique,hash text,name text,profile text default '{}');
create table if not exists income(id integer primary key,uid int,src text,amt real,freq text,date text);
create table if not exists tx(id integer primary key,uid int,amt real,cat text,date text,descr text);
create table if not exists budget(uid int,cat text,amt real,primary key(uid,cat));
create table if not exists goals(id integer primary key,uid int,name text,target real,saved real);
create table if not exists chats(id integer primary key,uid int,title text);
create table if not exists msgs(id integer primary key,chat int,role text,text text)`);
try{db.exec('alter table income add column date text')}catch(e){}
const app=express();app.use(cors(),express.json());
const M={monthly:1,weekly:4.33,biweekly:2.17,annual:1/12,once:1},CATS=['Housing','Groceries','Transport','Bills','Shopping','Fun','Subscriptions','Health','Other'];
const mo=()=>new Date().toISOString().slice(0,7),today=()=>new Date().toISOString().slice(0,10);
const sign=u=>jwt.sign({id:u.id},SECRET,{expiresIn:'30d'});
const auth=(q,r,n)=>{try{q.uid=jwt.verify((q.headers.authorization||'').slice(7),SECRET).id;n()}catch{r.status(401).json({error:'Please log in again.'})}};
const wrap=f=>(q,r)=>{try{f(q,r)}catch(e){console.error(e);r.status(500).json({error:e.message})}};
// auth
app.post('/auth/signup',wrap((q,r)=>{const{email,password,name}=q.body;if(!/^\S+@\S+\.\S+$/.test(email||''))return r.status(400).json({error:'Enter a valid email.'});if((password||'').length<6)return r.status(400).json({error:'Password needs 6+ characters.'});
if(db.prepare('select 1 from users where email=?').get(email.toLowerCase()))return r.status(400).json({error:'That email already has an account.'});
const i=db.prepare('insert into users(email,hash,name) values(?,?,?)').run(email.toLowerCase(),bcrypt.hashSync(password,10),name||'');r.json({token:sign({id:i.lastInsertRowid})})}));
app.post('/auth/login',wrap((q,r)=>{const u=db.prepare('select * from users where email=?').get((q.body.email||'').toLowerCase());if(!u||!bcrypt.compareSync(q.body.password||'',u.hash))return r.status(400).json({error:'Email or password is incorrect.'});r.json({token:sign(u)})}));
app.get('/profile',auth,wrap((q,r)=>{const u=db.prepare('select email,name,profile from users where id=?').get(q.uid);r.json({email:u.email,name:u.name,...JSON.parse(u.profile)})}));
app.put('/profile',auth,wrap((q,r)=>{const u=db.prepare('select profile from users where id=?').get(q.uid),p={...JSON.parse(u.profile),...q.body.profile};db.prepare('update users set name=coalesce(?,name),profile=? where id=?').run(q.body.name??null,JSON.stringify(p),q.uid);r.json({ok:1})}));
app.delete('/account',auth,wrap((q,r)=>{for(const t of['income','tx','budget','goals'])db.prepare(`delete from ${t} where uid=?`).run(q.uid);db.prepare('delete from msgs where chat in (select id from chats where uid=?)').run(q.uid);db.prepare('delete from chats where uid=?').run(q.uid);db.prepare('delete from users where id=?').run(q.uid);r.json({ok:1})}));
// onboarding
app.get('/onboarding',auth,wrap((q,r)=>{const o={},s=db.prepare("select * from income where uid=? and src='Salary'").get(q.uid);if(s){o.income=s.amt;o.freq=s.freq}db.prepare("select cat,amt from tx where uid=? and descr like '% (monthly)'").all(q.uid).forEach(x=>o[x.cat]=x.amt);r.json(o)}));
app.post('/onboarding',auth,wrap((q,r)=>{const A=q.body,u=q.uid;db.prepare('delete from income where uid=? and src=?').run(u,'Salary');db.prepare("delete from tx where uid=? and descr like '% (monthly)'").run(u);
if(+A.income)db.prepare('insert into income(uid,src,amt,freq) values(?,?,?,?)').run(u,'Salary',+A.income,A.freq||'monthly');
for(const c of['Housing','Groceries','Transport','Bills','Subscriptions'])if(+A[c])db.prepare('insert into tx(uid,amt,cat,date,descr) values(?,?,?,?,?)').run(u,+A[c],c,today(),c+' (monthly)');
if(A.goal&&!A.redo)db.prepare('insert into goals(uid,name,target,saved) values(?,?,?,?)').run(u,A.goal,Math.max(10000,(+A.income||10000)*3),+A.savings||0);
if(!A.redo){const p={age:A.age,job:A.job,onboarded:true};db.prepare('update users set name=coalesce(?,name),profile=? where id=?').run(A.name||null,JSON.stringify(p),u)}r.json({ok:1})}));
// CRUD
const crud=(path,table,cols)=>{app.get('/'+path,auth,wrap((q,r)=>r.json(db.prepare(`select * from ${table} where uid=? order by id desc`).all(q.uid))));
app.post('/'+path,auth,wrap((q,r)=>{if(path=='income'&&!q.body.date)q.body.date=today();const v=cols.map(c=>q.body[c]);if(v.some(x=>x===undefined||x===''))return r.status(400).json({error:'Please fill in all fields.'});if(path!='goals'&&!(+q.body.amt>0))return r.status(400).json({error:'Amount must be above 0.'});
r.json({id:db.prepare(`insert into ${table}(uid,${cols}) values(?,${cols.map(()=>'?')})`).run(q.uid,...v).lastInsertRowid})}));
app.delete(`/${path}/:id`,auth,wrap((q,r)=>{db.prepare(`delete from ${table} where id=? and uid=?`).run(q.params.id,q.uid);r.json({ok:1})}))};
crud('income','income',['src','amt','freq','date']);crud('tx','tx',['amt','cat','date','descr']);crud('goals','goals',['name','target','saved']);
app.post('/goals/:id/add',auth,wrap((q,r)=>{db.prepare('update goals set saved=saved+? where id=? and uid=?').run(+q.body.amt||0,q.params.id,q.uid);r.json({ok:1})}));
app.get('/budget',auth,wrap((q,r)=>{const o={total:0,cats:{}};db.prepare('select * from budget where uid=?').all(q.uid).forEach(b=>b.cat=='_total'?o.total=b.amt:o.cats[b.cat]=b.amt);r.json(o)}));
app.put('/budget',auth,wrap((q,r)=>{const s=db.prepare('insert or replace into budget(uid,cat,amt) values(?,?,?)');if(q.body.total!==undefined)s.run(q.uid,'_total',+q.body.total||0);for(const[c,v]of Object.entries(q.body.cats||{}))s.run(q.uid,c,+v||0);r.json({ok:1})}));
// summary + insights
function summary(uid){const inc=db.prepare('select * from income where uid=?').all(uid).reduce((a,i)=>a+(i.freq=='once'?(i.date&&i.date.startsWith(mo())?i.amt:0):i.amt*(M[i.freq]||1)),0),t=db.prepare("select * from tx where uid=? and date like ?").all(uid,mo()+'%'),exp=t.reduce((a,x)=>a+x.amt,0),by={};t.forEach(x=>by[x.cat]=(by[x.cat]||0)+x.amt);
const top=Object.entries(by).sort((a,b)=>b[1]-a[1]),B={total:0,cats:{}};db.prepare('select * from budget where uid=?').all(uid).forEach(b=>b.cat=='_total'?B.total=b.amt:B.cats[b.cat]=b.amt);
const goals=db.prepare('select * from goals where uid=?').all(uid),ins=[];if(top[0])ins.push(`Your largest monthly expense is ${top[0][0].toLowerCase()} (₹${Math.round(top[0][1])}).`);
for(const[c,b]of Object.entries(B.cats))if(b&&(by[c]||0)>b)ins.push(`You are spending more than your planned ${c.toLowerCase()} budget.`);
if(t.filter(x=>x.cat=='Subscriptions').length>2)ins.push('You have several recurring subscriptions.');if(inc&&inc-exp>0)ins.push(`You have ₹${Math.round(inc-exp)} remaining after your recorded expenses.`);
return{income:inc,expenses:exp,balance:inc-exp,saved:goals.reduce((a,g)=>a+g.saved,0),byCategory:by,budget:B,goals,insights:ins,recent:db.prepare('select * from tx where uid=? order by date desc,id desc limit 5').all(uid)}}
app.get('/summary',auth,wrap((q,r)=>r.json(summary(q.uid))));
// statement upload (PDF or CSV) -> extracted rows for review
const guess=d=>{d=d.toLowerCase();const m={Groceries:/grocer|bigbasket|dmart|blinkit|zepto/,Transport:/uber|ola|fuel|petrol|metro|irctc/,Bills:/electric|water|broadband|recharge|bill/,Shopping:/amazon|flipkart|myntra/,Fun:/swiggy|zomato|movie|bookmyshow/,Subscriptions:/netflix|spotify|prime|hotstar/,Housing:/rent/,Health:/pharm|hospital|clinic/};for(const k in m)if(m[k].test(d))return k;return'Other'};
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12},iso=(y,m,d)=>`${y<100?2000+y:y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
function findDate(l,Y){let m;
if(m=l.match(/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/)){const a=+m[2],b=+m[3];return a<13&&b<32?[iso(+m[1],a,b),m[0]]:null}
if(m=l.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4}|\d{2}(?![\d,.]))/)){let d=+m[1],o=+m[2];if(o>12){const x=d;d=o;o=x}if(o>12||d>31)return null;return[iso(+m[3],o,d),m[0]]}
if(m=l.match(/(\d{1,2})(?:st|nd|rd|th)?[ \-]+([A-Za-z]{3})[a-z]*\.?(?:[ \-,]+(\d{4}|\d{2}(?![\d,.])))?/)){const mm=MON[m[2].toLowerCase()];if(mm)return[iso(m[3]?+m[3]:Y,mm,+m[1]),m[0]]}
if(m=l.match(/\b([A-Za-z]{3})[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})/)){const mm=MON[m[1].toLowerCase()];if(mm)return[iso(+m[3],mm,+m[2]),m[0]]}
return null}
function parseLine(l,Y){if(/\b(statement|period|opening balance|closing balance|balance b\/f|page \d+)\b/i.test(l))return null;const d=findDate(l,Y);if(!d)return null;const rest=l.replace(d[1],"");let ns=[...rest.matchAll(/(?<![A-Za-z0-9])-?\d[\d,]*\.\d{2}\b/g)];if(!ns.length)ns=[...rest.matchAll(/(?<![A-Za-z0-9])-?\d[\d,]*/g)].filter(x=>x[0].replace(/\D/g,"").length<=9);
const nums=ns.map(x=>parseFloat(x[0].replace(/,/g,""))).filter(x=>!isNaN(x));if(!nums.length)return null;const raw=nums.length>1?nums[nums.length-2]:nums[0],dr=/\b(dr|debit|withdrawal)\b/i.test(rest),cr=/\b(cr|credit|deposit|salary)\b/i.test(rest);
const type=raw<0||dr?"expense":cr?"income":(/\d,\s*[A-Za-z]|[A-Za-z]\s*,/.test(l)?"income":"expense"),desc=rest.replace(/-?\d[\d,]*\.?\d*/g,"").replace(/[,;|]+/g," ").replace(/\s+/g," ").trim().slice(0,60);return{date:d[0],desc,amt:Math.abs(raw),type,cat:type=="expense"?guess(desc):"Income"}}
function parseText(text){const ys={};(text.match(/\b20\d{2}\b/g)||[]).forEach(y=>ys[y]=(ys[y]||0)+1);const Y=+((Object.entries(ys).sort((a,b)=>b[1]-a[1])[0]||[new Date().getFullYear()])[0]),L=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),out=[];
for(let i=0;i<L.length;i++){let r=parseLine(L[i],Y),j=i,s=L[i];while(!r&&findDate(L[i],Y)&&j<i+5&&j+1<L.length&&!findDate(L[j+1],Y)){j++;s+=" "+L[j];r=parseLine(s,Y)}if(r){out.push(r);i=j}}return out}

app.post('/statement',auth,up.single('file'),async(q,r)=>{try{if(!q.file)return r.status(400).json({error:'No file received.'});let text;if(/pdf/i.test(q.file.mimetype)||/\.pdf$/i.test(q.file.originalname))text=(await require('pdf-parse')(q.file.buffer)).text;else text=q.file.buffer.toString('utf8');
const items=parseText(text);if(!items.length){const L=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);return r.status(422).json({error:text.replace(/\s/g,'').length<20?'This PDF has no readable text. It may be a scan or a photo. Export a text-based PDF or a CSV from your bank.':`I read ${L.length} lines but couldn’t match dates with amounts. First lines I saw: ${L.slice(0,3).join(' | ')}`})}r.json({items})}catch(e){r.status(422).json({error:'This document couldn’t be processed. Try a different file.'})}});
app.post('/statement/sample',auth,wrap((q,r)=>{const m=mo(),L=[`${m}-01,Salary Credit,60000`,`${m}-02,Rent Payment,-18000`,`${m}-03,BigBasket Groceries,-2450`,`${m}-05,Uber Ride,-380`,`${m}-06,Netflix Subscription,-649`,`${m}-07,Swiggy Dinner,-520`,`${m}-09,Electricity Bill,-1850`,`${m}-12,Amazon Shopping,-2299`,`${m}-15,Apollo Pharmacy,-740`];r.json({items:L.map(parseLine).filter(Boolean)})}));
app.put('/tx/:id',auth,wrap((q,r)=>{const b=q.body;if(!(+b.amt>0))return r.status(400).json({error:'Amount must be above 0.'});db.prepare('update tx set amt=?,cat=?,date=?,descr=? where id=? and uid=?').run(+b.amt,b.cat||'Other',b.date,b.descr||'',q.params.id,q.uid);r.json({ok:1})}));
app.post('/import',auth,wrap((q,r)=>{for(const x of q.body.items||[])x.type=='income'?db.prepare('insert into income(uid,src,amt,freq,date) values(?,?,?,?,?)').run(q.uid,x.desc||'Deposit',x.amt,'once',x.date):db.prepare('insert into tx(uid,amt,cat,date,descr) values(?,?,?,?,?)').run(q.uid,x.amt,x.cat||'Other',x.date,x.desc);r.json({ok:1})}));
// chat
app.get('/chats',auth,wrap((q,r)=>r.json(db.prepare('select c.*,(select count(*) from msgs where chat=c.id) n from chats c where uid=? order by id desc').all(q.uid))));
app.post('/chats',auth,wrap((q,r)=>r.json({id:db.prepare('insert into chats(uid,title) values(?,?)').run(q.uid,'New chat').lastInsertRowid})));
app.delete('/chats/:id',auth,wrap((q,r)=>{db.prepare('delete from msgs where chat=?').run(q.params.id);db.prepare('delete from chats where id=? and uid=?').run(q.params.id,q.uid);r.json({ok:1})}));
app.get('/chats/:id',auth,wrap((q,r)=>r.json(db.prepare('select m.role,m.text from msgs m join chats c on c.id=m.chat where c.id=? and c.uid=? order by m.id').all(q.params.id,q.uid))));
const fm=n=>'₹'+Math.round(Math.abs(n)).toLocaleString('en-IN');
function rules(t,s,name){t=t.toLowerCase();if(!s.income)return`I don’t have your income yet${name?', '+name:''}, so any number would be a guess. Add it in Money → Income and ask again.`;const top=Object.entries(s.byCategory).sort((a,b)=>b[1]-a[1]),b=s.budget.total;
if(/left|remain|how much money/.test(t))return`You’ve earned ${fm(s.income)} and recorded ${fm(s.expenses)} in expenses, which leaves ${fm(s.balance)}.${b?` Against your ${fm(b)} budget you have ${fm(Math.max(0,b-s.expenses))} remaining.`:''}`;
if(/most|where|biggest|commitment/.test(t))return top.length?`Top spending: ${top.slice(0,3).map(([c,v])=>`${c} ${fm(v)}`).join(', ')}.`:'I don’t see expenses yet. Add some and I’ll break them down.';
if(/subscri/.test(t)){const v=s.byCategory.Subscriptions||0;return v?`You spend ${fm(v)} a month on subscriptions, about ${Math.round(v/s.income*100)}% of your income.`:'No subscriptions recorded this month.'}
if(/save|saving/.test(t))return`A common guide is saving about 20% of income, which is ${fm(s.income*.2)} a month for you. You currently have ${fm(Math.max(0,s.balance))} unspent.`;
if(/afford|spend more/.test(t))return b?(s.expenses>=b?`You’ve already used your ${fm(b)} budget, so extra spending would put you over.`:`You have ${fm(b-s.expenses)} left in your budget.`):`You have ${fm(s.balance)} unspent but no budget is set. Set one in Money → Budget.`;
if(/reduce|cut|lower/.test(t)){const d=top.filter(x=>['Shopping','Fun','Subscriptions','Other'].includes(x[0]));return d.length?`Your flexible spending: ${d.map(([c,v])=>`${c} ${fm(v)}`).join(', ')}. Start with ${d[0][0].toLowerCase()}.`:'Most of your spending is fixed, like housing and bills. Review those first.'}
if(/more than i earn|earn/.test(t))return s.expenses>s.income?`Yes. You’ve spent ${fm(s.expenses)} against ${fm(s.income)} of income.`:`No. You’re ${fm(s.balance)} under your income this month.`;
return'I can answer about what’s left, where you spend, saving, subscriptions and your budget. Which would you like?'}
async function ai(text,s,hist,name){const sys=`You are Nemo, a warm, concise personal finance companion in a mobile app. Use ONLY the user's financial data below (currency ₹). Never invent figures or claim information that isn't there; if data is missing, say so and ask a clarifying question. Avoid generic motivation; be specific and suggest a next step. User name: ${name||'unknown'}.\nDATA: ${JSON.stringify(s)}`;
const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':process.env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:process.env.ANTHROPIC_MODEL||'claude-sonnet-4-6',max_tokens:500,system:sys,messages:[...hist,{role:'user',content:text}]})});const j=await r.json();if(!r.ok)throw new Error(JSON.stringify(j));return j.content.map(c=>c.text||'').join('')}
app.post('/chats/:id/messages',auth,async(q,r)=>{try{const id=q.params.id,c=db.prepare('select * from chats where id=? and uid=?').get(id,q.uid);if(!c)return r.status(404).json({error:'Conversation not found.'});const text=(q.body.text||'').trim();if(!text)return r.status(400).json({error:'Type a message.'});
const hist=db.prepare('select role,text content from msgs where chat=? order by id desc limit 10').all(id).reverse().map(m=>({role:m.role,content:m.content}));db.prepare('insert into msgs(chat,role,text) values(?,?,?)').run(id,'user',text);if(c.title=='New chat')db.prepare('update chats set title=? where id=?').run(text.slice(0,30),id);
const s=summary(q.uid),name=db.prepare('select name from users where id=?').get(q.uid).name;let a;try{a=process.env.ANTHROPIC_API_KEY?await ai(text,s,hist,name):rules(text,s,name)}catch(e){console.error('AI error, using rules:',e.message);a=rules(text,s,name)}
db.prepare('insert into msgs(chat,role,text) values(?,?,?)').run(id,'assistant',a);r.json({reply:a})}catch(e){r.status(500).json({error:e.message})}});
app.get('/',(q,r)=>r.send('Nemo API is running'));
app.listen(process.env.PORT||4000,'0.0.0.0',()=>console.log('Nemo API on port '+(process.env.PORT||4000)));
