// Authentic HexBrain Visualization Math & Canvas Engine

export const d = 2 * Math.PI;

export const GEOMETRY = {
  h: { R1: 285, R0: 400, DOT0: 410, PITCH: 3.6 },
  u: { R1: 1000, R0: 1100, DOT0: 1110, PITCH: 1.3, grow: 0.55, classGap: 64 },
  f: { R1: 700, R0: 800, DOT0: 810, PITCH: 3.6, grow: 0.55 }
};

let h = GEOMETRY.h;
let u = GEOMETRY.u;
let f = GEOMETRY.f;

export const MONTH_NAMES = [
  "No date", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
export const MONTH_SHORTS = [
  "n/d", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

let p = MONTH_NAMES;
let m = MONTH_SHORTS;

export const CVE_SEVERITY_LABELS = [
  "Active P2P lease (GPU / NVMe burst)",
  "Staged checkpoint ready for dispatch",
  "High-throughput work-stealing queue",
  "Standard distributed worker pool",
  "Background archival / low-priority batch"
];
let x = CVE_SEVERITY_LABELS;
let l = ["background", "standard", "elevated", "high-compute", "gpu-burst"];

export const EMPTY_FOCUS = { group: null, cls: null, weak: null, leaf: null, prog: null };
let g = EMPTY_FOCUS;

export const polarToCartesian = (r, theta) => [Math.cos(theta) * r, Math.sin(theta) * r];
let b = polarToCartesian;

export const normalizeAngle = (a, b) => {
  let diff = (a - b) % d;
  if (diff > Math.PI) diff -= d;
  if (diff < -Math.PI) diff += d;
  return diff;
};
let y = normalizeAngle;

function generateSunflower(size = 25000) {
  const ax = new Float32Array(size);
  const ay = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const dist = 9 + 4.6 * Math.sqrt(i + 0.5);
    ax[i] = Math.cos(2.39996323 * i) * dist;
    ay[i] = Math.sin(2.39996323 * i) * dist;
  }
  return { x: ax, y: ay };
}
let sunflowerCache = generateSunflower(25000);
export function ensureSunflower(count) {
  if (sunflowerCache.x.length >= count) return;
  sunflowerCache = generateSunflower(Math.max(count, 25000));
  k = sunflowerCache;
}
let j = ensureSunflower;
let k = sunflowerCache;
export const getLeafCountForHeight = (h) => 2 * Math.max(4, Math.min(13, Math.floor((h - 210) / 31)));

export const quadBezier = (pts, t) => {
  const inv = 1 - t;
  return [
    inv * inv * pts[0] + 2 * inv * t * pts[2] + t * t * pts[4],
    inv * inv * pts[1] + 2 * inv * t * pts[3] + t * t * pts[5]
  ];
};
let w = quadBezier;

export const cubicBezier = (pts, t) => {
  const inv = 1 - t;
  const c0 = inv * inv * inv;
  const c1 = 3 * inv * inv * t;
  const c2 = 3 * inv * t * t;
  const c3 = t * t * t;
  return [
    c0 * pts[0] + c1 * pts[2] + c2 * pts[4] + c3 * pts[6],
    c0 * pts[1] + c1 * pts[3] + c2 * pts[5] + c3 * pts[7]
  ];
};
let M = cubicBezier;

export const curveLength = (fn) => {
  let len = 0;
  let prev = fn(0);
  for (let s = 1; s <= 14; s++) {
    const curr = fn(s / 14);
    len += Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    prev = curr;
  }
  return len;
};
let $ = curveLength;

export function layoutDial(items, geo, dialKind, radiusFn, balance) {
  const { R0, R1, DOT0, PITCH } = geo;
  const midR = (R1 + R0) / 2;
  const grow = geo.grow ?? 0.8;
  const classGap = geo.classGap ?? 5;
  const allWeaks = items.flatMap(item => item.weaknesses);
  const perimeterDots = Math.floor((d * R0) / PITCH);
  const maxCap = Math.max(
    allWeaks.length,
    perimeterDots - items.length * classGap - 0.5 * allWeaks.length - allWeaks.reduce((acc, w) => acc + (w.gap || 0), 0)
  );

  const calcColumns = (scale) =>
    allWeaks.map(w =>
      Math.min(
        geo.compact
          ? Math.max(1, Math.min(w.sev.length, Math.ceil(1.5 * Math.sqrt(w.sev.length * (w.pk ?? 1) ** 2))))
          : Infinity,
        Math.max(1, Math.round(scale * Math.pow(w.sev.length * (w.pk ?? 1) ** 2, grow)))
      )
    );

  let low = 0;
  let high = 4;
  for (let step = 0; step < 40; step++) {
    const mid = (low + high) / 2;
    if (calcColumns(mid).reduce((a, b) => a + b, 0) > maxCap) {
      high = mid;
    } else {
      low = mid;
    }
  }

  const colsPerWeak = calcColumns(low);
  const weakColMap = new Map(allWeaks.map((w, idx) => [w, colsPerWeak[idx]]));
  const totalCols =
    [...weakColMap.values()].reduce((a, b) => a + b, 0) +
    0.5 * allWeaks.length +
    allWeaks.reduce((acc, w) => acc + (w.gap || 0), 0);
  const spareGap = items.length ? (perimeterDots - totalCols) / items.length : 0;
  const pitchAngle = PITCH / R0;

  const outClasses = [];
  const outWeaks = [];
  let rayOffset = 0;

  items.forEach((item, itemIdx) => {
    const clsNode = {
      k: "cls",
      id: item.id,
      name: item.name,
      count: item.count,
      bounty: item.bounty,
      tag:
        dialKind === "y" ? "Year" :
        dialKind === "c" ? "Batch" :
        dialKind === "p" ? "Letter" :
        dialKind === "s" ? "Node" :
        "C-" + String(itemIdx + 1).padStart(2, "0"),
      dial: dialKind,
      a: 0,
      span: 0,
      r: radiusFn(item.count),
      tip: 0,
      weaks: [],
      shared: new Map(),
      bz: 0
    };

    let weaksList = item.weaknesses;
    if (balance) {
      weaksList = [];
      [...item.weaknesses]
        .sort((a, b) => b.count - a.count)
        .forEach((w, idx) => (idx % 2 ? weaksList.unshift(w) : weaksList.push(w)));
    }

    const startRay = rayOffset;
    weaksList.forEach(w => {
      const colWidth = weakColMap.get(w);
      const pk = w.pk ?? 1;
      const cols = Math.max(1, Math.round(colWidth / pk));
      const nDots = w.sev.length;
      const rows = Math.max(1, Math.ceil(nDots / cols));
      const isFlat = nDots > 3000;
      rayOffset += w.gap || 0;

      const weakNode = {
        k: "weak",
        name: w.name,
        count: w.count,
        bounty: w.bounty,
        tag: "",
        cls: clsNode,
        band: w.band ?? 0,
        flat: isFlat,
        pk,
        plain: w.plain ?? (dialKind === "c" || dialKind === "y"),
        unit: w.unit,
        cid: w.cid,
        runs: w.runs,
        a: (rayOffset + colWidth / 2) * pitchAngle,
        cols,
        rows,
        tip: DOT0 + (rows - 0.5) * PITCH * pk,
        branch: [],
        blen: 0,
        discR: isFlat ? 0 : 14 + 4.6 * Math.sqrt(nDots),
        discAt: 0,
        bloom: 0,
        n: nDots,
        sev: w.sev,
        leaves: [],
        loaded: false,
        loading: false
      };

      weakNode.discAt = DOT0 + weakNode.discR + 4;

      const samplePrograms = [
        "atlas-blade-iad-001", "sigma-blas-sfo-002", "titan-h100-nrt-019",
        "breeze-wasm-lhr-006", "boston-sim-iad-008", "darwin-m3max-sfo-033",
        "epyc-rack-fra-011", "zurich-quant-arn-004", "geneva-lab-fra-012",
        "lumen-render-fra-009", "helsinki-node-arn-014", "forge-build-fra-016",
        "hermes-p2p-lhr-024", "quorum-node-lhr-088", "edge-pi5-sin-043",
        "denver-nvme-sfo-021", "tokyo-gpu-nrt-128", "graviton-c7g-iad-071",
        "workstation-m3max-01"
      ];
      const sampleTitles = [
        "Blocked GEMM 4096x4096 FP32 Matrix Shard via OpenBLAS",
        "Ring AllReduce Gradient Synchronization across 32 Peers",
        "WebAssembly WASI SIMD-128 Vector Convolution Kernel",
        "Python @remote Cloudpickle Closure AST & Dependency Sync",
        "Monte Carlo VaR Stress Sweep (2.5M Stochastic Paths)",
        "Blender Cycles 4K Path-Traced Frame Tile Partition",
        "FFmpeg AV1 Two-Pass GOP Segment Parallel Transcode",
        "Smith-Waterman Genomic K-Mer Alignment Chunk Partition",
        "Chase-Lev Lock-Free Work-Stealing Deque Lease Handoff",
        "SHA-256 Chunked Tensor Artifact Verification & Peer Relay",
        "Rootless OCI Warm Container Snapshot Unpack & Bind",
        "Arrow IPC Zero-Copy Parquet Telemetry Shuffle Merge",
        "FlashAttention-2 128k Context KV-Cache Shard Evaluation",
        "Lattice Boltzmann 3D Fluid Relaxation Sub-Grid Step",
        "Branch-and-Bound MILP Global Routing Subtree Solver",
        "Whisper ASR Multi-Speaker Audio Diarization Segment",
        "H3 Hexagonal Geo-Telemetry Rollup & Kalman State Filter",
        "WireGuard Zero-Trust P2P Tunnel Latency Probe & Quorum"
      ];

      const hashSeed = Math.abs(weakNode.name.split("").reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0));
      weakNode.leaves = [];
      for (let i = 0; i < nDots; i++) {
        const pseudoRand = Math.sin(hashSeed + i * 12.9898) * 43758.5453;
        const normRand = Math.abs(pseudoRand - Math.floor(pseudoRand));
        const id = 100000 + Math.floor(normRand * 2900000);
        const title = sampleTitles[(i + hashSeed) % sampleTitles.length];
        const prog = samplePrograms[(i * 3 + hashSeed) % samplePrograms.length];
        const sev = parseInt((weakNode.sev && weakNode.sev[i]) || "2", 10);
        const bounty = sev >= 3 ? (sev === 4 ? (i % 2 === 0 ? 25000 : 15000) : (i % 2 === 0 ? 5000 : 2500)) : (sev === 2 ? 500 : 0);
        const votes = 20 + Math.floor(normRand * 480);
        const d = [id, title, sev, bounty, votes, prog];
        weakNode.leaves.push({ k: "leaf", d, i, w: weakNode });
      }
      weakNode.loaded = true;
      weakNode.loading = false;
      const pTip = polarToCartesian(DOT0 - 8, weakNode.a);
      weakNode.branch = [
        Math.cos(clsNode.a) * (R1 + clsNode.r + 3),
        Math.sin(clsNode.a) * (R1 + clsNode.r + 3),
        Math.cos(clsNode.a) * (midR + 6),
        Math.sin(clsNode.a) * (midR + 6),
        Math.cos(weakNode.a) * (midR - 6),
        Math.sin(weakNode.a) * (midR - 6),
        pTip[0],
        pTip[1]
      ];
      weakNode.blen = curveLength(t => cubicBezier(weakNode.branch, t));

      clsNode.weaks.push(weakNode);
      outWeaks.push(weakNode);
      rayOffset += colWidth + 0.5;
    });

    clsNode.span = (rayOffset - startRay - 0.5) * pitchAngle;
    clsNode.a = ((startRay + rayOffset - 0.5) * pitchAngle) / 2;
    clsNode.tip = Math.max(DOT0, ...clsNode.weaks.map(w => w.tip));
    clsNode.weaks.forEach((w, idx) => {
      w.tag = clsNode.tag + "." + String(idx + 1).padStart(2, "0");
    });

    outClasses.push(clsNode);
    rayOffset += spareGap + classGap;
  });

  ensureSunflower(Math.max(2048, ...outWeaks.filter(w => !w.flat).map(w => w.n)));
  return { classes: outClasses, weaks: outWeaks, gap: spareGap };
}

