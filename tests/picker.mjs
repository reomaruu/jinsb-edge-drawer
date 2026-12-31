import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeTab} from './window-fixture.mjs';
const pkg=JSON.parse(readFileSync('docs/repo.json')).packages.find(p=>p.id==='dev.edgedrawer.alpha');
for(const left of [true,false]) for(const mode of ['open','cancel','removed','outside','disable','change','short','self','rotate','off','side']){
 const opts=Object.fromEntries(pkg.prefs.map(p=>[p.key,p.default]));
 Object.assign(opts,{left,marks:'LINE=💬,Discord=🎧,invalid,broken=abcdefghij',markOnly:true,favorites:'LINE,Discord'});
 let now=0,tick,toggle,logs=[],area=()=>[0,0,390,844];
 const a=makeTab(2,'LINE',area),b=makeTab(3,'Discord',area),c=makeTab(4,'Notes',area);
 const all=[a,b,c];
 vm.runInNewContext(pkg.script,{Date:{now:()=>now},views:()=>all,pref:k=>opts[k],log:l=>logs.push(l),every:(s,f)=>{tick=f;return ()=>{}},onSwitch:f=>toggle=f});
 tick();assert.equal(a.name,'💬');assert.equal(b.name,'🎧');
 const sign=left?1:-1;const x=a.f[0],y=a.f[1];
 a.held=true;a.f[0]+=sign*68;tick();now=250;tick();
 assert(!b.name.includes('▶'));
 if(mode==='short'){a.held=false;tick();assert(a.isOpen());assert.equal(a.name,'LINE');continue;}
 now=500;tick();assert(a.name.includes('▶'));
 if(mode!=='self')a.f[1]=b.f[1];
 now=750;tick();
 if(mode!=='self')assert(b.name.includes('▶'));
 if(mode==='rotate') {for (const w of all) w.superview=()=>({bounds:()=>[0,0,844,390]});}
 if(mode==='side')opts.left=!left;
 if(mode==='off')opts.picker=false;
 if(mode==='cancel')a.f[0]=x;
 if(mode==='outside')a.f[1]=y+400;
 if(mode==='removed')all.splice(1,1);
 if(mode==='change')a.f[1]=c.f[1];
 if(mode==='disable'){toggle(false);assert.equal(a.name,'LINE');assert.equal(b.name,'Discord');continue;}
 a.held=false;now=1000;tick();tick();
 assert.equal(a.isOpen(),mode==='self',mode);
 assert.equal(b.isOpen(),mode==='open',mode);
 assert(!c.isOpen());assert(!logs.some(l=>l.includes('paused')));
 if(mode==='open'){assert.equal(b.name,'Discord');assert.deepEqual(b.f,b.p);}
 toggle(false);assert.equal(a.name,'LINE');
}
console.log('PASS: left/right, marks, hold and select, cancel, disappearing target, release outside, disable, changed selection, short drag, self');
