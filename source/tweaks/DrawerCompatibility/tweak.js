/* Edge Drawer Lab 0.1.0 — read-only compatibility check.
 * No hooks, no view writes, no app information, no persistent changes. */
(function () {
    var active = true;
    var classes = ["MWWindowView", "MWPassthroughWindow"];
    function scan(stage) {
        if (!active) return;
        log("[EdgeDrawer] " + stage + " (read-only)");
        classes.forEach(function (name) {
            try {
                if (!cls(name)) {
                    log("[EdgeDrawer] " + name + ": class unavailable");
                    return;
                }
                var list = views(name);
                var count = list && typeof list.length === "number" ? list.length : "unknown";
                log("[EdgeDrawer] " + name + ": class available; views=" + count);
            } catch (error) {
                log("[EdgeDrawer] " + name + ": view query unavailable");
            }
        });
    }
    onSwitch(function (enabled) {
        active = !!enabled;
        if (active) scan("enabled");
    });
    scan("initial");
    after(8, function () { scan("8 seconds"); });
    after(20, function () { scan("20 seconds"); });
}());