let v = layoutDial;

// Palette Colors
export const COLOR_INK = "241,245,249";
export const COLOR_HOT = "185,240,70";
export const COLOR_RED = "239,68,68";
export const COLOR_BG = "#0A0B0D";

let C = COLOR_INK;
let N = COLOR_HOT;
let S = COLOR_RED;
let R = COLOR_BG;

let E = (e) => {
  let t = 43758.5453 * Math.sin(127.1 * e + 311.7);
  return t - Math.floor(t);
};

let _ = (e) => 2 * Math.max(4, Math.min(13, Math.floor((e - 210) / 31)));

let T = {
  l: "M32.0 17.0L32.0 4.0M36.6 17.7L39.4 9.2M40.8 19.9L44.3 15.0M44.1 23.2L53.0 16.7M46.3 27.4L52.9 25.2M47.0 32.0L51.0 32.0M46.3 36.6L54.8 39.4M44.1 40.8L53.8 47.9M40.8 44.1L44.3 49.0M36.6 46.3L38.2 51.0M32.0 47.0L32.0 57.0M27.4 46.3L25.2 52.9M23.2 44.1L20.8 47.4M19.9 40.8L13.4 45.5M17.7 36.6L7.3 40.0M17.0 32.0L11.0 32.0M17.7 27.4L9.2 24.6M19.9 23.2L14.6 15.7M23.2 19.9L18.5 13.4M27.4 17.7L25.8 13.0",
  C: { name: "HexBrain" }
};

// Format utilities
export const fmtNum = (val) => val ? val.toLocaleString("en-US") : "0";
export const fmtCount = (val, singular) => fmtNum(val) + " " + singular + (val === 1 ? "" : "s");
export const fmtBounty = (val) => val ? Math.round(val).toLocaleString("en-US") : "";
export const truncateStr = (str, max) => str.length > max ? str.slice(0, max - 1) + "…" : str;

let i = fmtNum;
let o = fmtCount;
let r = fmtBounty;
let c = truncateStr;

