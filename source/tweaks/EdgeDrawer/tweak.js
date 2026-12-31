// Only position existing MilkyWay windows. Never retain native views between ticks.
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
    function update(reset) {
        var windows = views("MWWindowView");
        if (!windows || typeof windows.length !== "number" || windows.length > 16) return;
        var next = [], rows = [], left = !!pref("left");
        var now=Date.now(), auto=!!pref("autoNub");
        var delay=Number(pref("autoNub-time"));
        delay=1000*(isFinite(delay) && delay>=1 ? clamp(Math.round(delay),1,30) : 5);
        for (var i=0; i<windows.length; i++) {
            var v=windows[i], parent=v.superview();
            if (!parent) continue;
            var f=v.frame(), b=parent.bounds(), p=v.prevFrame();
            if (!rect(f) || !rect(b) || !rect(p) || b[2]<200 || b[3]<180) continue;
            var open=v.isOpen();
            if (open !== true && open !== false && open !== 1 && open !== 0) continue;
            var old=slots.find(function(s) {
                return near(s.x,f[0]) && near(s.y,f[1]) &&
                    p.every(function(n,j){return near(n,s.saved[j]);});
            });
            if (open || reset) {
                if (old) {
                    move(v,f,clamp(p[0],b[0],b[0]+b[2]-f[2]),
                        clamp(p[1],b[1],b[1]+b[3]-f[3]));
                    log("[EdgeDrawer] restored");
                }
                continue;
            }
            if (!near(f[2],100) || f[3]>64 || p[3]<=f[3]) continue;
            rows.push({view:v,frame:f,saved:p,bounds:b,old:old});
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
            next.push({auto:auto,since:since,left:left,width:b[2],height:b[3],x:x,y:y,h:f[3],saved:row.saved.slice()});
        });
        slots=next;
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
            slots=[]; return;
        }
        failed=false;
        stop=every(0.4,tick);
        log("[EdgeDrawer] Alpha 2 active");
    }
    onSwitch(enable);
    enable(true);
}());
