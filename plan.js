var PLAN={
sun:{label:"Push",ex:[
{k:"bench",bar:14,name:"Bench press (guided barbell)",sets:4,tgt:"4 x 5-8 @ 114 (50 per side, bar is 14)",last:"114x6, 114x6, 114x6, 104x6 (Dec 6)",alt:{k:"flatdb",name:"Flat DB press (swap)",tgt:"4 x 6-8 @ 50 each"}},
{k:"incdb",name:"Incline dumbbell press",sets:3,tgt:"3 x 8-10 @ 45 each",last:"45x7, 45x6, 45x7 (Dec 6)"},
{k:"ohp",name:"Dumbbell overhead press",sets:3,tgt:"3 x 6-8 @ 25 each (30 once you get 8, 8, 8)",last:"25x7, 25x8, 25x8 (Dec 6)"},
{k:"fly",name:"Cable chest fly",sets:3,tgt:"3 x 10-12 @ 50 per side (55 once you get 12, 12, 12)",last:"50x9, 50x10, 50x10 (Dec 6)"},
{k:"lat",name:"Cable lateral raise",sets:3,tgt:"3 x 10-12 @ 30",last:"25x12, 30x10, 30x10 (Dec 6)",alt:{k:"dblat",name:"Dumbbell lateral raise (swap)",tgt:"3 x 12-15 @ 15 each"}},
{k:"tri",name:"Overhead tricep extension",sets:3,tgt:"3 x 10-12 @ 50 (55 once you get 12, 12, 12)",last:"50x8, 50x10, 50x8 (Dec 6)"}]},
mon:{label:"Pull",ex:[
{k:"row1",name:"One-arm dumbbell row",sets:4,tgt:"4 x 8-10 each @ 40 (first time: find RPE 7)",last:"No history yet"},
{k:"pull",name:"Wide-grip lat pulldown",sets:3,tgt:"3 x 8-12 @ 100 (find RPE 7 on set 1, add weight when you hit 12, 12, 12)",last:"No history yet"},
{k:"sap",name:"Straight-arm cable pulldown",sets:3,tgt:"3 x 10-12 @ 90 (check this station)",last:"70x10, 90x11, 100x4 (Nov 14)"},
{k:"incrow",name:"Incline dumbbell row",sets:3,tgt:"3 x 8-10 each @ 35",last:"No history yet"},
{k:"face",name:"Rope face pull",sets:3,tgt:"3 x 12-15 @ 30 to 40",last:"No history yet"},
{k:"bay",name:"Bayesian curl",sets:3,tgt:"3 x 10-12 @ 15 (picture shows a standing cable curl)",last:"No history yet"}]},
wed:{label:"Upper Heavy",ex:[
{k:"incb",bar:14,name:"Incline bench press (guided barbell)",sets:4,tgt:"4 x 6-8 @ 94-104 (use 114 as a guide for bench, incline runs lower)",last:"84x8, 94x7 (Oct 20)",alt:{k:"incdb",name:"Incline DB press (swap)",tgt:"4 x 6-8 @ 50 each"}},
{k:"hrow",name:"Heavy one-arm dumbbell row",sets:3,tgt:"3 x 6-8 each @ 45",last:"No history yet"},
{k:"flatdb",name:"Flat dumbbell press",sets:3,tgt:"3 x 8-10 each @ 50",last:"No history yet"},
{k:"sap",name:"Straight-arm cable pulldown",sets:3,tgt:"3 x 10-12 @ 90 (check this station)",last:"70x10, 90x11, 100x4 (Nov 14)"},
{k:"face",name:"Rope face pull",sets:2,tgt:"2 x 12-15 @ 30 to 40",last:"No history yet"},
{k:"crunch",name:"Cable crunch",sets:3,tgt:"3 x 10-15 @ RPE 8 (log the weight)",last:"Weight not logged"}]},
thu:{label:"Shoulders Arms",ex:[
{k:"sohp",name:"Dumbbell overhead press (seated)",sets:3,tgt:"3 x 8-10 each @ 25 (30 once you get 8, 8, 8)",last:"25x7, 25x8, 25x8 (Dec 6)"},
{k:"lat",name:"Cable lateral raise",sets:4,tgt:"4 x 12-15 @ 30",last:"25x12, 30x10, 30x10 (Dec 6)",alt:{k:"dblat",name:"Dumbbell lateral raise (swap)",tgt:"4 x 12-15 @ 15 each"}},
{k:"rear",name:"Rear-delt fly",sets:3,tgt:"3 x 12-15 @ RPE 8",last:"No history yet"},
{k:"curl",name:"Cable curl",sets:3,tgt:"3 x 10-12 @ 20",last:"No history yet"},
{k:"ham",name:"Hammer curl",sets:2,tgt:"2 x 10-12 @ RPE 8",last:"No history yet"},
{k:"tri",name:"Overhead tricep extension",sets:3,tgt:"3 x 10-12 @ 50",last:"50x8, 50x10, 50x8 (Dec 6)"},
{k:"kick",name:"Tricep kickback",sets:2,tgt:"2 x 10-12 @ 15",last:"10x10, 10x10, 15x10 (Nov 13)"}]}
};

/* Which plan runs on which date. Plan keys keep their old names (sun=Push, mon=Pull, wed=Upper heavy, thu=Shoulders and arms) so history stays valid.
   Dec 6 and 7 were done on the old schedule; from Thu Dec 10 the week is Mon Push, Tue Pull, Wed run, Thu Upper heavy, Fri Shoulders and arms. */
var Sched=(function(){
 var NAMES=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],NEW={1:"sun",2:"mon",4:"wed",5:"thu"};
 function dow(s){var q=s.split("-");return new Date(+q[0],+q[1]-1,+q[2]).getDay()}
 function planFor(s){if(s<"2026-12-06")return null;if(s==="2026-12-06")return"sun";if(s==="2026-12-07")return"mon";if(s<"2026-12-10")return null;return NEW[dow(s)]||null}
 function isRun(s){return s>="2026-12-10"&&dow(s)===3}
 function restText(s){return NAMES[dow(s)]+(isRun(s)?": easy run, 20-30 minutes. No lifting today.":": rest day. An easy walk is fine.")}
 return{planFor:planFor,isRun:isRun,restText:restText,dayName:function(s){return NAMES[dow(s)]}};
})();