// The layout generation function
export const computeLayout = (function(e){let t=new Map;const linkList=Array.isArray(e?.links)?e.links:[];for(let[a,s,l]of linkList)t.set(a+"|"+s,l),t.set(s+"|"+a,l);let a=(Array.isArray(e?.classes)?e.classes:[]).filter(e=>"OTHER"!==e.id).sort((e,t)=>t.count-e.count),s=a.splice(0,1);for(;a.length;){let e=s[0],l=s[s.length-1],n=0,r=-1,i=!1;a.forEach((a,s)=>{let o=t.get(l.id+"|"+a.id)||0,c=t.get(e.id+"|"+a.id)||0;o>r&&(r=o,n=s,i=!1),c>r&&(r=c,n=s,i=!0)});let[o]=a.splice(n,1);i?s.unshift(o):s.push(o)}let l=e.classes.find(e=>"OTHER"===e.id);l&&s.push(l);let{classes:n,weaks:r,gap:i}=v(s,h,"v",e=>8+.24*Math.sqrt(e),!0),o=Object.fromEntries(n.map(e=>[e.id,e])),c=[];for(let[t,a,s]of linkList){let e=o[t],l=o[a];if(!e||!l)continue;let n=b(285-e.r-3,e.a),r=b(285-l.r-3,l.a),i=.3+.62*(Math.abs(y(e.a,l.a))/Math.PI),d=[...n,(n[0]+r[0])/2*(1-i),(n[1]+r[1])/2*(1-i),...r];c.push({a:e,b:l,n:s,p:d,len:$(e=>w(d,e))}),e.shared.set(l,s),l.shared.set(e,s)}let g=e.topPrograms.map((e,t)=>({k:"prog",name:e.name,logo:e.logo,count:e.count,bounty:e.bounty,tag:"N-"+String(t+1).padStart(3,"0"),all:e.classes,orbit:0,oa:0,os:0,surface:0})),k=new Map(g.map(e=>[e.name,e])),j=Math.max(460,...n.map(e=>e.tip))+20;for(let e of n)e.bz=j;let M=e=>e.reduce((e,t)=>e+t,0),C=[...e.cveYears].sort((e,t)=>e.year-t.year),N=e=>[1,2,3,4,5,6,7,8,9,10,11,12,0].filter(t=>M(e.months[t])>0),S=v(C.map(e=>({id:String(e.year),name:String(e.year),count:M(e.months.map(M)),bounty:0,weaknesses:N(e).map(t=>{let a=e.months[t].map((e,t)=>[4-t,e]).filter(e=>e[1]>0);return{name:`${p[t]} ${e.year}`,count:M(e.months[t]),bounty:0,band:t,runs:a,sev:a.map(([e,t])=>String(e).repeat(t)).join("")}})})),u,"y",()=>40,!1),R={classes:S.classes,weaks:S.weaks,links:[],rb:Math.max(u.R0+60,...S.classes.map(e=>e.tip))+22,gap:S.gap,geo:u,kind:"y"};for(let e of R.weaks)e.tag=m[e.band];C.forEach((e,t)=>{let a=R.classes[t];a.bz=R.rb,a.short=String(e.year).slice(2),a.hot=M(e.months.map(e=>e[0]));let s=N(e).map(t=>{let a=[4,3,2,1,0].filter(a=>e.months[t][a]>0).map(a=>({name:x[a],count:e.months[t][a],bounty:0,band:a,plain:!0,pk:a<=1?1:.42,sev:String(4-a).repeat(Math.min(e.months[t][a],1500))})),s=a.findIndex(e=>(e.band??9)<=1);return s>0&&(a[s]={...a[s],gap:7}),{id:`${e.year}-${String(t).padStart(2,"0")}`,name:t?p[t]:"No date",count:M(e.months[t]),bounty:0,weaknesses:a}}),l=s.flatMap(e=>e.weaknesses),n=l.reduce((e,t)=>e+Math.pow(t.sev.length*(t.pk??1)**2,.8),0),r=Math.min(980,Math.max(320,(13*s.length+.5*l.length+l.reduce((e,t)=>e+(t.gap||0),0)+Math.max(1.6*l.length,.3*n))*3.6/d)),i={R1:r-118,R0:r,DOT0:r+10,PITCH:3.6,classGap:13,compact:!0},o=v(s,i,"c",()=>24,!1),c={classes:o.classes,weaks:o.weaks,links:[],rb:Math.max(i.R0+60,...o.classes.map(e=>e.tip))+22,gap:o.gap,geo:i,kind:"c"};c.classes.forEach(t=>{let s=Number(t.id.slice(5));t.bz=c.rb,t.group=a,t.short=m[s],t.hot=e.months[s][0];let l=a.weaks.find(e=>e.band===s);l&&(l.hub=t)}),a.sub=c});let E=e.cveRing.map(e=>({k:"ring",id:e.id,name:e.name})),_=new Map(e.surfaces.map(e=>[e.program,e])),T=new Map(e.classes.map(e=>[e.id,e.name])),W=e=>{let t=e.trim().charAt(0).toUpperCase();return t>="A"&&t<="Z"?t:"#"},D=new Map;for(let t of[...e.topPrograms].sort((e,t)=>e.name.localeCompare(t.name,"en",{sensitivity:"base"}))){let e=W(t.name);D.set(e,[...D.get(e)||[],t])}let P=v([...D.keys()].sort((e,t)=>"#"===e?1:"#"===t?-1:e.localeCompare(t)).map(e=>{let t=D.get(e);return{id:e,name:e,count:t.reduce((e,t)=>e+t.count,0),bounty:t.reduce((e,t)=>e+t.bounty,0),weaknesses:t.map(e=>({name:e.name,count:e.count,bounty:e.bounty,sev:e.byClass.map(e=>e[1]).join("").split("").sort().reverse().join("")}))}}),f,"p",()=>34,!1),I={classes:P.classes,weaks:P.weaks,links:[],rb:Math.max(f.R0+60,...P.classes.map(e=>e.tip))+22,gap:P.gap,geo:f,kind:"p"};for(let e of I.classes)e.bz=I.rb;for(let e of I.weaks){let t=k.get(e.name);e.tag=t.tag,t.strip=e}let F=e=>{let t=[];return[...e].sort((e,t)=>t.count-e.count).forEach((e,a)=>a%2?t.unshift(e):t.push(e)),t};for(let e of I.classes){let t=D.get(e.id).map(e=>{let t=F(e.byClass.map(([e,t])=>({name:T.get(e)??e,count:t.length,bounty:0,sev:t,cid:e}))),a=F((_.get(e.name)?.branches||[]).map(([,e,t])=>({name:e,count:t,bounty:0,sev:"2".repeat(Math.min(t,1500)),pk:.42,plain:!0,unit:"worker lane"}))),s=a.length&&t.length?[...a,{...t[0],gap:9},...t.slice(1)]:[...a,...t];return{id:e.name,name:e.name,count:e.count,bounty:e.bounty,weaknesses:s}}),a=t.flatMap(e=>e.weaknesses),s=a.reduce((e,t)=>e+Math.pow(t.sev.length*(t.pk??1)**2,.8),0),l=Math.min(980,Math.max(300,(13*t.length+.5*a.length+a.reduce((e,t)=>e+(t.gap||0),0)+Math.max(1.6*a.length,.3*s))*3.6/d)),n={R1:l-118,R0:l,DOT0:l+10,PITCH:3.6,classGap:13,compact:!0},r=v(t,n,"s",e=>17+Math.min(9,.45*Math.sqrt(e)),!1),i={classes:r.classes,weaks:r.weaks,links:[],rb:Math.max(n.R0+60,...r.classes.map(e=>e.tip))+22,gap:r.gap,geo:n,kind:"s"};for(let t of i.classes){let a=k.get(t.id);t.bz=i.rb,t.prog=a,t.group=e,t.tag=a.tag,a.hub=t,a.surface=_.get(a.name)?.total||0,a.strip&&(a.strip.hub=t),t.weaks.filter(e=>e.cid).forEach(e=>e.tag=e.cid),t.weaks.filter(e=>!e.cid).sort((e,t)=>t.count-e.count).forEach((e,t)=>e.tag=`Lane ${t+1}`)}e.sub=i}let A=[],L=f.R1-34-14,O=0;for(let[e,t,a]of[[100,44,10],[20,27,8],[5,19,7],[0,14.5,6]]){let s=g.findIndex((t,a)=>a>=O&&t.count<e),l=g.slice(O,s<0?g.length:s);if(O+=l.length,!l.length)continue;let n=[];for(let e=l.length;e>0&&L-t>40;){let s=L-t,l=Math.floor(d*s/(2*t+a));n.push({r:s,cap:l}),e-=l,L=s-t-a}let r=n.reduce((e,t)=>e+t.cap,0),i=0;n.forEach((e,a)=>{let s=a===n.length-1?l.length-i:Math.min(e.cap,Math.round(l.length*e.cap/r));l.slice(i,i+s).forEach((e,a)=>{e.orbit=A.length,e.os=t,e.oa=-Math.PI/2+(a+A.length%2/2)/s*d}),i+=s,A.push({r:e.r,n:s})}),L-=3}let q=M(R.classes.map(e=>e.count)),H=M(R.classes.map(e=>e.hot||0));return{classes:n,weaks:r,links:c,progs:g,rb:j,gap:i,cve:R,ring:E,cveTotal:q,cveHot:H,core:[],bunches:new Map,programs:I,orbits:A}});

