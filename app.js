'use strict';
const $=id=>document.getElementById(id), sayText=(id,t)=>$(id).textContent=t;
function node(tag,t,parent){let el=document.createElement(tag);el.textContent=t;parent.append(el);return el}
let synth=globalThis.speechSynthesis,Rec=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition,rec,voices=[],pos=0,task,form,started,live=false,visited=new Set(),audio,token=0,historyList=[],retry=false,config;

const labels=['Permission','Honda model','Staff response','Product explanation','Other brands','Reason for choice','Overall rating','Suggestions'];
const yn=['Yes','No'], choices=[yn,[],[...yn,'Partly','Unsure'],[...yn,'Partly','Unsure'],[...yn,'Unsure'],[],[],[...yn,'Undecided'],[],[],Array.from({length:10},(_,i)=>String(i+1)),[]];
const clean=t=>t.trim().toLowerCase().normalize().replace(/[.,!?।]/g,'').replace(/\s+/g,' ');
function parseAnswer(n,text){
let t=clean(text);
if(!choices[n].length)return text.trim();
if(n===10){
 // Keep internal punctuation so a decimal such as 1.0 never becomes 10.
 t=text.trim().toLowerCase().normalize().replace(/[.,!?।]+$/,'').trim()
   .replace(/\s+/g,' ').replace(/( (மார்க்|மதிப்பெண்கள்|marks|out of 10)| *\/ *10)$/,'');
 if(/^(10|[1-9])$/.test(t))return Number(t);
 for(const words of ['ஒன்னு ரெண்டு மூணு நாலு அஞ்சு ஆறு ஏழு எட்டு ஒன்பது பத்து',
                     'ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து',
                     'onnu rendu moonu naalu anju aaru yezhu ettu onbathu pathu',
                     'one two three four five six seven eight nine ten']){
   const rating=words.split(' ').indexOf(t)+1;
   if(rating)return rating;
 }
 return null
}
if(/^(yes|ok|sure|okay|ஆம்|ஆமாம்|ஆமா|சரி|aama|ama|சொல்லுங்க|yes please|முடியும்)$/.test(t))return 'Yes';
if(/^(no|nope|இல்லை|இல்ல|illa|illai|வேண்டாம்|no thanks|முடியாது)$/.test(t))return 'No';
if(/^(ஆமாங்க|சரிங்க|கேளுங்க|பேசலாம்|சரி பேசலாம்|ok பேசலாம்|yes sure|amaanga|சொல்லுங்கள்)$/.test(t))return 'Yes';
if(/^(வேணாம்|வேண்டாங்க|இல்லங்க|இல்லைங்க)$/.test(t))return 'No';
if(n===0)return null;
if(/^(பாதி|ஓரளவு|partly|partially)$/.test(t)&&[2,3].includes(n))return 'Partly';
if(/^(unsure|undecided|தெரியவில்லை|தெரியல|not sure|therila)$/.test(t))return n===7?'Undecided':'Unsure';
return null}
function next(n,v){return n===4&&v!=='Yes'||n===7&&v!=='Yes'?10:n+1}
function halt(){token++;clearTimeout(timeout);synth?.cancel();audio?.pause();if(rec){rec.onend=rec.onresult=rec.onerror=null;rec.abort();rec=null}sayText('mic','Mic');$('waves').parentNode.classList.remove('playing');sayText('status',live?'Your turn':'Ready for a test')}
function notice(t){sayText($('prefs').open?'sample':'notice',t)}
let hands=false,eng=[],chosen=false,utter,timeout;
function handsFree(on){hands=!!on;sayText('auto',hands?'Pause hands-free':'Enable hands-free')}
function segment(t){
 return (t.match(/[A-Za-z]+(?: +[A-Za-z]+)*|[^A-Za-z]+/g)||[]).flatMap(x=>/[a-z\u0b80-\u0bff]/i.test(x)?[{en:/[a-z]/i.test(x),text:x.trim().replace(/\bAI\b/g,'A I')}]:[])
}
function refresh(){
 if(live)return;
 let sel=$('voices'),ev=$('english'),old=sel.value,oldE=ev.value,all=synth?.getVoices()||[];
 let priority=v=>/Pallavi|Neerja/i.test(v.name)?4:/female|Veena|Iniya/i.test(v.name)?3:/^en[-_]IN/i.test(v.lang)?2:0;
 voices=all.filter(v=>/^ta\b|^ta_/i.test(v.lang)).sort((a,b)=>priority(b)-priority(a));
 eng=all.filter(v=>/^en\b|^en_/i.test(v.lang)).sort((a,b)=>priority(b)-priority(a));
 sel.replaceChildren();ev.replaceChildren();
 for(const v of voices)sel.add(new Option(v.name+' · '+v.lang,v.name));
 if(synth)sel.add(new Option('Device Tamil (ta-IN)','device'));
 sel.add(new Option('Recorded Tamil · earlier script','recorded'));sel.add(new Option('Text only','off'));
 ev.add(new Option('Indian English (en-IN)','auto'));for(const v of eng)ev.add(new Option(v.name+' · '+v.lang,v.name));ev.add(new Option('Same voice for both languages','same'));
 let preferred=voices.find(v=>priority(v)>=3);
 sel.value=preferred?.name||((voices.length||/Android/i.test(navigator.userAgent))&&synth?'device':'recorded');
 ev.value=eng.find(v=>/Neerja/.test(v.name))?.name||'auto';
 if(chosen&&[...sel.options].some(o=>o.value===old))sel.value=old;
 if(chosen&&[...ev.options].some(o=>o.value===oldE))ev.value=oldE;
 voiceLabel()
}
function voiceLabel(){
 const v=$('voices').value;
 $('english').disabled=['recorded','off'].includes(v);
 $('speed').disabled=['recorded','off'].includes(v);
 sayText('voiceName',v==='recorded'?'Original · Female':v==='off'?'Text only':v==='device'?'Tanglish · Device':'Tanglish · '+v.slice(0,18));
 sayText('support',v==='recorded'?'Original formal Tamil recording. Pick a Tamil device voice for Tanglish.':!voices.length?'No Tamil voice detected. Choose the recorded voice or install a Tamil voice on your device and reopen Chrome.':'Select a female voice if offered. Try “Same voice” if the switch sounds abrupt.');
 sayText('sample','');if(task!==undefined)show(task)
}
function speak(key){
 halt();let id=token,voice=$('voices').value;
 if(voice==='off'){
   handsFree(false);
   if(!live&&form)sayText('status',form.survey_result);
   if(key==='sample')notice('Select a voice under Voice settings to hear the sample.');
   return
 }
 if(key!=='clarify')notice('');
 let t=typeof key==='number'?config.questions[key]:config[key];
 const after=()=>{if(id!==token)return;halt();let endToken=token;
 if(!live&&form)sayText('status',form.survey_result);
 if(live&&hands&&!$('prefs').open)setTimeout(()=>{if(endToken===token&&hands&&live&&!document.hidden)mic()},450)};
 const fail=()=>{if(id===token){halt();handsFree(false);notice('Check your Tamil voice under Voice settings. You can also use the earlier recording or type answers.')}};
 $('waves').parentNode.classList.add('playing');sayText('status','Assistant speaking');
 timeout=setTimeout(fail,45000);
 if(voice==='recorded'&&key==='sample')key=1;
 if(voice==='recorded'){
 audio=new Audio('audio/'+key+'.mp3');audio.onended=after;audio.onerror=fail;audio.play().catch(fail);return}
 if(!synth)return fail();
 let queue=$('english').value==='same'?[{text:t,en:false}]:segment(t);
 function play(){
 if(id!==token)return;if(!queue.length)return after();let x=queue.shift();
 let u=utter=new SpeechSynthesisUtterance(x.text);let found=x.en?eng.find(v=>v.name===$('english').value):voices.find(v=>v.name===voice);
 u.lang=found?.lang||(x.en?'en-IN':'ta-IN');if(found)u.voice=found;u.rate=Number($('speed').value);u.onend=play;u.onerror=fail;
 try{synth.resume();synth.speak(u)}catch{fail()}
 }
 play()
}
function show(key){
task=key;$('choices').replaceChildren();let numbered=typeof key==='number';let recorded=$('voices').value==='recorded';sayText('prompt',numbered?(recorded?config.formal[key]:config.questions[key]):(recorded?config.formalEnding[key]:config[key]));sayText('latin',numbered&&!recorded?config.tanglish[key]:'');sayText('topic',numbered?'Q'+config.nums[key]+' · '+config.labels[key]:'Call closed');
let step=numbered?Number(config.nums[key][0]):0;sayText('step',step?step+' of 8':'Ended');
[...$('steps').children].forEach((li,i)=>li.className=i+1===step?'active':visited.has(i+1)?'passed':'');
$('skip').disabled=pos===0;sayText('replay',key===0?'Play greeting':'Replay');
if(numbered)for(let opt of choices[pos]){let b=node('button',opt,$('choices'));b.type='button';b.onclick=()=>answer(opt)}
$('answer').value='';notice('')}

