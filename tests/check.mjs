import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const manifest = JSON.parse(readFileSync(new URL("../docs/repo.json", import.meta.url), "utf8"));
const js = manifest.packages.find(p=>p.id==="dev.edgedrawer.compat").script;
function run({available = true, queryFails = false} = {}) {
    const logs = [], timers = [];
    let onSwitch;
    vm.runInNewContext(js, {
        cls: () => available ? {} : null,
        views: () => {
            if (queryFails) throw new Error("unsupported");
            return [{}, {}];
        },
        log: s => logs.push(s),
        onSwitch: fn => {onSwitch = fn},
        after: (delay, fn) => timers.push({delay, fn})
    });
    return {logs, timers, onSwitch};
}
const a = run();
assert(a.logs.some(s => s.includes("MWWindowView: class available; views=2")));
assert.equal(a.timers.length, 2);
const before = a.logs.length;
a.onSwitch(false);
a.timers.forEach(x => x.fn());
assert.equal(a.logs.length, before);
a.onSwitch(true);
assert(a.logs.some(s => s.includes("enabled")));
assert(run({available:false}).logs.some(s => s.includes("class unavailable")));
assert(run({queryFails:true}).logs.some(s => s.includes("view query unavailable")));
assert.equal(manifest.packages.length, 2);
console.log("PASS: supported, class absent, query failure, disable, re-enable, manifest validation");