// The canvas engine initialization function
export const initCanvasEngine = (function(e,t,a,s,n){let u=e.getContext("2d"),{progs:p,ring:m,orbits:f}=a,x={classes:a.classes,weaks:a.weaks,links:a.links,rb:a.rb,gap:a.gap,geo:h,kind:"v"},{classes:g,weaks:b,links:j,rb:$,gap:v}=x,T=h,W="v",D=!1,P=!1,I=!1,F="task",A=Math.max(1,...j.map(e=>e.n)),L=()=>{let e=s.lens.current,t="cves"===e?s.focus.current.group?.sub??a.cve:"programs"===e?s.focus.current.group?.sub??a.programs:x;t.classes!==g&&({classes:g,weaks:b,links:j,rb:$,gap:v}=t,T=t.geo,D="c"===(W=t.kind)||"y"===W,P="p"===W||"y"===W,I="s"===W,F=D?"batch":"task",A=Math.max(1,...j.map(e=>e.n)))},O=0,q=[],H=p.filter(e=>e.logo).slice(0,36),U=0,V=0,z=[],B=window.matchMedia("(prefers-reduced-motion: reduce)").matches,K=getComputedStyle(document.body).fontFamily,Y={x:0,y:0,s:1,rot:0,ax:0,ay:0},G={...Y},J=0,X=0,Z=1,Q=1,ee=0,et=1,ea=0,es=null,el={x:-1,y:-1},en=null,er=!1,ei=null,eo=null,ec=0,ed=0,eh=0,eu=0,ep=0,em=()=>J>900,ef=()=>{let e=s.focus.current;return!!(e.cls||e.prog||e.group)},ex=(e,t)=>{let a=e*et-t*ea,s=e*ea+t*et;return[(a-Y.x)*Y.s+Y.ax,(s-Y.y)*Y.s+Y.ay]},eg=(e,t)=>ex(Math.cos(t)*e,Math.sin(t)*e),eb=(e,t)=>{let a=(e-Y.ax)/Y.s+Y.x,s=(t-Y.ay)/Y.s+Y.y;return[a*et+s*ea,-a*ea+s*et]},ey=()=>{let e=ef();return em()?{x0:0,x1:e?J-430:J,y0:78,y1:X-(e?24:92)}:{x0:0,x1:J,y0:96,y1:e?.47*X:ep}},ek=(e,t=$,a=0)=>{let s=em()?178+a:8,l=em()?42:10;return Math.max(.05,Math.min((e.x1-e.x0-2*s)/(2*t),(e.y1-e.y0-2*l)/(2*t)))},ej=e=>e+d*Math.round((Y.rot-e)/d),ew=()=>{L();let e=s.focus.current,t=ey(),a=(t.x0+t.x1)/2,l=(t.y0+t.y1)/2;if(e.weak&&!e.weak.flat){let s=e.weak,n=ej(-Math.PI/2-s.cls.a),r=s.a+n,i=em()?Math.min(205,Math.max(105,(t.x1-t.x0)/2-335),(t.y1-t.y0-120)/2):Math.min((J-50)/2,(t.y1-t.y0-70)/2);Object.assign(G,{x:Math.cos(r)*s.discAt,y:Math.sin(r)*s.discAt,s:Math.min(5.5,i/s.discR),rot:n,ax:a,ay:l+16})}else if(e.cls){let a=e.cls,s=ej((em()?Math.PI:-Math.PI/2)-a.a),l=1/0,n=-1/0,r=1/0,i=-1/0,o=(e,t)=>{l=Math.min(l,e),n=Math.max(n,e),r=Math.min(r,t),i=Math.max(i,t)};for(let e of a.weaks){let t=e.a+s,a=Math.cos(t),l=Math.sin(t),n=e.cols*T.PITCH*e.pk/2;for(let t of[T.R0-4,e.tip+4])for(let e of[-1,1])o(a*t-l*n*e,l*t+a*n*e)}let c=a.a+s,d=Math.cos(c)*T.R1,h=Math.sin(c)*T.R1;for(let e of(o(d-a.r-4,h-a.r-4),o(d+a.r+4,h+a.r+4),[-a.span/2,0,a.span/2]))o(Math.cos(c+e)*(a.tip+16),Math.sin(c+e)*(a.tip+16));let u=em()?{x0:t.x0+306,x1:t.x1-104,y0:t.y0+30,y1:t.y1-58}:{x0:t.x0+16,x1:t.x1-16,y0:t.y0+26,y1:t.y1-40},p=Math.min((u.x1-u.x0)/(n-l),(u.y1-u.y0)/(i-r),3.6);Object.assign(G,{x:(l+n)/2,y:(r+i)/2,s:p,rot:s,ax:(u.x0+u.x1)/2,ay:(u.y0+u.y1)/2})}else Object.assign(G,{x:0,y:0,s:ek(t,$,D?-80:"v"!==W?-60:66*!(!(J>=1280)||ef())),rot:ej(0),ax:a,ay:l})},eM=()=>{Z=Math.min(window.devicePixelRatio||1,2),J=window.innerWidth,X=window.innerHeight,e.width=J*Z,e.height=X*Z,ep=(document.querySelector("section")?.getBoundingClientRect().top||X-194)-6,Q=ek(em()?{x0:0,x1:J,y0:78,y1:X-92}:{x0:0,x1:J,y0:96,y1:ep}),ew(),eD=""},e$=[],ev=0,eC=0,eN=(e,a,s,l,n,r="left",i=C,o)=>{if(l<.02||!e)return;let c=e$[ev];c||(c=document.createElementNS("http://www.w3.org/2000/svg","text"),t.appendChild(c),e$.push(c)),ev++;let d=`${e}|${n}|${r}|${i}`;c.dataset.sig!==d&&(c.dataset.sig=d,c.textContent=e,c.setAttribute("font-size",String(n)),c.setAttribute("text-anchor","center"===r?"middle":"right"===r?"end":"start"),c.setAttribute("fill",`rgb(${i})`)),c.setAttribute("x",a.toFixed(1)),c.setAttribute("y",s.toFixed(1)),c.setAttribute("opacity",Math.min(1,l).toFixed(2)),o?(c.setAttribute("transform",`rotate(${o[0].toFixed(2)} ${o[1].toFixed(1)} ${o[2].toFixed(1)})`),c.dataset.turned="1"):c.dataset.turned&&(c.removeAttribute("transform"),delete c.dataset.turned)},eS=new Map,eR=(e,t)=>{let a=t+"|"+e,s=eS.get(a);return void 0===s&&(u.font=`400 ${t}px ${K}`,s=1.07*u.measureText(e).width+e.length*t*.02,eS.size<8e3&&eS.set(a,s)),s},eE=[],e_=[],eT=[],eW=[],eD="",eP=new Map,eI=e=>e?"leaf"===e.k?"r"+e.d[0]:"weak"===e.k?"w"+e.cls.id+e.name:"cls"===e.k?"c"+e.id:"ring"===e.k?"g"+e.id:"x"===e.k?"x"+e.id:"p"+e.name:"",eF=e=>e_.some(t=>e[0]<t[2]&&e[2]>t[0]&&e[1]<t[3]&&e[3]>t[1]),eA=e=>{let t=Math.max(eR(e.name,e.px),e.id?eR(e.id,9):0,e.sub?eR(e.sub,9.5):0)+2,a=11*!!e.id+e.px+3+12*!!e.sub;if(e.fix){let s=e.fix.side,l="left"===s?e.fix.x:"right"===s?e.fix.x-t:e.fix.x-t/2,n=e.fix.y-a/2,r=[l-4,n-2,l+t+4,n+a+2];return e_.push(r),{L:e,ex:e.fix.x+("left"===s?-7:7*("right"===s)),ey:e.fix.y,rect:r,side:s,tx:e.fix.x,y0:n}}let s=eI(e.n),l=J-(ef()&&em()?436:4),n=e.hot?eP.get(s)??0:0,r=e.hot?n+1:12;for(let i=n;i<r;i++){let n=e.reach+[0,20,40,62][Math.floor(i/3)],r=e.dir+[0,.45,-.45][i%3],o=Math.cos(r),c=Math.sin(r),d=e.ax+o*n,h=e.ay+c*n,u=o>.3?"left":o<-.3?"right":"center",p="left"===u?d+5:"right"===u?d-5-t:d-t/2,m="center"===u?c>0?h+4:h-4-a:h-a/2,f=[p-4,m-3,p+t+4,m+a+3];if(!(!e.hot&&(p<4||p+t>l||m<(em()?58:94)||m+a>(em()?X-4:ef()?.47*X:ep-2)||eF(f))))return e_.push(f),eP.set(s,i),{L:e,ex:d,ey:h,rect:f,side:u,tx:"left"===u?p:"right"===u?p+t:p+t/2,y0:m}}return null},eL=({L:e,ex:t,ey:a,rect:s,side:l,tx:n,y0:r})=>{!1!==e.lead&&(u.strokeStyle=e.hot?`rgb(${N})`:`rgba(${C},${.26*e.al})`,u.setLineDash([3,2]),u.beginPath(),u.moveTo(e.ax,e.ay),u.lineTo(t,a),u.stroke(),u.setLineDash([])),e.hot&&!e.fix&&(u.fillStyle=R,u.fillRect(s[0],s[1],s[2]-s[0],s[3]-s[1]));let i=r;e.id&&(eN(e.id,n,i+8,e.al*(e.hot?.9:.5),9,l,e.hot&&e.fix?N:C),i+=11),eN(e.name,n,i+e.px-1,e.al*(e.hot?1:.86),e.px,l,e.nameHot?N:C),e.sub&&eN(e.sub,n,i+e.px+11,e.al*(e.subHot||e.hot?.9:.5),9.5,l,e.subHot?N:C)},eO=(e,t,a)=>{u.beginPath(),u.arc(e,t,Math.max(0,a),0,d)},eq=e=>e*e*(3-2*e),eH=new Map,eU=new Map,eV=e=>{let t=Math.max(4,e.r*Y.s);return"c"===W?Math.min(t,36):t},ez=(e,t,a,s,l,n)=>{let r=(e=>{if(!e.logo)return null;let t=eU.get(e.name);return t||((t=new Image).src=e.logo,eU.set(e.name,t)),t})(e),i=!!r&&r.complete&&r.naturalWidth>0;u.globalAlpha=l,u.fillStyle=i?`rgb(${C})`:"#232017",eO(t,a,s),u.fill(),i&&(u.save(),eO(t,a,Math.max(1,s-.5)),u.clip(),u.drawImage(r,t-s,a-s,2*s,2*s),u.restore()),u.globalAlpha=1,u.strokeStyle=`rgba(${n?N:C},${l*(n?1:i?.6:.28)})`,u.lineWidth=n?1.8:1,eO(t,a,s+2*!!n),u.stroke(),u.lineWidth=1,!i&&s>=7&&eN(e.name.slice(0,1).toUpperCase(),t,a+.36*s,.5*l,Math.min(.95*s,22),"center")},eB=f.map(()=>0),eK=[],eY=[],eG=e=>"v"===W&&em()&&!e.cls&&!e.prog&&m.length>0,eJ=(e,t)=>{for(let a of(L(),eT))if(e>a.r[0]&&e<a.r[2]&&t>a.r[1]&&t<a.r[3])return a.n;for(let a of eK)if(Math.hypot(a.x-e,a.y-t)<Math.max(7,a.R+2))return a.p.strip;if(eY.length){let a=null,s=Math.max(5,3.3*Y.s+3);for(let l of eY){let n=Math.hypot(l.x-e,l.y-t);n<s&&(s=n,a=l.n)}if(a)return a}for(let a of z)if(16>Math.hypot(a.x-e,a.y-t))return a.p;for(let a of q)if(20>Math.hypot(a.x-e,a.y-t))return a.c;let a=s.focus.current,l=Y.s,n=a.weak,r=n&&eH.get(n);if(n&&r&&n.bloom>.5){let[a,s]=eg(n.discAt,n.a);if(Math.hypot(e-a,t-s)<n.discR*l+10){let a=-1,s=Math.max(7,2.6*l);for(let l=0;l<n.n;l++){let n=Math.hypot(r[2*l]-e,r[2*l+1]-t);n<s&&(s=n,a=l)}return a>=0&&n.leaves[a]?n.leaves[a]:n}}for(let a of g){let[s,n]=eg(T.R1,a.a);if(Math.hypot(s-e,n-t)<Math.max(12,a.r*l+4))return a}let[i,o]=eb(e,t),c=Math.hypot(i,o),d=Math.atan2(o,i);if(c<T.R1-26||c>$+8)return null;let h=g.find(e=>Math.abs(y(d,e.a))<=e.span/2+v);if(!h)return null;if((a.cls===h||!a.cls&&l>1.7*Q)&&c>T.R0-8){let e=null,t=1e9;for(let a of h.weaks){let s=y(d,a.a),n=c*Math.cos(s),r=Math.abs(c*Math.sin(s)),i=a.cols*T.PITCH*a.pk/2+Math.max(1.2,5/l);n>=T.R0-6&&n<=a.tip+6&&r<=i&&r/i<t&&(t=r/i,e=a)}if(e)return e}return h},eX=e=>{let t;eh||(eh=e),eu=e,L();let n=Math.min(64,e-ed);ed=e;let h=B?1:1-Math.exp(-n/190),x=s.lens.current,y=s.focus.current;if(eo!==g){let t=null===eo;eo=g,ew(),es=null,eD="",t||(Object.assign(Y,G),eh=e)}for(let e of(ei!==y&&(ei=y,ew()),Y.x+=(G.x-Y.x)*h,Y.y+=(G.y-Y.y)*h,Y.s+=(G.s-Y.s)*h,Y.rot+=(G.rot-Y.rot)*h,Y.ax+=(G.ax-Y.ax)*h,Y.ay+=(G.ay-Y.ay)*h,g)){let t=y.cls===e?e.tip+16:$;e.bz+=(t-e.bz)*h}for(let e of b){let t=+(y.weak===e&&!e.flat);e.bloom!==t&&(e.bloom+=(t-e.bloom)*(B?1:1-Math.exp(-n/230)),.002>Math.abs(t-e.bloom)&&(e.bloom=t))}let Q=B?1:(t=Math.max(0,Math.min(1,(e-eh-0)/1400)))*t*(3-2*t);V=n,et=Math.cos(ee=Y.rot-(1-eq(Q))*.45),ea=Math.sin(ee),u.setTransform(Z,0,0,Z,0,0),u.clearRect(0,0,J,X),ev=0,eE=[],e_=[];{((e,t)=>{let n,h=Y.s,[x,y]=ex(0,0),L=ey(),G=(n=es)?"cls"===n.k?n:"weak"===n.k?n.cls:"leaf"===n.k?n.w.cls:"x"===n.k?n.hub:null:null,Z=t.cls||G,Q=t.prog,er=a=>e*(t.cls?a===t.cls?1:a===G?.62:t.weak?.08:.24:G?a===G?1:G.shared.has(a)?.85:.45:1);for(let s of("c"===W&&!t.cls&&t.group&&T.R1*h>90&&(eN(t.group.id,x,y+8,.92*e,44,"center"),eN(`${i(t.group.count)} tasks`,x,y+30,.55*e,11,"center"),t.group.hot&&eN(`${i(t.group.hot)} burst leases`,x,y+48,e,11.5,"center",S)),"y"===W&&!t.cls&&T.R1*h>90&&(eN(i(a.cveTotal),x,y-4,e,30,"center"),eN("distributed task batches",x,y+16,.55*e,11,"center"),eN(`${i(a.cveHot)} active burst leases`,x,y+36,e,11.5,"center",S)),I&&!t.cls&&t.group&&T.R1*h>90&&(eN(t.group.id,x,y+17,.92*e,50,"center"),eN(o(g.length,"node"),x,y+40,.55*e,11,"center")),"p"!==W&&(eK=[]),"y"!==W&&(eY=[]),u.lineWidth=1,u.setLineDash([1,5]),u.strokeStyle=`rgba(${C},${.14*e})`,eO(x,y,T.R1*h),u.stroke(),eO(x,y,T.R0*h),u.stroke(),u.setLineDash([]),u.strokeStyle=`rgba(${C},${.3*e})`,u.beginPath(),u.moveTo(x-5,y),u.lineTo(x+5,y),u.moveTo(x,y-5),u.lineTo(x,y+5),u.stroke(),g)){let a=s===Z&&!t.weak,l=s.a-s.span/2-.3*v+ee,n=s.a+s.span/2+.3*v+ee;for(let t of(u.strokeStyle=a?`rgba(${N},${e})`:`rgba(${C},${.42*er(s)})`,u.lineWidth=a?1.6:1,u.beginPath(),u.arc(x,y,s.bz*h,l,n),u.stroke(),u.beginPath(),[l,n]))u.moveTo(x+Math.cos(t)*s.bz*h,y+Math.sin(t)*s.bz*h),u.lineTo(x+Math.cos(t)*(s.bz-6)*h,y+Math.sin(t)*(s.bz-6)*h);u.stroke()}for(let a of(u.lineWidth=1,j)){let s=!!Z&&(a.a===Z||a.b===Z),l=a.n/A,n=e*(Q?.07:Z?s?.5+.45*l:.035:.09+.4*l)*(t.weak?.5:1),r=ex(a.p[0],a.p[1]),i=ex(a.p[2],a.p[3]),o=ex(a.p[4],a.p[5]);u.strokeStyle=`rgba(${C},${n})`,u.lineWidth=1+(s?1.4*l:Z?0:.8*l),u.beginPath(),u.moveTo(r[0],r[1]),u.quadraticCurveTo(i[0],i[1],o[0],o[1]),u.stroke()}u.lineWidth=1;let ei=e=>{let t=e.branch,a=ex(t[0],t[1]),s=ex(t[2],t[3]),l=ex(t[4],t[5]),n=ex(t[6],t[7]);u.moveTo(a[0],a[1]),u.bezierCurveTo(s[0],s[1],l[0],l[1],n[0],n[1])},eo=(a,l)=>{let n=a.a+ee,r=Math.cos(n),i=Math.sin(n),[o,c]=eg(T.DOT0,a.a),d=a.plain,p=T.PITCH*a.pk*h,m=p>=(d?1.5:2.4),f=r*p,x=i*p,g=-i*p,b=r*p,y=o+f*a.rows,j=c+x*a.rows,w=a.cols*p+40+(a.bloom>0?2.2*a.discR*h:0);if(Math.max(o,y)<-w||Math.min(o,y)>J+w||Math.max(c,j)<-w||Math.min(c,j)>X+w)return;let M=t.weak===a,$=es===a,v=l*(t.weak&&t.cls===a.cls&&!M?.18:1)*(Q?.45:1),E=(a.cols-1)/2,_=a.bloom>.001?eq(a.bloom):0,W=d?a.sev.charCodeAt(0)-48:-1,D=4===W?S:C,P=[.26,.4,.62,.96,1][W]??0;if(_>0){let e,[s,l]=eg(a.discAt,a.a),n=((e=eH.get(a))&&!(e.length<2*a.n)||(e=new Float32Array(2*a.n),eH.set(a,e)),e),r=eg(T.R0+2,a.a);u.fillStyle=`rgba(19,18,14,${.94*_})`,eO(s,l,a.discR*h+12),u.fill(),u.strokeStyle=`rgba(${C},${.4*_*v})`,u.beginPath(),u.moveTo(r[0],r[1]),u.lineTo(s,l),u.stroke();for(let e=0;e<a.n;e++){let t=e/a.cols|0,r=e-t*a.cols-E,i=o+f*t+g*r,d=c+x*t+b*r,u=s+(k.x[e]*et-k.y[e]*ea)*h,p=l+(k.x[e]*ea+k.y[e]*et)*h;n[2*e]=i+(u-i)*_,n[2*e+1]=d+(p-d)*_}if(_>.4){u.strokeStyle=`rgba(${C},${(_-.4)/.6*.13*v})`,u.beginPath();for(let e=0;e<a.n;e++)u.moveTo(s,l),u.lineTo(n[2*e],n[2*e+1]);u.stroke()}let i=Math.max(1.3,.46*p),m=Math.min(h,3.2);for(let e of[!1,!0]){u.fillStyle=d?`rgba(${D},${Math.max(P,.7)*v})`:`rgba(${C},${(e?.96:.6)*v})`;for(let t=0;t<a.n;t++){let s=a.sev.charCodeAt(t)-48;if(s>=3!==e)continue;let l=i+((1.7+.34*s)*m-i)*_;u.fillRect(n[2*t]-l/2,n[2*t+1]-l/2,l,l)}}for(let e of[es?.k==="leaf"&&es.w===a?es:null,t.leaf&&t.leaf.w===a?t.leaf:null])if(e&&e.i<a.n){let t=Math.max(1.4,2.7*m)+3;u.fillStyle=`rgb(${N})`,u.fillRect(n[2*e.i]-t/2,n[2*e.i+1]-t/2,t,t)}u.fillStyle=R,u.strokeStyle=`rgba(${N},${_})`,u.lineWidth=1.6,eO(s,l,6),u.fill(),u.stroke(),u.fillStyle=`rgba(${N},${_})`,eO(s,l,1.7),u.fill(),u.lineWidth=1;return}if(eH.delete(a),a.runs){let e=a.cols/2,t=.25*!!$,s=[.26,.4,.62,.96,1],l=0;if(m){let n=Math.max(1.2,.5*p),r=e*p+4;for(let[e,i]of a.runs){u.fillStyle=`rgba(${4===e?S:C},${Math.min(1,s[e]+t)*v})`;for(let e=Math.floor(l/a.cols),t=Math.floor((l+i-1)/a.cols);e<=t;e++){let t=o+f*e,s=c+x*e;if(!(t<-r)&&!(t>J+r)&&!(s<-r)&&!(s>X+r))for(let r=Math.max(l,e*a.cols)-e*a.cols,o=Math.min(l+i,(e+1)*a.cols)-e*a.cols;r<o;r++){let e=t+g*(r-E),a=s+b*(r-E);e>-2&&e<J+2&&a>-2&&a<X+2&&u.fillRect(e-n/2,a-n/2,n,n)}}l+=i}}else{let n=Math.max(1,Math.ceil(2.4/p)),d=0;for(let[h,m]of a.runs){let y=Math.floor(l/a.cols),k=Math.ceil((l+m)/a.cols);if(l+=m,h>=3){let a=Math.max(4===h?2.6:1.7,(k-y)*p),l=d+a/2+y*p;d+=a+1-(k-y)*p,u.strokeStyle=`rgba(${4===h?S:C},${Math.min(1,s[h]+t)*v})`,u.lineWidth=a,u.beginPath(),u.moveTo(o+r*l-g*e,c+i*l-b*e),u.lineTo(o+r*l+g*e,c+i*l+b*e),u.stroke()}else{u.strokeStyle=`rgba(${C},${Math.min(1,s[h]+.14+t)*v})`,u.lineWidth=.7,u.beginPath();for(let t=Math.ceil(y/n)*n;t<k;t+=n){let s=o+r*d+f*t-g*e,l=c+i*d+x*t-b*e;u.moveTo(s,l),u.lineTo(s+g*a.cols,l+b*a.cols)}u.stroke()}}u.lineWidth=1}}else if(m){let e=Math.max(1.3,.46*p);if(d){u.fillStyle=`rgba(${D},${Math.min(1,P+($||M?.25:0))*v})`;let t=a.cols*p/2+4;for(let s=0;s<a.rows;s++){let l=o+f*s,n=c+x*s;if(l<-t||l>J+t||n<-t||n>X+t)continue;let r=Math.min(a.cols,a.n-s*a.cols);for(let t=0;t<r;t++){let a=l+g*(t-E),s=n+b*(t-E);a>-2&&a<J+2&&s>-2&&s<X+2&&u.fillRect(a-e/2,s-e/2,e,e)}}}else for(let t of[!1,!0]){u.fillStyle=`rgba(${C},${(t?.96:$?.82:.58)*v})`;for(let s=0;s<a.n;s++){let l=a.sev.charCodeAt(s)-48;if(l>=3!==t)continue;let n=s/a.cols|0,r=s-n*a.cols-E,i=e*(1+.1*l);u.fillRect(o+f*n+g*r-i/2,c+x*n+b*r-i/2,i,i)}}}else{let e=d?Math.max(1,Math.ceil(2/p)):1;u.strokeStyle=d?`rgba(${D},${Math.min(1,P+.12*(e>1)+($||M?.25:0))*v})`:`rgba(${C},${($?.95:.55)*v})`,u.lineWidth=e>1?.7:Math.max(.6,.5*p),u.beginPath();for(let t=0;t<a.rows;t+=e){let e=t<a.rows-1?a.cols:a.n-a.cols*(a.rows-1),s=o+f*t-g*(a.cols/2),l=c+x*t-b*(a.cols/2);u.moveTo(s,l),u.lineTo(s+g*e,l+b*e)}u.stroke(),u.lineWidth=1}if($&&!M){let e=a.rows-.2,t=-a.cols/2-.5,s=a.cols/2+.5;u.strokeStyle=`rgb(${N})`,u.beginPath(),u.moveTo(o+-.8*f+g*t,c+-.8*x+b*t),u.lineTo(o+f*e+g*t,c+x*e+b*t),u.lineTo(o+f*e+g*s,c+x*e+b*s),u.lineTo(o+-.8*f+g*s,c+-.8*x+b*s),u.closePath(),u.stroke()}let I=Q?s.footprint.current.get(a):void 0;if(I){let t=Math.max(2.4,.9*p);for(let s of(u.fillStyle=`rgba(${N},${e})`,I)){let e=s/a.cols|0,l=s-e*a.cols-E;u.fillRect(o+f*e+g*l-t/2,c+x*e+b*l-t/2,t,t)}}};for(let e of g){let t=er(e);for(let a of(u.strokeStyle=`rgba(${C},${.32*t*(Q?.5:1)})`,u.beginPath(),e.weaks))ei(a);for(let a of(u.stroke(),e.weaks))eo(a,t)}let ec=t.weak||(es?.k==="weak"?es:null);for(let t of(ec&&(u.strokeStyle=`rgba(${N},${e})`,u.lineWidth=1.5,u.beginPath(),ei(ec),u.stroke(),u.lineWidth=1),g)){let[e,a]=eg(T.R1,t.a),s=eV(t),l=t===Z,n=er(t);u.fillStyle=P&&s>=7?`rgba(${l?N:C},${Math.max(.25,n)})`:R,u.strokeStyle=`rgba(${l?N:C},${n})`,u.lineWidth=l?1.9:1.3,eO(e,a,s),u.fill(),u.stroke(),u.lineWidth=1,t.prog||P||(u.strokeStyle=`rgba(${C},${.5*n})`,eO(e,a,.58*s),u.stroke()),t.prog?s>=3.5&&ez(t.prog,e,a,s*(s<6?1:.8),n,l):P&&s>=7?(u.font=`500 ${Math.min(14,1.05*s).toFixed(1)}px ${K}`,u.textAlign="center",u.textBaseline="middle",u.fillStyle=R,u.fillText(t.short??t.id,e,a+.5)):s>=(D?10:14)?eN(t.short??t.id,e,a+3.5,n,Math.min(11,s*(D?.7:.6)),"center",l?N:C):(u.fillStyle=`rgba(${l?N:C},${n})`,eO(e,a,1.6),u.fill())}if("p"===W&&(e=>{eK=[];let t=Y.s,[a,s]=ex(0,0);for(let l of(el.x>0&&Math.hypot(el.x-a,el.y-s)<T.R1*t||B||en||f.forEach((e,t)=>{eB[t]=(eB[t]+(t%2?-1:1)*V*5.5/1e3/e.r)%d}),u.setLineDash([1,5]),u.strokeStyle=`rgba(${C},${.11*e})`,f))eO(a,s,l.r*t),u.stroke();u.setLineDash([]);let l=es?.k==="weak"?es:null,n=null;for(let a of p){if(!a.strip||!a.os)continue;let[s,r]=eg(f[a.orbit].r,a.oa+eB[a.orbit]),i=Math.max(2.2,a.os*t),o={p:a,x:s,y:r,R:i};eK.push(o),l===a.strip?n=o:s>-i&&s<J+i&&r>-i&&r<X+i&&ez(a,s,r,i,e*(l?.45:1),!1)}let h=(f.length?f[f.length-1].r-26:120)*t;if(n){let t=n.p,[l,d]=eg(T.R1,t.strip.cls.a),p=Math.max(n.R+3,13);u.strokeStyle=`rgba(${N},${.85*e})`,u.beginPath(),u.moveTo(n.x,n.y),u.lineTo(l,d),u.stroke(),ez(t,n.x,n.y,p,e,!0),eE.push({n:t.strip,ax:n.x,ay:n.y,id:`${t.tag}  under ${t.strip.cls.id}`,name:c(t.name,34),sub:[o(t.count,"task"),t.bounty?`${r(t.bounty)} GFLOPS`:"",t.surface?`${i(t.surface)} worker lanes`:""].filter(Boolean).join("   "),subHot:!0,al:1,hot:!0,px:12.5,pr:5e9,dir:Math.atan2(n.y-s,n.x-a),reach:p+9}),h>24&&ez(t,a,s,Math.min(.66*h,44),e,!0)}else h>24&&(eN(i(p.length),a,s+3,e,Math.min(30,.56*h),"center"),eN("mesh nodes",a,s+19,.55*e,10.5,"center"))})(e),"y"===W&&(e=>{if(eY=[],!a.core.length)return;let t=Y.s,s=eu/1e3,l=Math.max(1.2,3.3*t),n=es?.k==="x"?es:null;for(let[t,s]of(u.strokeStyle=`rgba(${S},${.3*e})`,u.beginPath(),a.bunches)){let e=eg(T.R1-t.r-3,t.a),a=eg(s.at+s.r+2,t.a);u.moveTo(e[0],e[1]),u.lineTo(a[0],a[1])}if(u.stroke(),u.lineWidth=Math.max(.7,.42*l),a.core.forEach((t,a)=>{let[r,i]=ex(t.x,t.y);if(r<-6||r>J+6||i<-6||i>X+6||(eY.push({n:t,x:r,y:i}),t===n))return;let o=e*(B?.9:.66+.34*Math.sin(s*(.5+1.3*E(a))+E(a+7)*d))*(n&&n.hub!==t.hub?.4:1);t.check?(u.fillStyle=`rgba(${S},${o})`,eO(r,i,l),u.fill()):(u.strokeStyle=`rgba(${S},${o})`,eO(r,i,.82*l),u.stroke())}),u.lineWidth=1,n){let[t,a]=ex(n.x,n.y),[s,r]=eg(T.R1,n.hub.a);u.strokeStyle=`rgba(${S},${.9*e})`,u.beginPath(),u.moveTo(t,a),u.lineTo(s,r),u.stroke(),u.fillStyle=`rgb(${S})`,eO(t,a,Math.max(4,l+2.5)),u.fill(),u.strokeStyle=`rgba(${S},0.9)`,eO(t,a,Math.max(4,l+2.5)+3.5),u.stroke();let[i,o]=ex(0,0);eE.push({n:n,ax:t,ay:a,id:`${n.id}   ${n.likely}% util${n.check?"   burst":""}`,name:c(n.name||n.id,48),sub:"Active burst lease wave. Click to inspect.",subHot:!0,al:1,hot:!0,px:12.5,pr:5e9,dir:Math.atan2(a-o,t-i)+Math.PI,reach:14})}})(e),!B&&!Q){let a=eu/1e3;j.forEach((t,s)=>{let l=!!Z&&(t.a===Z||t.b===Z);if(Z&&!l)return;let n=t.len/120,r=n+(l?.35:3+8*E(s)),i=(a+E(s+50)*r)%r,o=l?t.a===Z:E(s+9)>.5;if(i<n){let a=i/n,s=w(t.p,o?a:1-a),[l,r]=ex(s[0],s[1]);u.fillStyle=`rgba(${N},${e*Math.min(1,5*Math.sin(Math.PI*a))})`,eO(l,r,2.2),u.fill()}else if(i<n+.45){let a=o?t.b:t.a,[s,l]=eg(T.R1,a.a),r=(i-n)/.45;u.strokeStyle=`rgba(${N},${e*(1-r)*.9})`,eO(s,l,Math.max(4,a.r*h)+2+9*r),u.stroke()}}),b.forEach((e,t)=>{let s=er(e.cls);if(s<.4||e.bloom>.01)return;let l=e.blen/120,n=l+(e.cls===Z?.8+2.6*E(t):8+14*E(t)),r=(a+E(t+200)*n)%n;if(r>=l)return;let i=1-r/l,o=M(e.branch,i),[c,d]=ex(o[0],o[1]);u.fillStyle=`rgba(${N},${.9*s*Math.min(1,5*Math.sin(Math.PI*i))})`,eO(c,d,1.6),u.fill()});let s=t.weak,l=s&&eH.get(s);if(s&&l&&s.bloom>.9){let[e,t]=eg(s.discAt,s.a);for(let n=0;n<s.n;n+=Math.max(5,Math.ceil(s.n/60))){let s=(a/1.9+E(n))%1;u.fillStyle=`rgba(${N},${.9*Math.min(1,4*Math.sin(Math.PI*s))})`,eO(e+(l[2*n]-e)*s,t+(l[2*n+1]-t)*s,1.6),u.fill()}}}if(t.cls){let a=t.cls,[n,i]=eg(T.R1,a.a),d=eV(a);if(!t.weak||t.weak.flat){em()&&eE.push({n:null,ax:n,ay:i,id:a.tag,name:a.name,sub:o(a.count,F)+(a.bounty?`  ${r(a.bounty)} GFLOPS`:""),subHot:!0,al:e,hot:!1,px:13,pr:3e9,dir:0,reach:0,lead:!1,fix:{x:n,y:i+d+28,side:"center"}});let s=a.weaks.map(e=>({w:e,p:eg(e.tip+5,e.a)}));if(em()){let l=Math.max(4,Math.floor((L.y1-L.y0-30)/31)),n=Math.min(eg(a.bz,a.a)[0],...s.map(e=>e.p[0]))-16,i=[...s].sort((e,t)=>t.w.count-e.w.count).slice(0,l).sort((e,t)=>e.p[1]-t.p[1]),d=i.map(e=>e.p[1]),h=[];for(let e of(d.forEach((e,t)=>{for(h.push({at:t,n:1,top:e});h.length>1;){let e=h[h.length-1],t=h[h.length-2];if(t.top+31*t.n<=e.top)break;h.pop(),t.n+=e.n;let a=0;for(let e=0;e<t.n;e++)a+=d[t.at+e]-31*e;t.top=a/t.n}}),h))for(let t=0;t<e.n;t++)d[e.at+t]=e.top+31*t;let u=d.length?Math.max(0,L.y0+22-d[0])-Math.max(0,d[d.length-1]-(L.y1-16)):0;i.forEach(({w:a,p:s},l)=>eE.push({n:a,ax:s[0],ay:s[1],id:`${a.tag}  ${o(a.count,a.unit||F)}${a.bounty?"  "+r(a.bounty):""}`,name:c(a.name,38),al:e,hot:es===a||t.weak===a,px:11.5,pr:2e9-l,dir:0,reach:0,fix:{x:n,y:d[l]+u,side:"right"}}))}}else{let a=t.weak,[n,i]=eg(a.discAt,a.a),d=a.discR*h,u=eH.get(a),p=I&&a.plain;if(em()&&eE.push({n:null,ax:n,ay:i,id:a.tag,name:c(a.name,48),sub:o(a.count,a.unit||F)+(a.bounty?`  ${r(a.bounty)} GFLOPS`:""),subHot:!0,al:e,hot:!1,px:13,pr:3e9,dir:0,reach:0,lead:!1,fix:{x:n,y:i-d-36,side:"center"}}),u&&a.bloom>.85&&a.loaded&&em()){let e=getLeafCountForHeight(X),l=Math.min(s.colPage.current*e,Math.max(0,a.leaves.length-1)),o=a.leaves.slice(l,l+e).filter(e=>e.i<a.n).map(e=>({l:e,x:u[2*e.i],y:u[2*e.i+1]})).sort((e,t)=>e.x-t.x),h=Math.ceil(o.length/2);[o.slice(0,h),o.slice(h)].forEach((e,a)=>{e.sort((e,t)=>e.y-t.y);let s=i-(e.length-1)*31/2;e.forEach(({l:e,x:l,y:i},o)=>eE.push({n:e,ax:l,ay:i,id:p?"":D?e.d[1]?`${e.d[0]}  ${e.d[4]}% util`:`${e.d[4]}% util`:[`#${e.d[0]}`,I?"":e.d[5],e.d[3]?`${r(e.d[3])} CU`:""].filter(Boolean).join("  "),name:c(p?String(e.d[0]):e.d[1]||(D?String(e.d[0]):"Mesh partition trace"),42),al:1,hot:es===e||t.leaf===e,px:11,pr:1e8-o,dir:0,reach:0,fix:{x:a?n+d+44:n-d-44,y:s+31*o,side:a?"left":"right"}}))})}let m=es?.k==="leaf"&&es.w===a?es:t.leaf&&t.leaf.w===a?t.leaf:null;if(m&&u&&m.i<a.n&&!eE.some(e=>e.n===m)){let e=m.d,t=u[2*m.i],a=u[2*m.i+1];eE.push({n:m,ax:t,ay:a,id:p?"":D?String(e[0]):`#${e[0]}`,name:c(p?String(e[0]):e[1]||(D?String(e[0]):"Distributed task partition"),64),sub:p?"":D?`${e[4]}% parallel efficiency`:[e[5],e[2]?l[e[2]]:"",e[3]?`${r(e[3])} CU`:"",e[4]?`${e[4]} peer acks`:""].filter(Boolean).join("   "),subHot:!0,al:1,hot:!0,px:11.5,pr:0,dir:Math.atan2(a-i,t-n),reach:13})}}}else{!Q&&!ef()&&em()&&e_.push([20,X-176,352,X-22],[J-580,X-134,J-26,X-20]);let e=null;if(Q)for(let[t,a]of(e=new Map,s.footprint.current))e.set(t.cls,(e.get(t.cls)||0)+a.length);for(let a of g){let[s,l]=eg($,a.a),n=a===G,r=e?.get(a)||0,d=!e&&!!G&&G!==a&&G.shared.has(a);eE.push({n:a,ax:s,ay:l,name:"p"===W?c([...a.weaks].sort((e,t)=>t.count-e.count)[0]?.name||a.name,22):c(a.name,26),nameHot:n,px:12.5,pr:a.count,dir:a.a+ee,reach:eG(t)?38:13,sub:e?r?`${i(r)} on ${c(Q.name,20)}`:"no tasks on this node":d?`${i(G.shared.get(a))} co-executed with ${G.name}`:"p"===W?`${a.id}: ${o(a.weaks.length,"node")}`:o(a.count,F)+(a.hot?`, ${i(a.hot)} burst leases`:"")+(a.prog?.surface?`, ${i(a.prog.surface)} worker lanes`:""),subHot:e?r>0:d,al:er(a)*(e&&!r?.5:1),hot:n})}}if(((e,t)=>{if(z=[],"v"!==W||J<1280||t.cls||t.prog||!H.length)return;let[a,s]=ex(0,0),l=$*Y.s+214;for(let t of(u.strokeStyle=`rgba(${C},${.22*e})`,u.setLineDash([1,5]),[0,Math.PI]))u.beginPath(),u.arc(a,s,l,t-.5-.05,t+.5+.05),u.stroke();u.setLineDash([]),el.x>0&&34>Math.abs(Math.hypot(el.x-a,el.y-s)-l)||B||(U=(U+V*d/21e4)%d),H.forEach((t,n)=>{let r=(n*d/H.length+U)%d;r>Math.PI&&(r-=d);let i=Math.min(Math.abs(r),Math.PI-Math.abs(r));if(i>.5)return;let h=a+Math.cos(r)*l,u=s+Math.sin(r)*l,p=es===t;ez(t,h,u,p?15:12,e*Math.min(1,(.5-i)/.1),p),z.push({p:t,x:h,y:u}),p&&eE.push({n:t,ax:h,ay:u-15,name:c(t.name,28),nameHot:!0,sub:`${o(t.count,"task")}, click to inspect`,subHot:!0,al:1,hot:!0,px:11.5,pr:4e9,dir:-Math.PI/2,reach:8})})})(e,t),((e,t)=>{if(q=[],!eG(t))return;let[a,s]=ex(0,0),l=$*Y.s+15;el.x>0&&13>Math.abs(Math.hypot(el.x-a,el.y-s)-l)||B||(O=(O+V*d/3e5)%d),m.forEach((t,n)=>{let r=-Math.PI/2+n*d/m.length+O+ee,i=a+Math.cos(r)*l,o=s+Math.sin(r)*l,h=es===t,u=180*r/Math.PI+(Math.sin(r)>0?-90:90);eN(t.id,i,o+3,e*(h?1:.46),8.5,"center",h?S:C,[u,i,o]),q.push({c:t,x:i,y:o}),h&&eE.push({n:t,ax:i,ay:o,name:c(t.name||t.id,48),sub:"Active distributed job wave. Click for execution log.",subHot:!0,al:1,hot:!0,px:11.5,pr:5e9,dir:r,reach:30})})})(e,t),es?.k==="weak"&&es!==t.weak&&!eE.some(e=>e.n===es)){let e=es,t=eg(e.tip+5,e.a);eE.push({n:e,ax:t[0],ay:t[1],id:`${e.tag}  ${o(e.count,e.unit||F)}`,name:c(e.name,44),al:1,hot:!0,px:11.5,pr:0,dir:e.a+ee,reach:14})}})(Q,y);let e=`${Y.x.toFixed(2)}|${Y.y.toFixed(2)}|${Y.s.toFixed(4)}|${ee.toFixed(4)}|${Y.ax.toFixed(1)}|${Y.ay.toFixed(1)}|${J}x${X}|${eE.length}|${eI(es)}|${eI(y.leaf||y.weak||y.cls||y.prog)}|${Q.toFixed(2)}|${s.colPage.current}|${s.dataVer.current}|${y.weak?y.weak.bloom.toFixed(3):""}|${x}|${y.group?.id||""}`;if(e!==eD){eD=e,eW=[];let t=e_.length;eE.sort((e,t)=>Number(t.hot)-Number(e.hot)||t.pr-e.pr);for(let e=0;e<eE.length&&e<420;e++){let t=eA(eE[e]);t&&eW.push(t)}eT=eW.filter(e=>e.L.n).map(e=>({r:e.rect,n:e.L.n})),e_.length=t}for(let e of eW)eL(e)}(()=>{if(el.x>0&&!en){u.fillStyle=`rgba(${C},0.07)`,u.fillRect(el.x,0,1,X),u.fillRect(0,el.y,J,1);let[e,t]=eb(el.x,el.y),a=e=>(e<0?"-":"")+String(Math.abs(Math.round(e))).padStart(4,"0");es||eN(`x ${a(e)} y ${a(t)}`,Math.min(el.x+6,J-90),Math.min(el.y+13,X-6),.3,10)}for(let e=ev;e<eC;e++)e$[e].setAttribute("opacity","0");eC=ev})(),ec=requestAnimationFrame(eX)},eZ=t=>{en={x:t.clientX,y:t.clientY,cx:Y.x,cy:Y.y},er=!1,e.setPointerCapture(t.pointerId)},eQ=t=>{if(el={x:t.clientX,y:t.clientY},en){let a=t.clientX-en.x,s=t.clientY-en.y;Math.hypot(a,s)>4&&(er=!0),er&&(G.x=Y.x=en.cx-a/Y.s,G.y=Y.y=en.cy-s/Y.s,e.style.cursor="grabbing")}else es=eJ(t.clientX,t.clientY),e.style.cursor=es?"pointer":"grab"},e0=t=>{if(en&&!er){let e=eJ(t.clientX,t.clientY),a=s.focus.current;e?.k==="ring"?n.open(e.id):e&&!("weak"===e.k&&a.weak===e&&!a.leaf)?n.setFocus(e):!e&&ef()&&n.stepOut()}en=null,e.style.cursor="grab"},e1=e=>{e.preventDefault();let t=Math.max(.2*G.s,Math.min(9,G.s*Math.exp(-(.0016*e.deltaY)))),a=(e.clientX-Y.ax)/Y.s+Y.x,s=(e.clientY-Y.ay)/Y.s+Y.y;G.x=a-(e.clientX-G.ax)/t,G.y=s-(e.clientY-G.ay)/t,G.s=t},e2=()=>{el={x:-1,y:-1},es=null};return eM(),Object.assign(Y,G,{s:B?G.s:.9*G.s}),window.addEventListener("resize",eM),e.addEventListener("pointerdown",eZ),e.addEventListener("pointermove",eQ),e.addEventListener("pointerup",e0),e.addEventListener("pointerleave",e2),e.addEventListener("wheel",e1,{passive:!1}),ec=requestAnimationFrame(eX),window.__vg={cls:e=>{let t=g.find(t=>t.id===e);return t?eg(T.R1,t.a):null},weak:e=>{let t=b.find(t=>t.name===e);return t?t.bloom>.5?eg(t.discAt,t.a):eg((T.DOT0+t.tip)/2,t.a):null},leaf:(e,t)=>{let a=b.find(t=>t.name===e),s=a&&eH.get(a);return s?[s[2*t],s[2*t+1]]:null},prog:e=>{let t=eK.find(t=>t.p.name===e);if(t)return[t.x,t.y];let a=g.find(t=>t.prog?.name===e);return a?eg(T.R1,a.a):null},orbit:()=>z.map(e=>[e.p.name,e.x,e.y]),logos:()=>eK.length,core:e=>{if(!e)return eY.length;let t=eY.find(t=>t.n.id===e);return t?[t.x,t.y]:null},ring:()=>q.map(e=>[e.c.id,e.x,e.y]),weakOf:(e,t)=>{let a=b.find(a=>a.cls.id===e&&a.name===t);return a?a.bloom>.5?eg(a.discAt,a.a):eg((T.DOT0+a.tip)/2,a.a):null},state:()=>({s:Y.s,rot:Y.rot,hover:eI(es),settled:Math.abs(G.s-Y.s)<.003*Y.s&&.003>Math.abs(G.rot-Y.rot)&&Math.hypot(G.x-Y.x,G.y-Y.y)*Y.s<.6})},()=>{for(let t of(cancelAnimationFrame(ec),window.removeEventListener("resize",eM),e.removeEventListener("pointerdown",eZ),e.removeEventListener("pointermove",eQ),e.removeEventListener("pointerup",e0),e.removeEventListener("pointerleave",e2),e.removeEventListener("wheel",e1),e$))t.remove()}});