// Pages projects share an origin. Scope each record to this demo and keep
// separate keys so simultaneous tests in two tabs cannot overwrite each other.
const prefix='kubera-honda:demo:v1:';
const unsaved=new Map();
function storageStatus(message,warning=false){
 sayText('sync',message);
 $('sync').parentElement.classList.toggle('warn',warning);
}
function loadResponses(){
 try{
  const saved=new Map(unsaved);
  for(const key of Object.keys(localStorage)){
   if(!key.startsWith(prefix))continue;
   const row=JSON.parse(localStorage.getItem(key));
   if(row && key===prefix+row.visit_id && row.channel==='Browser demo')saved.set(row.visit_id,row);
  }
  historyList=Array.from(saved.values()).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  storageStatus('Demo ready · Responses stay in this browser');
 }catch{
  storageStatus('Browser storage unavailable. Export your results before closing this tab.',true);
 }
 if(unsaved.size)storageStatus('Some responses are only in this tab. Export them before closing it.',true);
 sayText('count',historyList.length);
 results();
}
function save(){
 historyList.unshift(form);
 try{
  localStorage.setItem(prefix+form.visit_id,JSON.stringify(form));
  storageStatus('Test saved in this browser');
 }catch{
  unsaved.set(form.visit_id,form);
 }
 if(unsaved.size)storageStatus('Some responses are only in this tab. Export them before closing it.',true);
 sayText('count',historyList.length);
 results();
}
function clearResponses(){
 try{
  for(const row of historyList){
   if(!unsaved.delete(row.visit_id))localStorage.removeItem(prefix+row.visit_id);
  }
  historyList=[];
  loadResponses();
 }catch{
  loadResponses();
  storageStatus('Could not clear every response. Check your browser storage settings.',true);
 }
}
function finish(result,key='bye',play=true){if(!live)return;live=false;handsFree(false);$('desk').classList.remove('calling');halt();form.survey_result=result;$('startbar').hidden=false;$('reply').hidden=true;sayText('begin','Tap or type');sayText('status',result);show(key);save();if(play)speak(key);else sayText('status',result)}
function begin(auto=false){if(auto&&!Rec){notice('Microphone recognition unavailable. Open in Chrome or try Tap or type.');return}if(auto&&$('voices').value==='off'){notice('Choose a voice under Voice settings.');return}handsFree(auto);live=true;$('lastHeard').hidden=true;$('desk').classList.add('calling');window.scrollTo(0,0);started=Date.now();sayText('time','00:00');pos=0;retry=false;visited.clear();form={visit_id:'TEST-'+crypto.randomUUID(),date:new Date().toISOString(),channel:'Browser demo',...Object.fromEntries(config.keys.map(k=>[k,null])),survey_result:null,opt_out:'No',other_notes:''};$('startbar').hidden=true;$('reply').hidden=false;show(0);speak(0)}
function answer(text,skip=false){
if(!live||(!skip&&!text.trim()))return;if(text.length>2000){handsFree(false);notice('Please shorten your reply.');return}halt();let t=clean(text);
if(/do not call|don't call|dont call|never call|மீண்டும் அழைக்க வேண்டாம்|அழைக்காத|call panna vendam|இனி அழைக்க|தொடர்பு கொள்ள வேண்டாம்|கால் பண்ணாத|unsubscribe|^stop$/.test(t)){form.opt_out='Yes';return finish(pos?'Partial':'Declined', 'bye',false)}
if(/wrong number|தவறான எண்/.test(t))return finish('Wrong number');
if(/^(human|manager|agent|மனிதர்|மேனேஜர்)$/.test(t)){form.other_notes='Staff help requested';return finish('Partial','human')}
if(/^(busy|end call|நிறுத்து|வேண்டாம் இப்போது|இப்போது முடியாது|வேணாம்|போதும்|இப்போ பேச முடியாது|call cut)$/.test(t))return finish(pos?'Partial':'Declined');
skip=skip||/^(skip|ஸ்கிப்|தவிர்க்கவும்|அடுத்த கேள்வி)$/.test(t);if(skip&&pos===0)return finish('Declined');let val=skip?null:parseAnswer(pos,text);
if(!skip&&val===null){
if(pos===10&&retry){handsFree(false);notice('Choose a number from 1 to 10, or tap Skip question.');return}
else{retry=true;notice(pos===10?'Enter a whole number from 1 to 10 or skip.':'Choose the closest answer below. Nothing has been assumed.');if(pos===10&&$('voices').value!=='off')speak('clarify');else if(hands){handsFree(false);notice('Unclear answer. Tap a choice, or enable hands-free to repeat the question.')}return}}
form[config.keys[pos]]=val;
if(pos===0&&val!=='Yes')return finish('Declined');
visited.add(Number(config.nums[pos][0]));pos=next(pos,val);retry=false;
if(pos===12)return finish('Completed','close');
show(pos);speak(pos)}
function results(){let out=$('results');out.replaceChildren();$('clear').hidden=$('export').disabled=!historyList.length;if(!historyList.length)node('p','No responses yet. Complete a voice test to see the answers here.',out);
for(let r of historyList){let d=node('details','',out);node('summary',new Date(r.date).toLocaleString('en-IN')+' · '+r.survey_result+' · '+(r.q2_honda_model||'Model unknown')+' · '+(r.q7_rating||'–')+'/10',d);for(let [i,k] of config.keys.entries()){let p=node('p','',d);node('b',config.labels[i],p);p.append(r[k]??'—')}node('p','Opt-out: '+r.opt_out+' '+r.other_notes,d)}}
function mic(){
 if(rec){rec.stop();return}
 halt();if(!Rec)return notice('Speech recognition unavailable. Type or tap an answer.');
 let id=token,heard='',err='';rec=new Rec();rec.lang=$('language').value;rec.interimResults=false;rec.continuous=false;
 rec.onresult=e=>{if(id!==token)return;heard=e.results[0][0].transcript.trim();$('answer').value=heard;if(!hands)notice('Check the transcription, then press Send.')};
 rec.onerror=e=>{err=e.error};
 rec.onend=()=>{if(id!==token)return;rec=null;sayText('mic','Mic');sayText('status','Your turn');
 if(heard&&hands){$('lastHeard').hidden=false;sayText('lastHeard','You said “'+heard+'”');answer(heard);return}
 if(!heard){handsFree(false);notice(err==='not-allowed'?'Allow the microphone in Chrome site settings. Then tap Enable hands-free.':'No clear reply heard. Tap Mic to try again or choose an answer.')}};
 sayText('mic','Stop');sayText('status','Listening…');notice('');
 try{rec.start()}catch{halt();handsFree(false);notice('Microphone unavailable. Check Chrome site permissions.')}
}
async function init(){
config=await (await fetch('survey.json')).json();
for(let i=0;i<125;i++){let x=i/124,h=4+(Math.sin(x*16)**2*.6+.4)*Math.sin(x*3.14159)**1.2*(35+55*Math.sin(i*18.5)**2);let el=document.createElementNS('http://www.w3.org/2000/svg','rect');for(let [k,v] of Object.entries({x:x*636,y:51-h/2,width:3.1,height:h,rx:2,fill:i%4===0?'#ffb1af':'#ff5c71'}))el.setAttribute(k,v);el.style.animationDelay=(-x*4)+'s';$('waves').append(el)}
labels.forEach((t,i)=>{let li=node('li','',$('steps'));node('span',i+1,li);li.append(t)});
config.questions.forEach((t,i)=>{let a=node('article','',$('lines'));node('b','Q'+config.nums[i]+' · '+config.labels[i],a);node('p',t,a).lang='ta';node('p',config.tanglish[i],a);let d=node('details','',a);node('summary','Original Tamil',d);node('p',config.formal[i],d).lang='ta'});node('p',config.close,$('lines')).lang='ta';
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{handsFree(false);halt();document.querySelectorAll('nav button').forEach(c=>c.classList.toggle('selected',b===c));document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==b.dataset.page);results()});
$('settings').onclick=()=>{handsFree(false);halt();$('prefs').showModal()};$('preview').onclick=()=>speak('sample');$('done').onclick=()=>$('prefs').close();$('prefs').onclose=halt;$('voices').onchange=$('english').onchange=()=>{chosen=true;halt();voiceLabel()};
$('begin').onclick=()=>begin(false);$('talk').onclick=()=>begin(true);$('trial').onclick=()=>{if($('voices').value==='recorded'){notice('Select Device Tamil in Voice settings for the Tanglish sample.');return}speak('sample')};
$('auto').onclick=()=>{halt();handsFree(!hands);if(hands)speak(task)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){handsFree(false);halt()}});
$('replay').onclick=()=>speak(task);$('mic').onclick=mic;$('reply').onsubmit=e=>{e.preventDefault();answer($('answer').value)};$('end').onclick=()=>finish('Partial','bye',false);$('skip').onclick=()=>answer('',true);
$('export').onclick=()=>exportBook(historyList);$('clear').onclick=()=>{if(confirm('Delete the displayed demo responses from this browser?'))clearResponses()};
$('reload').onclick=loadResponses;
loadResponses();
$('begin').disabled=$('talk').disabled=false;
sayText('count',historyList.length);show(0);refresh();if(synth)synth.onvoiceschanged=refresh;
setInterval(()=>{if(live)sayText('time',new Date(Date.now()-started).toISOString().slice(14,19))},1000);

}
if(typeof document!=='undefined')init().catch(()=>notice('Unable to load the script. Please reload this page.'));
if(typeof module!=='undefined')module.exports={next,parseAnswer,segment};
