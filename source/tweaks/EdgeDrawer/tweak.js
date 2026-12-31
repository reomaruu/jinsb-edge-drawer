// Use only MilkyWay layout and its existing minimize button. Never retain native views between ticks.
(function () {
    var stop = null, slots = [], failed = false;
    function rect(r) {
        return r && r.length === 4 && [0,1,2,3].every(function(i) {
            return typeof r[i] === "number" && isFinite(r[i]);
        }) && r[2] > 0 && r[3] > 0;
    }
    function near(a,b) { return Math.abs(a-b) < 1; }
    function clamp(x,lo,hi) { return Math.max(lo,Math.min(x,hi)); }
    function move(v,f,x,y) {
        if (!near(f[0],x) || !near(f[1],y))
            v.setFrame_([x,y,f[2],f[3]]);
    }
    var history = Object.create(null), warned=false;
    function tracking(v) {
        var bar=v.titleBar(), gs=bar && bar.gestureRecognizers();
        if (!gs || !gs.length) return null;
        for (var j=0;j<gs.length;j++) {
            var state=gs[j].state();
            if (state===1 || state===2) return true;
        }
        return false;
    }
    function toggleTab(v,open) {
        var button=v.minButton();
        if (!button || !button.isEnabled()) return false;
        button.sendActionsForControlEvents_(64);
        return !!v.isOpen()!==open;
    }
    function restored(v,f,b,p) {
        var x=clamp(p[0],b[0],b[0]+b[2]-f[2]);
        var y=clamp(p[1],b[1],b[1]+b[3]-f[3]);
        move(v,f,x,y);
        return [x,y,f[2],f[3]];
    }
    // Store plain values only, and only for windows still present.
    var revealUntil=0;
    var labels=Object.create(null), recent=Object.create(null), seq=0, active=null;
    function title(v,key,restore) {
        if (key===null) return "";
        try {
            var label=v.titleLabel(), value=label.text(), record=labels[key];
            if (typeof value!=="string") return "";
            if (record && (restore || value!==record.short)) {
                if (record.align!==undefined) label.setTextAlignment_(record.align);
            }
            if (record && value===record.short) {
                if (restore) { label.setText_(record.name); delete labels[key]; }
                return record.name;
            }
            delete labels[key];
            return value;
        } catch (_) { return ""; }
    }
    function caption(row,compact,left) {
        if (!row.name || row.key===null) return;
        if (!compact) {if (labels[row.key]) title(row.view,row.key,true); return;}
        var short=Array.from(row.name.trim()).slice(0,2).join("");
        if (!short) return;
        var record=labels[row.key];
        if (record && record.short===short && record.left===left) return;
        try {
            var label=row.view.titleLabel();
            var align=record ? record.align : label.textAlignment();
            if (typeof align!=="number") return;
            labels[row.key]={name:row.name,short:short,left:left,align:align};
            label.setText_(short);
            label.setTextAlignment_(left ? 2 : 0);
        } catch (_) {}
    }
    function number(key,min,max,def) {
        var raw=pref(key);
        return typeof raw==="number" && isFinite(raw) ? clamp(raw,min,max) : def;
    }
    function update(reset) {
        var windows = views("MWWindowView");
        if (!windows || typeof windows.length !== "number" || windows.length > 16) return;
        var rail=!reset && !!pref("rail"), single=rail && !!pref("single");
        var openRows=[], selected=null, seen=Object.create(null);
        var priority=String(pref("favorites")||"").slice(0,500).toLowerCase().split(/[,、，]/).map(function(n){return n.trim();}).filter(Boolean);
        var next = [], rows = [], left = !!pref("left");
        var now=Date.now(), auto=!!pref("autoNub");
        var delay=Number(pref("autoNub-time"));
        delay=1000*(isFinite(delay) && delay>=1 ? clamp(Math.round(delay),1,30) : 5);
        var drag=!reset && !!pref("drag"), fresh=Object.create(null);
        var threshold=clamp(Number(pref("distance"))||40,24,80);
        for (var i=0; i<windows.length; i++) {
            var v=windows[i], parent=v.superview();
            if (!parent) continue;
            var f=v.frame(), b=parent.bounds(), p=v.prevFrame();
            if (!rect(f) || !rect(b) || b[2]<200 || b[3]<180) continue;
            var open=v.isOpen();
            if (open !== true && open !== false && open !== 1 && open !== 0) continue;
            open=!!open;
            if (!open && !rect(p)) continue;
            var key=null, last=null;
            if (drag || reset || rail || active!==null || Object.keys(labels).length) {
                try {
                    var id=v.hash();
                    if (typeof id==="number" && isFinite(id)) key=String(id);
                } catch (_) {}
                if (key===null && !warned && drag) {
                    warned=true;
                    log("[EdgeDrawer] window ID unavailable; use tap");
                }
                last=key!==null && history[key];
                if (last && (last.width!==b[2] || last.height!==b[3] || last.left!==left)) last=null;
            }
            if (key!==null) seen[key]=true;
            var suspend=!!pref("landscape") && b[2]>b[3];
            function remember(frame,isOpen) {
                if (key!==null) fresh[key]={f:frame.slice(),open:isOpen,width:b[2],height:b[3],left:left};
            }
            var old=slots.find(function(s) {
                return rect(p) && (key===null || s.key===null || s.key===key) && near(s.x,f[0]) && near(s.y,f[1]) &&
                    p.every(function(n,j){return near(n,s.saved[j]);});
            });
            if (!suspend && drag && last && last.open===open && !old &&
                near(f[2],last.f[2]) && near(f[3],last.f[3])) {
                var dx=(f[0]-last.f[0])*(left ? -1 : 1), dy=f[1]-last.f[1];
                var edge=left ? b[0]-f[0] : f[0]+f[2]-b[0]-b[2];
                if (Math.abs(dx)>0.9 || Math.abs(dy)>0.9) {
                    try {
                        var held=tracking(v);
                        if (held===null && !warned) {
                            warned=true;
                            log("[EdgeDrawer] gestures unavailable; use tap");
                        }
                        if (held===true) {
                            fresh[key]=last;
                            slots.forEach(function(s){if(s.key===key)next.push(s);});
                            continue;
                        }
                        if (rail && held===false && !open && Math.abs(dy)>=32 && Math.abs(dy)>Math.abs(dx)) {
                            old=slots.find(function(s){return s.key===key;});
                            revealUntil=now+1000*number("revealTime",2,10,4);
                            log("[EdgeDrawer] names revealed");
                        }
                        var inward=!open && -dx>=threshold;
                        var outward=open && dx>=24 && edge>=-6;
                        if (held===false && (inward || outward) && Math.abs(dx)>Math.abs(dy)) {
                            if (outward) move(v,f,last.f[0],last.f[1]);
                            if (!toggleTab(v,open)) {
                                if (!warned) log("[EdgeDrawer] toggle unavailable; use tap");
                                warned=true;
                                f=v.frame();
                            } else {
                                f=v.frame(); p=v.prevFrame();
                                if (!rect(f) || !rect(p)) continue;
                                open=!open;
                                if (open) f=restored(v,f,b,p);
                                log(open ? "[EdgeDrawer] pull open" : "[EdgeDrawer] drag dock");
                            }
                        }
                    } catch (_) {
                        if (!warned) log("[EdgeDrawer] drag unavailable; use tap");
                        warned=true;
                    }
                }
            }
            if (open || reset || suspend) {
                if (key!==null && labels[key]) title(v,key,true);
                if (open && !reset && !suspend && key!==null) {
                    if (old || (last && !last.open)) {
                        selected=key;
                        recent[key]=++seq;
                    }
                    openRows.push({view:v,key:key});
                }
                if (old) {
                    f=restored(v,f,b,p);
                    log("[EdgeDrawer] restored");
                }
                remember(f,open);
                continue;
            }
            if (!near(f[2],100) || f[3]>64 || p[3]<=f[3]) continue;
            if (key!==null && !recent[key]) recent[key]=++seq;
            var name=rail || labels[key] ? title(v,key,!rail) : "";
            var rank=priority.indexOf(name.trim().toLowerCase());
            rows.push({name:name,rank:rank<0 ? Infinity : rank,key:key,view:v,frame:f,saved:p,bounds:b,old:old});
        }
        if (single && selected!==null && active!==null && active!==selected) {
            var previous=openRows.find(function(r){return r.key===active;});
            if (previous) {
                try {
                    if (tracking(previous.view)===false && toggleTab(previous.view,true))
                        log("[EdgeDrawer] switched");
                } catch (_) {log("[EdgeDrawer] previous window left open");}
            }
        }
        if (selected!==null) {active=selected;revealUntil=0;}
        if (!rail || !rows.length) revealUntil=0;
        var reveal=rail && now<revealUntil;
        if (!single || !seen[active]) active=null;
        [recent,labels].forEach(function(map){
            Object.keys(map).forEach(function(k){if(!seen[k])delete map[k];});
        });
        var grouped=rail && rows.length>0 && next.length===0;
        var gap=number("spacing",8,32,16), cursor=0;
        var count=number("recentAppsCount",1,10,5);
        if (grouped) {
            var area=rows[0].bounds;
            var sum=rows.reduce(function(n,r){return n+r.frame[3];},0);
            var space=area[3]-104-sum;
            if (rows.length>1) gap=Math.min(gap, Math.floor(space/(rows.length-1)));
            grouped=space>=0 && gap>=4;
            cursor=area[1]+60+Math.floor((space-gap*(rows.length-1))*number("anchor",0,100,50)/100);
        }
        rows.sort(function(a,b){
            if(grouped) return (a.rank-b.rank) || ((recent[b.key]||0)-(recent[a.key]||0));
            return (a.old ? a.old.y : Infinity)-(b.old ? b.old.y : Infinity);
        });
        rows.forEach(function(row,index){
            var b=row.bounds, f=row.frame;
            var since=now;
            if (auto && row.old && row.old.auto && row.old.left===left &&
                row.old.width===b[2] && row.old.height===b[3])
                since=Math.min(row.old.since,now);
            // Leave at least 52 points of the native button accessible.
            var inset=!reveal && auto && now-since>=delay ? Math.max(0,f[2]-52) : 0;
            var x=left ? b[0]-inset : b[0]+b[2]-f[2]+inset;
            var top=b[1]+60, bottom=b[1]+b[3]-44-f[3];
            var y=clamp(row.old ? row.old.y : f[1],top,bottom);
            if (grouped) { y=cursor; cursor+=f[3]+gap; }
            caption(row,rail && !reveal && (!!pref("hideLabels") || index>=count || inset>0),left && inset>0);
            function free(t) {
                return t<=bottom && !next.some(function(s){return t<s.y+s.h+8 && t+f[3]+8>s.y;});
            }
            if (!grouped && !free(y)) {
                for (y=top; y<=bottom && !free(y); y+=f[3]+8) {}
                if (y>bottom) return;
            }
            move(row.view,f,x,y);
            if (!row.old) log("[EdgeDrawer] docked");
            if (row.key!==null) fresh[row.key]={f:[x,y,f[2],f[3]],open:false,width:b[2],height:b[3],left:left};
            next.push({key:row.key,auto:auto,since:since,left:left,width:b[2],height:b[3],x:x,y:y,h:f[3],saved:row.saved.slice()});
        });
        slots=next; history=fresh;
    }
    function tick() {
        if (failed) return;
        try { update(false); }
        catch (_) {
            failed=true;
            try {update(true);} catch (_) {}
            if (stop) {stop(); stop=null;}
            log("[EdgeDrawer] layout unavailable; paused");
        }
    }
    function enable(on) {
        if (stop) {stop(); stop=null;}
        if (!on) {
            try { update(true); } catch (_) {log("[EdgeDrawer] reset unavailable");}
            slots=[]; revealUntil=0; history=Object.create(null); recent=Object.create(null); labels=Object.create(null); active=null; return;
        }
        failed=false; warned=false;
        stop=every(0.25,tick);
        log("[EdgeDrawer] Alpha 4 active");
    }
    onSwitch(enable);
    enable(true);
}());
