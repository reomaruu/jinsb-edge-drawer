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
    function update(reset) {
        var windows = views("MWWindowView");
        if (!windows || typeof windows.length !== "number" || windows.length > 16) return;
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
            if (drag || reset) {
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
            function remember(frame,isOpen) {
                if (key!==null) fresh[key]={f:frame.slice(),open:isOpen,width:b[2],height:b[3],left:left};
            }
            var old=slots.find(function(s) {
                return rect(p) && (key===null || s.key===null || s.key===key) && near(s.x,f[0]) && near(s.y,f[1]) &&
                    p.every(function(n,j){return near(n,s.saved[j]);});
            });
            if (drag && last && last.open===open && !old &&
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
            if (open || reset) {
                if (old) {
                    f=restored(v,f,b,p);
                    log("[EdgeDrawer] restored");
                }
                remember(f,open);
                continue;
            }
            if (!near(f[2],100) || f[3]>64 || p[3]<=f[3]) continue;
            rows.push({key:key,view:v,frame:f,saved:p,bounds:b,old:old});
        }
        // Keep occupied rows stable even if the frontmost window changes.
        rows.sort(function(a,b){return (a.old ? a.old.y : Infinity)-(b.old ? b.old.y : Infinity);});
        rows.forEach(function(row){
            var b=row.bounds, f=row.frame;
            var since=now;
            if (auto && row.old && row.old.auto && row.old.left===left &&
                row.old.width===b[2] && row.old.height===b[3])
                since=Math.min(row.old.since,now);
            // Leave at least 52 points of the native button accessible.
            var inset=auto && now-since>=delay ? Math.max(0,f[2]-52) : 0;
            var x=left ? b[0]-inset : b[0]+b[2]-f[2]+inset;
            var top=b[1]+60, bottom=b[1]+b[3]-44-f[3];
            var y=clamp(row.old ? row.old.y : f[1],top,bottom);
            function free(t) {
                return t<=bottom && !next.some(function(s){return t<s.y+s.h+8 && t+f[3]+8>s.y;});
            }
            if (!free(y)) {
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
            if (stop) {stop(); stop=null;}
            log("[EdgeDrawer] layout unavailable; paused");
        }
    }
    function enable(on) {
        if (stop) {stop(); stop=null;}
        if (!on) {
            try { update(true); } catch (_) {log("[EdgeDrawer] reset unavailable");}
            slots=[]; history=Object.create(null); return;
        }
        failed=false; warned=false;
        stop=every(0.25,tick);
        log("[EdgeDrawer] Alpha 3 active");
    }
    onSwitch(enable);
    enable(true);
}());
