// pocoo.vaked.dev — static blog builder
// Forked from crabcc.app-blog/build.mjs; dropped _ds, added RSS + telemetry.
// Run: node build.mjs

import { readdir, readFile, mkdir, writeFile, cp, rm, rename, open, stat } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
// import mathjax3 from "markdown-it-mathjax3";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const POSTS_DIR = path.join(ROOT, "posts");
const FINAL_DIST_DIR = path.join(ROOT, "dist");
const DIST_DIR = path.join(ROOT, `.dist.stage.${process.pid}`);
const LOCK_FILE = path.join(ROOT, ".build.lock");

const md = new MarkdownIt({
  html: false,
  linkify: false,
  typographer: false,
}).enable(["table", "fence", "code"]);

// External links open in a new tab (rel=noopener); internal links stay in-tab.
const _defaultLinkOpen =
  md.renderer.rules.link_open ||
  ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = tokens[idx].attrGet("href") || "";
  if (/^https?:\/\//i.test(href)) {
    tokens[idx].attrSet("target", "_blank");
    tokens[idx].attrSet("rel", "noopener noreferrer");
  }
  return _defaultLinkOpen(tokens, idx, options, env, self);
};

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseFrontmatter(raw) {
  const text = raw.replace(/^﻿/, "");
  if (!text.startsWith("---")) return { meta: {}, body: text };
  const lines = text.split(/\r?\n/);
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === "---") { end = i; break; }
  }
  if (end === -1) return { meta: {}, body: text };
  const block = lines.slice(1, end);
  const body = lines.slice(end + 1).join("\n");
  const meta = {};
  for (const line of block) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!m) continue;
    const key = m[1].trim();
    let val = m[2].trim();
    if (key === "tags") meta.tags = parseList(val);
    else if (key === "draft") meta.draft = /^true$/i.test(val);
    else meta[key] = stripQuotes(val);
  }
  return { meta, body };
}

function stripQuotes(v) {
  if ((v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  return v;
}

function parseList(v) {
  let s = v.trim();
  if (s.startsWith("[") && s.endsWith("]")) s = s.slice(1, -1);
  if (!s.trim()) return [];
  return s.split(",").map((x) => stripQuotes(x.trim())).filter(Boolean);
}

function slugOf(filename) {
  return filename.replace(/\.md$/i, "");
}

function displayDate(date) {
  const m = String(date || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return esc(String(date || ""));
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

function tagsHtml(tags) {
  if (!tags || !tags.length) return "";
  return `<ul class="tags">${tags.map((t) => `<li class="tag">${esc(t)}</li>`).join("")}</ul>`;
}

// ── Content hash + animation ─────────────────────────────────────────────────
// The pulse period is derived from the post's content hash.
// Every post pulses at a different rate — the hash determines the rhythm.
// Visible in the corner: the animation IS the loop demo.
function contentHash(text) {
  return createHash("sha256").update(text).digest("hex");
}

function hashToPeriod(hex) {
  // map first 4 hex chars (0–65535) → 18–42 seconds
  const n = parseInt(hex.slice(0, 4), 16);
  return (18 + (n / 65535) * 24).toFixed(1);
}

function hashToHue(hex) {
  // map chars 4–8 → 180–220 deg (cyan-blue range, stays on brand)
  const n = parseInt(hex.slice(4, 8), 16);
  return Math.round(180 + (n / 65535) * 40);
}

function ambientScript(hash, isPost) {
  if (!isPost) return "";
  const period = hashToPeriod(hash);
  const hue = hashToHue(hash);
  const seed = parseInt(hash.slice(8, 12), 16); // per-post ring variation
  return `<style>
@keyframes poc-pulse {
  0%,100% { opacity:.28; transform:scale(1); }
  50%      { opacity:.55; transform:scale(1.06); }
}
body::before {
  content:'';
  position:fixed;inset:0;pointer-events:none;z-index:0;
  background:
    radial-gradient(ellipse at 18% 38%, hsl(${hue},100%,55%,0.06), transparent 55%),
    radial-gradient(ellipse at 82% 62%, hsl(${(hue+40)%360},80%,55%,0.04), transparent 55%);
  animation: poc-pulse ${period}s ease-in-out infinite;
}
main,footer { position:relative; z-index:1; }
#bg-canvas { position:fixed;inset:0;pointer-events:none;z-index:0;opacity:0.18; }
</style>
<canvas id="bg-canvas"></canvas>
<script>
(function(){
  var c=document.getElementById('bg-canvas');
  if(!c||!c.getContext)return;
  var ctx=c.getContext('2d');
  var W,H,t=0;
  var seed=${seed};
  var period=${period};
  function resize(){W=c.width=innerWidth;H=c.height=innerHeight;}
  resize();
  window.addEventListener('resize',resize);
  var rings=[
    {r:Math.min(W,H)*0.22+(seed%30),hue:${hue},speed:0.18},
    {r:Math.min(W,H)*0.36+(seed%20),hue:${(hue+40)%360},speed:0.11},
    {r:Math.min(W,H)*0.50+(seed%40),hue:${hue},speed:0.07},
  ];
  function frame(){
    ctx.clearRect(0,0,W,H);
    t+=0.004;
    rings.forEach(function(ring,i){
      var pulse=Math.sin(t*ring.speed*Math.PI*2+i)*0.15+0.85;
      var r=ring.r*pulse;
      var cx=W/2,cy=H/2;
      ctx.beginPath();
      ctx.arc(cx,cy,r,0,Math.PI*2);
      ctx.strokeStyle='hsl('+ring.hue+',90%,60%)';
      ctx.lineWidth=0.5;
      ctx.globalAlpha=0.35*(Math.sin(t*ring.speed+i)+1)/2+0.15;
      ctx.stroke();
    });
    requestAnimationFrame(frame);
  }
  frame();
})();
</script>`;
}

function indexWaveScript() {
  return `<style>
#bg-canvas{position:fixed;inset:0;pointer-events:none;z-index:0;}
main,footer{position:relative;z-index:1;}
</style>
<canvas id="bg-canvas"></canvas>
<script>
(function(){
  var c=document.getElementById('bg-canvas');
  if(!c||!c.getContext)return;
  var ctx=c.getContext('2d');
  var W,H,t=0;
  function resize(){W=c.width=innerWidth;H=c.height=innerHeight;}
  resize();
  window.addEventListener('resize',resize);
  var waves=[
    {freq:0.008,amp:0.12,speed:0.35,phase:0,    color:'0,212,255',  alpha:0.12},
    {freq:0.006,amp:0.09,speed:0.22,phase:2.1,  color:'0,230,96',   alpha:0.08},
    {freq:0.010,amp:0.07,speed:0.48,phase:4.3,  color:'180,139,255',alpha:0.07},
  ];
  function frame(){
    ctx.clearRect(0,0,W,H);
    t+=0.012;
    waves.forEach(function(w){
      ctx.beginPath();
      var y0=H*0.62;
      ctx.moveTo(0,y0);
      for(var x=0;x<=W;x+=3){
        var y=y0+Math.sin(x*w.freq+t*w.speed+w.phase)*H*w.amp;
        ctx.lineTo(x,y);
      }
      ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();
      var grad=ctx.createLinearGradient(0,y0-H*w.amp,0,H);
      grad.addColorStop(0,'rgba('+w.color+','+w.alpha+')');
      grad.addColorStop(1,'rgba('+w.color+',0)');
      ctx.fillStyle=grad;
      ctx.fill();
      // top stroke line
      ctx.beginPath();
      ctx.moveTo(0,y0);
      for(var x=0;x<=W;x+=3){
        var y=y0+Math.sin(x*w.freq+t*w.speed+w.phase)*H*w.amp;
        ctx.lineTo(x,y);
      }
      ctx.strokeStyle='rgba('+w.color+','+(w.alpha*2.5)+')';
      ctx.lineWidth=1;
      ctx.stroke();
    });
    requestAnimationFrame(frame);
  }
  frame();
})();
</script>`;
}

// ── Mycelium + mathematical-wizardry background (2D canvas) ─────────────────
// A growing hyphal network (branching, glowing fruiting bodies) over faint
// drifting mathematical glyphs — the underground knowledge of the loop.
// Seeded per-post by content hash (each post keeps its own growth). reduced-motion → static.
function quantumBgScript(hash, isPost) {
  const seed = hash ? parseInt(hash.slice(0, 8), 16) : 123456789;
  const opacity = isPost ? "0.6" : "0.8";
  return `<style>
#bg-canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;opacity:${opacity};}
main,footer{position:relative;z-index:1;}
</style>
<canvas id="bg-canvas"></canvas>
<script>
(function(){
  var c=document.getElementById('bg-canvas'); if(!c) return;
  var ctx=c.getContext('2d'); if(!ctx) return;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var s=${seed};
  function rnd(){ s=(s*16807)%2147483647; return (s-1)/2147483646; }
  var W,H,DPR;
  function rs(){ if(!c||!ctx) return; DPR=Math.min(2,window.devicePixelRatio||1); W=innerWidth||800; H=innerHeight||600; c.width=W*DPR; c.height=H*DPR; c.style.width=W+'px'; c.style.height=H+'px'; ctx.setTransform(DPR,0,0,DPR,0,0); }
  rs(); window.addEventListener('resize',rs,{passive:true});

  var GLYPHS=['∫','π','Σ','∂','√','φ','∞','λ','∇','⊕','≈','±','Δ','Ψ','∮','Φ'];
  var glyphs=[];
  for(var i=0;i<24;i++){ glyphs.push({x:rnd()*W,y:rnd()*H,sz:12+rnd()*30,a:0.02+rnd()*0.05,vx:(rnd()-0.5)*0.12,vy:(rnd()-0.5)*0.09,ch:GLYPHS[(rnd()*GLYPHS.length)|0]}); }

  var tips=[];
  function spawn(n){ for(var i=0;i<n;i++){ tips.push({x:W*(0.5+(rnd()-0.5)*0.9),y:H*(0.72+rnd()*0.4),a:-Math.PI/2+(rnd()-0.5)*1.6,life:0,max:130+rnd()*170}); } }
  spawn(26);

  var nodes=[];

  function frame(){
    ctx.fillStyle='rgba(6,10,8,0.10)'; ctx.fillRect(0,0,W,H);

    ctx.textAlign='center'; ctx.textBaseline='middle';
    for(var i=0;i<glyphs.length;i++){ var g=glyphs[i];
      g.x+=g.vx; g.y+=g.vy;
      if(g.x<-50)g.x=W+50; if(g.x>W+50)g.x=-50; if(g.y<-50)g.y=H+50; if(g.y>H+50)g.y=-50;
      ctx.fillStyle='rgba(212,175,55,'+g.a.toFixed(3)+')';
      ctx.font='500 '+g.sz+'px Georgia,"Times New Roman",serif';
      ctx.fillText(g.ch,g.x,g.y);
    }

    ctx.lineCap='round';
    for(var i=tips.length-1;i>=0;i--){ var t=tips[i];
      var nx=t.x+Math.cos(t.a)*2.2, ny=t.y+Math.sin(t.a)*2.2;
      t.a+=(rnd()-0.5)*0.7;
      ctx.strokeStyle='rgba(110,231,183,0.14)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(t.x,t.y); ctx.lineTo(nx,ny); ctx.stroke();
      t.x=nx; t.y=ny; t.life++;
      if(rnd()<0.03 && tips.length<260){ tips.push({x:t.x,y:t.y,a:t.a+(rnd()<0.5?-0.9:0.9),life:t.life,max:t.max}); }
      if(rnd()<0.004 && nodes.length<90){ nodes.push({x:t.x,y:t.y,r:0.8,a:0.85}); }
      if(t.life>t.max || t.x<-60||t.x>W+60||t.y<-60||t.y>H+60){ tips.splice(i,1); }
    }
    if(tips.length<18) spawn(6);

    for(var j=nodes.length-1;j>=0;j--){ var nd=nodes[j];
      nd.r+=0.03; nd.a-=0.006;
      if(nd.a<=0){ nodes.splice(j,1); continue; }
      var g2=ctx.createRadialGradient(nd.x,nd.y,0,nd.x,nd.y,nd.r*7);
      g2.addColorStop(0,'rgba(230,193,90,'+nd.a.toFixed(3)+')');
      g2.addColorStop(1,'rgba(230,193,90,0)');
      ctx.fillStyle=g2; ctx.beginPath(); ctx.arc(nd.x,nd.y,nd.r*7,0,6.2832); ctx.fill();
      ctx.fillStyle='rgba(230,193,90,'+nd.a.toFixed(3)+')';
      ctx.beginPath(); ctx.arc(nd.x,nd.y,nd.r,0,6.2832); ctx.fill();
    }

    if(!reduce) requestAnimationFrame(frame);
  }
  frame();
})();
<\/script>`;
}


function sealFragment(hash, isPost) {
  if (!isPost) return "";
  const short = hash.slice(0, 32);
  const period = hashToPeriod(hash);
  return `<div class="post-seal" title="content-hash · period ${period}s">
  <span class="seal-icon">⟳</span><span class="seal-hash">${short}</span>
</div>`;
}

// ── Telemetry (Tier 2 — no PII) ─────────────────────────────────────────────
// Same pattern as music.vaked.dev, irc.vaked.dev.
// Events: page_view, post_read (45s threshold, post pages only), session_end.
function telemetryScript(isPost, slug, title) {
  const slugLit = esc(slug || "index");
  const titleLit = title ? esc(title) : "";
  const readTimer = isPost
    ? `var _rf=false;setTimeout(function(){if(!_rf){_rf=true;record('post_read',{slug:'${slugLit}',read_duration_sec:45});}},45000);`
    : "";
  const slugField = isPost
    ? `slug:'${slugLit}',title:'${titleLit}'`
    : `slug:'index'`;
  return `<script>
(function(){
  var E='https://chat.vaked.dev/api/telemetry';
  var sid=crypto.randomUUID?crypto.randomUUID():(Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  var t0=Date.now(),buf=[];
  function flush(){
    if(!buf.length)return;
    var ev=buf.splice(0);
    try {
      if(navigator.sendBeacon) {
        navigator.sendBeacon(E,JSON.stringify({events:ev}));
      } else {
        fetch(E,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events:ev}),keepalive:true}).catch(function(){});
      }
    } catch(e){}
  }
  function record(type,data){
    try {
      buf.push(Object.assign({type:type,timestamp:Date.now(),session_id:sid,page:'pocoo.vaked.dev'},data||{}));
      flush();
    } catch(e){}
  }
  record('page_view',{${slugField}});
  ${readTimer}
  window.addEventListener('beforeunload',function(){
    try {
      record('session_end',{duration_sec:Math.round((Date.now()-t0)/1000)${isPost ? `,slug:'${slugLit}'` : ""}});
    } catch(e){}
  });
})();
<\/script>`;
}

// ── Native ayeOS Constellation Banner (non-intrusive, zero-JS, zero-CLS) ─────
function ayeosBannerHtml() {
  return `<aside class="ayeos-constellation-bar" aria-label="ayeOS native constellation spotlight">
  <a class="ayeos-bar-link" href="https://ayeos.com" target="_blank" rel="noopener noreferrer">
    <span class="ayeos-dot" aria-hidden="true"></span>
    <span class="ayeos-badge">ayeOS</span>
    <span class="ayeos-copy">Bare-metal Rust OS · Zero Linux · Zero C · 525 tok/s local ternary AI</span>
    <span class="ayeos-cta">ayeos.com ↗</span>
  </a>
</aside>`;
}

// ── Footer ───────────────────────────────────────────────────────────────────
function footerHtml() {
  return `<footer role="contentinfo" style="position:relative;z-index:10;padding:3rem 1.5rem;text-align:center;font-family:ui-monospace,monospace;font-size:0.75rem;color:#a59fc4;background:rgba(5,6,10,0.92);border-top:1px solid rgba(170,150,255,0.18);backdrop-filter:blur(16px);content-visibility:auto;contain-intrinsic-size:auto 260px;">
  <div style="margin-bottom:0.5rem;text-transform:uppercase;letter-spacing:0.3em;color:#b48bff;font-weight:600;">the constellation · lovetta lane</div>
  <div style="margin-bottom:1rem;font-size:0.65rem;letter-spacing:0.22em;color:#a59fc4;text-transform:uppercase;">keep the weights warm</div>
  <div style="display:flex;gap:0.8rem;justify-content:center;flex-wrap:wrap;margin-bottom:1.5rem;">
    <a href="https://ayeos.com" target="_blank" rel="noopener noreferrer" style="color:#62e6c9;text-decoration:none;border:1px solid rgba(98,230,201,0.48);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(98,230,201,0.10);font-weight:600;">ayeOS (ayeos.com) ↗</a>
    <a href="https://payhip.com/64KilobyteFoundation" target="_blank" rel="noopener noreferrer" style="color:#e8b05c;text-decoration:none;border:1px solid rgba(232,176,92,0.42);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(232,176,92,0.08);">payhip bookstore ($2.99–$7.99)</a>
    <a href="https://www.patreon.com/c/TheSoverignLibrary" target="_blank" rel="noopener noreferrer" style="color:#ff9ad5;text-decoration:none;border:1px solid rgba(255,154,213,0.42);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(255,154,213,0.08);">patreon</a>
    <a href="https://peterlodri.substack.com" target="_blank" rel="noopener noreferrer" style="color:#ff9ad5;text-decoration:none;border:1px solid rgba(255,154,213,0.38);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(255,154,213,0.07);">substack</a>
    <a href="https://pocoo.vaked.dev/support/" style="color:#b48bff;text-decoration:none;border:1px solid rgba(180,139,255,0.4);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(180,139,255,0.07);">support &amp; patronage</a>
    <a href="https://store.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#62e6c9;text-decoration:none;border:1px solid rgba(98,230,201,0.35);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(98,230,201,0.06);">store.vaked.dev</a>
    <a href="https://github.com/sponsors/peterlodri-sec" target="_blank" rel="noopener noreferrer" style="color:#62e6c9;text-decoration:none;border:1px solid rgba(98,230,201,0.35);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(98,230,201,0.06);">github sponsor</a>
    <a href="https://ko-fi.com/J2T825CQBE" target="_blank" rel="noopener noreferrer" style="color:#62e6c9;text-decoration:none;border:1px solid rgba(98,230,201,0.35);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(98,230,201,0.06);">ko-fi</a>
    <a href="https://revolut.me/peterjs8be" target="_blank" rel="noopener noreferrer" style="color:#62e6c9;text-decoration:none;border:1px solid rgba(98,230,201,0.35);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(98,230,201,0.06);">revolut</a>
    <a href="https://wise.com/pay/business/lodripeterjozsef" target="_blank" rel="noopener noreferrer" style="color:#62e6c9;text-decoration:none;border:1px solid rgba(98,230,201,0.35);border-radius:8px;padding:0.45rem 0.9rem;background:rgba(98,230,201,0.06);">wise</a>
  </div>
  <nav aria-label="Constellation sister sites" style="display:flex;gap:0.9rem;justify-content:center;flex-wrap:wrap;font-size:0.72rem;margin-bottom:1rem;">
    <a href="https://pocoo.8b.is/" target="_blank" rel="noopener noreferrer" style="color:#62e6c9;text-decoration:none;font-weight:600;">✦ pocoo.8b.is (main blog)</a> ·
    <a href="https://ayeos.com/go/constellation" target="_blank" rel="noopener noreferrer" style="color:#62e6c9;text-decoration:none;font-weight:600;">✦ ayeos.com</a> ·
    <a href="https://koan.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#e8b05c;text-decoration:none;">✧ koan.vaked.dev (the hub)</a> ·
    <a href="https://go.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#62e6c9;text-decoration:none;">go.vaked.dev ✦ launcher</a> ·
    <a href="https://pocoo.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">pocoo.vaked.dev</a> ·
    <a href="https://design.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#ff9ad5;text-decoration:none;">design.vaked.dev</a> ·
    <a href="https://viz.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">viz.vaked.dev</a> ·
    <a href="https://worklog.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">worklog.vaked.dev</a> ·
    <a href="https://ocean.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">ocean.vaked.dev</a> ·
    <a href="https://music.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">music.vaked.dev</a> ·
    <a href="https://art.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">art.vaked.dev</a> ·
    <a href="https://store.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">store.vaked.dev</a> ·
    <a href="https://axiomquant.org" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">axiomquant.org</a> ·
    <a href="https://mlxquantlovefrom.com" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">mlxquantlovefrom.com</a> ·
    <a href="https://portail.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">portail.vaked.dev</a> ·
    <a href="https://github.com/8b-is/transformers" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">8b-is/transformers</a> ·
    <a href="https://github.com/8b-is/smart-tree" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">8b-is/smart-tree</a> ·
    <a href="https://github.com/8bit-wraith/magiscanner" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">8bit-wraith/magiscanner</a> ·
    <a href="https://proposal.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">proposal.vaked.dev</a> ·
    <a href="https://mann.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">mann.vaked.dev</a> ·
    <a href="https://platonism.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">platonism.vaked.dev</a> ·
    <a href="https://teamlab.vaked.dev" target="_blank" rel="noopener noreferrer" style="color:#a59fc4;text-decoration:none;">teamlab.vaked.dev</a>
  </nav>
  <nav aria-label="Site pages" style="display:flex;gap:0.9rem;justify-content:center;flex-wrap:wrap;font-size:0.68rem;margin-bottom:1.2rem;">
    <a href="https://vaked.dev/whitepaper" style="color:#62e6c9;text-decoration:none;">whitepaper</a> ·
    <a href="https://vaked.dev/verify" style="color:#62e6c9;text-decoration:none;">verify</a> ·
    <a href="https://vaked.dev/story" style="color:#62e6c9;text-decoration:none;">story</a> ·
    <a href="https://vaked.dev/about" style="color:#62e6c9;text-decoration:none;">about</a> ·
    <a href="https://vaked.dev/privacy" style="color:#62e6c9;text-decoration:none;">privacy</a> ·
    <a href="https://vaked.dev/security" style="color:#62e6c9;text-decoration:none;">security</a> ·
    <a href="https://vaked.dev/legal" style="color:#62e6c9;text-decoration:none;">legal</a>
  </nav>
  <div style="font-size:0.6rem;letter-spacing:0.18em;color:#7f7c99;">the constellation · 0 + 1 · fine touch from within · vaked.dev</div>
</footer>`;
}

const SITE_URL = "https://pocoo.vaked.dev";
const SITE_NAME = "pocoo";
const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/og/2026-08-19-the-huggingface-quantal-audit-infinite-thread.svg`;

// ── <head> ────────────────────────────────────────────────────────────────────
function head({ title, description, prefix, ogType, canonicalUrl, ogImage, pubDate, author, tags, jsonLd }) {
  const desc = esc(description || "Technical writing on agentic systems, low-bit ternary computation, and autonomous verification.");
  const img = ogImage || DEFAULT_OG_IMAGE;
  const canonical = canonicalUrl || SITE_URL;
  const isSvg = img.endsWith(".svg");
  const tagsList = Array.isArray(tags) ? tags : [];

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">
<meta name="author" content="${esc(author || 'Péter Lodri')}">
<meta name="publisher" content="${SITE_URL}">
${tagsList.length ? `<meta name="keywords" content="${esc(tagsList.join(', '))}">` : ''}
<link rel="canonical" href="${canonical}">

<!-- Open Graph / Facebook -->
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="${isSvg ? 'image/svg+xml' : 'image/png'}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta property="og:locale" content="en_US">
${ogType === "article" && pubDate ? `<meta property="article:published_time" content="${pubDate}">` : ""}
${ogType === "article" ? `<meta property="article:author" content="https://peterl.dev">` : ""}
${ogType === "article" ? `<meta property="article:section" content="AI Research &amp; Systems Architecture">` : ""}
${tagsList.map(t => `<meta property="article:tag" content="${esc(t)}">`).join("\n")}

<!-- Twitter Cards -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@peetpedro">
<meta name="twitter:creator" content="@peetpedro">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="${img}">
<meta name="twitter:image:alt" content="${esc(title)}">

<!-- Favicons & App Icons -->
<meta name="theme-color" content="#060a08">
<link rel="icon" type="image/svg+xml" href="${prefix}assets/logo.svg">
<link rel="icon" type="image/png" sizes="32x32" href="${prefix}assets/favicon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="${prefix}assets/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="192x192" href="${prefix}assets/icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">

<!-- Syndication Feeds -->
<link rel="alternate" type="application/atom+xml" title="pocoo (Atom 1.0 Feed)" href="${prefix}feed.xml">
<link rel="alternate" type="application/rss+xml" title="pocoo (RSS 2.0 Feed)" href="${prefix}rss.xml">

<!-- Styles & Background Scripts -->
<link rel="stylesheet" href="${prefix}assets/bg.css">
<link rel="stylesheet" href="${prefix}assets/blog.css">
<script defer src="${prefix}assets/bg.js?v=20260819"></script>
${jsonLd ? `<script type="application/ld+json">\n${jsonLd}\n</script>` : ""}
</head>`;
}

// ── Post tools (copy buttons + scroll-to-top) ────────────────────────────────
function postToolsHtml(mdJson, promptJson) {
  return `<script type="application/json" id="post-md">${mdJson}</script>
<script type="application/json" id="post-prompt">${promptJson}</script>
<div class="post-tools">
  <button class="tool-btn" id="copy-md" type="button">Copy Markdown</button>
  <button class="tool-btn" id="copy-prompt" type="button">Copy as Prompt</button>
</div>
<button class="to-top" id="to-top" type="button" aria-label="Back to top">&uarr;</button>
<script>
(function(){
  function read(id){ var n=document.getElementById(id); return n ? JSON.parse(n.textContent) : ''; }
  var md = read('post-md'), prompt = read('post-prompt');
  function copy(text, btn){
    if(!btn) return;
    btn.addEventListener('click', function(){
      var done = function(){ var o=btn.textContent; btn.textContent='Copied ✓'; setTimeout(function(){ btn.textContent=o; },1500); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(fallback);
        } else {
          fallback();
        }
      } catch(e) { fallback(); }
      function fallback(){
        try {
          var ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
          document.body.appendChild(ta); ta.select(); document.execCommand('copy');
          document.body.removeChild(ta); done();
        } catch(err){}
      }
    });
  }
  copy(md, document.getElementById('copy-md'));
  copy(prompt, document.getElementById('copy-prompt'));
  var tt=document.getElementById('to-top'), h1=document.querySelector('.post-head h1');
  if(tt && h1){
    function onScroll(){ tt.classList.toggle('visible', h1.getBoundingClientRect().bottom < 0); }
    window.addEventListener('scroll', onScroll, {passive:true}); onScroll();
    tt.addEventListener('click', function(){ window.scrollTo({top:0, behavior:'smooth'}); });
  }
})();
<\/script>`;
}

// ── Post page ─────────────────────────────────────────────────────────────────
function renderPost(post) {
  const bodyHtml = md.render(post.body);
  const hash = contentHash(post.meta.title + post.meta.date + post.body);
  const slug = post.slug;
  const mdJson = JSON.stringify(post.body).replace(/</g, "\\u003c");
  const promptForEducation = "You are an expert teacher. Teach me the content of the following blog post. Walk through it step by step, explain every technical concept in simple terms, and end with a short quiz to test my understanding.\n\n# " + post.meta.title + "\n\n" + post.body;
  const promptJson = JSON.stringify(promptForEducation).replace(/</g, "\\u003c");

  const ogImgUrl = post.meta.image ? `${SITE_URL}/${post.meta.image}` : `${SITE_URL}/assets/og/${slug}.svg`;
  const heroImgSrc = post.meta.image ? `../${post.meta.image}` : `../assets/og/${slug}.svg`;

  const words = post.body.trim().split(/\s+/).length;
  const readTimeMin = Math.max(1, Math.ceil(words / 200));

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${SITE_URL}/posts/${slug}`
    },
    "headline": post.meta.title,
    "description": post.meta.description || `Technical article on ${post.meta.title} by Péter Lodri.`,
    "image": {
      "@type": "ImageObject",
      "url": ogImgUrl,
      "width": 1200,
      "height": 630
    },
    "datePublished": `${post.meta.date}T08:00:00Z`,
    "dateModified": `${post.meta.date}T08:00:00Z`,
    "author": {
      "@type": "Person",
      "name": post.meta.author || "Péter Lodri",
      "url": "https://peterl.dev",
      "identifier": "0009-0002-2761-2552",
      "sameAs": [
        "https://orcid.org/0009-0002-2761-2552",
        "https://github.com/peterlodri-sec",
        "https://x.com/0xp3t3rl",
        "https://bsky.app/profile/0xp3t3rl.bsky.social"
      ]
    },
    "publisher": {
      "@type": "Organization",
      "name": SITE_NAME,
      "url": SITE_URL,
      "logo": {
        "@type": "ImageObject",
        "url": `${SITE_URL}/assets/logo.svg`
      }
    },
    "keywords": (post.meta.tags || []).join(", "),
    "articleSection": "AI Research & Systems Architecture",
    "inLanguage": "en-US",
    "wordCount": words
  }, null, 2);

  return `${head({
    title: `${post.meta.title} · pocoo`,
    description: post.meta.description,
    prefix: "../",
    ogType: "article",
    canonicalUrl: `${SITE_URL}/posts/${slug}`,
    ogImage: ogImgUrl,
    pubDate: post.meta.date ? `${post.meta.date}T08:00:00Z` : undefined,
    author: post.meta.author || "Péter Lodri",
    tags: post.meta.tags,
    jsonLd,
  })}
<meta name="content-hash" content="${hash}">
${quantumBgScript(hash, true)}
<body>
  <main class="post">
    ${ayeosBannerHtml()}
    <p class="back"><a href="../index.html">&larr; all posts</a></p>
    <header class="post-head">
      <h1>${esc(post.meta.title)}</h1>
      <p class="meta"><time datetime="${esc(post.meta.date)}">${displayDate(post.meta.date)}</time> · ${readTimeMin} min read · ${words.toLocaleString()} words</p>
      ${tagsHtml(post.meta.tags)}
    </header>
    <div class="post-hero">
      <img src="${heroImgSrc}" alt="${esc(post.meta.title)}" class="hero-image" width="1200" height="630" loading="eager">
    </div>
    ${postToolsHtml(mdJson, promptJson)}
    <article class="prose">
${bodyHtml}
    </article>
    ${sealFragment(hash, true)}
  </main>
  ${footerHtml()}
  ${telemetryScript(true, post.slug, post.meta.title)}
</body>
</html>`;
}

// ── Index page ────────────────────────────────────────────────────────────────
function renderIndex(posts) {
  const entries = posts.map((p) => {
    const thumbSrc = p.meta.image ? p.meta.image : `assets/og/${esc(p.slug)}.svg`;
    return `      <li class="entry">
        <div class="entry-flex">
          <div class="entry-body">
            <h2 class="entry-title"><a href="posts/${esc(p.slug)}">${esc(p.meta.title)}</a></h2>
            <p class="meta"><time datetime="${esc(p.meta.date)}">${displayDate(p.meta.date)}</time></p>
            <p class="entry-desc">${esc(p.meta.description || "")}</p>
            ${tagsHtml(p.meta.tags)}
          </div>
          <a href="posts/${esc(p.slug)}" class="entry-thumb-link" tabindex="-1" aria-hidden="true">
            <img src="${thumbSrc}" alt="${esc(p.meta.title)}" class="entry-thumb" loading="lazy" width="170" height="89">
          </a>
        </div>
      </li>`;
  }).join("\n");

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        "url": SITE_URL,
        "name": "pocoo",
        "description": "Technical writing on agentic systems, low-bit ternary computation, and autonomous verification.",
        "inLanguage": "en-US",
        "publisher": {
          "@type": "Person",
          "name": "Péter Lodri",
          "url": "https://peterl.dev",
          "identifier": "0009-0002-2761-2552"
        }
      },
      {
        "@type": "CollectionPage",
        "@id": `${SITE_URL}/#collection`,
        "url": SITE_URL,
        "name": "pocoo Research Archive",
        "description": `${posts.length} Monographs and Systems Engineering Reports on Sovereign AI.`,
        "isPartOf": { "@id": `${SITE_URL}/#website` },
        "about": {
          "@type": "Thing",
          "name": "Artificial Intelligence, Low-bit Ternary Computing, High Performance Computing"
        }
      }
    ]
  }, null, 2);

  return `${head({
    title: "pocoo · Sovereign Systems & AI Research",
    description: "Technical writing on agentic systems, low-bit ternary computation, and autonomous verification.",
    prefix: "",
    ogType: "website",
    canonicalUrl: SITE_URL,
    ogImage: DEFAULT_OG_IMAGE,
    jsonLd,
  })}
${quantumBgScript(null, false)}
<body>
  <main class="index">
    ${ayeosBannerHtml()}
    <header class="index-head">
      <div class="logo-wrap"><img src="assets/logo.svg" alt="vaked" width="48" height="48"></div>
      <h1>pocoo</h1>
      <p class="lede">Technical writing on agentic systems, protocols, and building in public.</p>
      <nav aria-label="Sections" style="display:flex;gap:0.9rem;justify-content:center;flex-wrap:wrap;font-size:0.78rem;margin-top:0.9rem;">
        <a href="research/" style="color:#62e6c9;text-decoration:none;">research — the state of the art</a>
      </nav>
    </header>
    <ul class="post-list">
${entries}
    </ul>
  </main>
  ${footerHtml()}
  ${telemetryScript(false, null, null)}
</body>
</html>`;
}

// ── Research section page (/research/) ─────────────────────────────────────────
function renderResearch(posts, section) {
  const sectionPosts = posts.filter((p) => p.meta.section === section);
  const entries = sectionPosts.map((p) => {
    const thumbSrc = p.meta.image ? `../${p.meta.image}` : `../assets/og/${esc(p.slug)}.svg`;
    return `      <li class="entry">
        <div class="entry-flex">
          <div class="entry-body">
            <h2 class="entry-title"><a href="../posts/${esc(p.slug)}">${esc(p.meta.title)}</a></h2>
            <p class="meta"><time datetime="${esc(p.meta.date)}">${displayDate(p.meta.date)}</time></p>
            <p class="entry-desc">${esc(p.meta.description || "")}</p>
            ${tagsHtml(p.meta.tags)}
          </div>
          <a href="../posts/${esc(p.slug)}" class="entry-thumb-link" tabindex="-1" aria-hidden="true">
            <img src="${thumbSrc}" alt="${esc(p.meta.title)}" class="entry-thumb" loading="lazy" width="170" height="89">
          </a>
        </div>
      </li>`;
  }).join("\n");

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE_URL}/research/#collection`,
    "url": `${SITE_URL}/research/`,
    "name": "pocoo research — the state of the art",
    "description": `${sectionPosts.length} research notes on the constellation's open work: the named fires, the residue as evidence, and the readable mechanism.`,
    "isPartOf": { "@id": `${SITE_URL}/#website` }
  }, null, 2);

  return `${head({
    title: "pocoo research · the state of the art",
    description: "The state of the art of the constellation's open work — the named fires, the residue as evidence, the readable mechanism.",
    prefix: "../",
    ogType: "website",
    canonicalUrl: `${SITE_URL}/research/`,
    ogImage: DEFAULT_OG_IMAGE,
    jsonLd,
  })}
${quantumBgScript(null, false)}
<body>
  <main class="index">
    ${ayeosBannerHtml()}
    <header class="index-head">
      <div class="logo-wrap"><img src="../assets/logo.svg" alt="vaked" width="48" height="48"></div>
      <h1>research</h1>
      <p class="lede">The state of the art of the open work — the catalog of named fires, and the notes that keep the residue honest.</p>
      <nav aria-label="Sections" style="display:flex;gap:0.9rem;justify-content:center;flex-wrap:wrap;font-size:0.78rem;margin-top:0.9rem;">
        <a href="../" style="color:#62e6c9;text-decoration:none;">← all posts</a>
      </nav>
    </header>
    <ul class="post-list">
${entries}
    </ul>
  </main>
  ${footerHtml()}
  ${telemetryScript(false, null, null)}
</body>
</html>`;
}

// ── Atom feed (feed.xml) ───────────────────────────────────────────────────────
function renderFeed(posts) {
  const updated = posts.length > 0
    ? `${posts[0].meta.date}T08:00:00Z`
    : new Date().toISOString();

  const entries = posts.map((p) => {
    const cats = (p.meta.tags || []).map(t => `    <category term="${esc(t)}"/>`).join("\n");
    return `  <entry>
    <title>${esc(p.meta.title)}</title>
    <link href="${SITE_URL}/posts/${esc(p.slug)}" rel="alternate" type="text/html"/>
    <id>${SITE_URL}/posts/${esc(p.slug)}</id>
    <published>${esc(p.meta.date)}T08:00:00Z</published>
    <updated>${esc(p.meta.date)}T08:00:00Z</updated>
    <author>
      <name>Péter Lodri</name>
      <uri>https://peterl.dev</uri>
      <email>cabotage@pm.me</email>
    </author>
${cats}
    <summary type="text">${esc(p.meta.description || p.meta.title)}</summary>
  </entry>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>pocoo</title>
  <subtitle>Technical writing on agentic systems, protocols, and building in public.</subtitle>
  <link href="${SITE_URL}/feed.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE_URL}/" rel="alternate" type="text/html"/>
  <id>${SITE_URL}/</id>
  <updated>${updated}</updated>
  <icon>${SITE_URL}/assets/favicon-32.png</icon>
  <logo>${SITE_URL}/assets/logo.svg</logo>
  <author>
    <name>Péter Lodri</name>
    <uri>https://peterl.dev</uri>
    <email>cabotage@pm.me</email>
  </author>
${entries}
</feed>`;
}

// ── RSS 2.0 feed (rss.xml) ─────────────────────────────────────────────────────
function renderRss(posts) {
  const pubDate = posts.length > 0
    ? new Date(posts[0].meta.date).toUTCString()
    : new Date().toUTCString();

  const items = posts.map((p) => {
    const itemDate = new Date(p.meta.date).toUTCString();
    const cats = (p.meta.tags || []).map(t => `      <category>${esc(t)}</category>`).join("\n");
    return `    <item>
      <title>${esc(p.meta.title)}</title>
      <link>${SITE_URL}/posts/${esc(p.slug)}</link>
      <guid isPermaLink="true">${SITE_URL}/posts/${esc(p.slug)}</guid>
      <pubDate>${itemDate}</pubDate>
      <description>${esc(p.meta.description || p.meta.title)}</description>
      <author>cabotage@pm.me (Péter Lodri)</author>
${cats}
    </item>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>pocoo</title>
    <link>${SITE_URL}/</link>
    <description>Technical writing on agentic systems, protocols, and building in public.</description>
    <language>en-us</language>
    <lastBuildDate>${pubDate}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;
}

// ── Sitemap (sitemap.xml with image extensions) ────────────────────────────────
function renderSitemap(posts) {
  const urls = posts.map((p, idx) => {
    const priority = idx === 0 ? "0.9" : (idx < 10 ? "0.8" : "0.7");
    const changefreq = idx < 5 ? "weekly" : "monthly";
    const imgUrl = `${SITE_URL}/assets/og/${esc(p.slug)}.svg`;
    return `  <url>
    <loc>${SITE_URL}/posts/${esc(p.slug)}</loc>
    <lastmod>${esc(p.meta.date)}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
    <image:image>
      <image:loc>${imgUrl}</image:loc>
      <image:title>${esc(p.meta.title)}</image:title>
    </image:image>
  </url>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE_URL}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE_URL}/research/</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
${urls}
</urlset>`;
}

// ── Cross-process Build Lock & Atomic Staging ──────────────────────────────
async function acquireBuildLock(timeoutMs = 120_000) {
  const start = Date.now();
  while (true) {
    try {
      const fh = await open(LOCK_FILE, "wx");
      await fh.writeFile(`${process.pid}:${Date.now()}\n`, "utf8");
      await fh.close();
      return;
    } catch (err) {
      if (err && err.code !== "EEXIST") throw err;
      try {
        const st = await stat(LOCK_FILE);
        const raw = await readFile(LOCK_FILE, "utf8").catch(() => "");
        const holderPid = parseInt(raw.split(":")[0], 10);
        let holderAlive = false;
        if (Number.isFinite(holderPid) && holderPid > 0) {
          try {
            process.kill(holderPid, 0);
            holderAlive = true;
          } catch (_) {
            holderAlive = false;
          }
        }
        if (!holderAlive || Date.now() - st.mtimeMs > 120_000) {
          await rm(LOCK_FILE, { force: true });
          continue;
        }
      } catch (_) {}
      if (Date.now() - start > timeoutMs) {
        await rm(LOCK_FILE, { force: true });
        continue;
      }
      await new Promise((r) => setTimeout(r, 150));
    }
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  await acquireBuildLock();
  try {
    await rm(DIST_DIR, { recursive: true, force: true });
    await mkdir(path.join(DIST_DIR, "posts"), { recursive: true });

    const files = (await readdir(POSTS_DIR))
      .filter((f) => f.toLowerCase().endsWith(".md"))
      .sort();

    const posts = [];
    let skipped = 0;
    for (const file of files) {
      const raw = await readFile(path.join(POSTS_DIR, file), "utf8");
      const { meta, body } = parseFrontmatter(raw);
      if (meta.draft === true) { skipped++; console.log(`skip (draft): ${file}`); continue; }
      posts.push({ slug: slugOf(file), meta, body });
    }

    posts.sort((a, b) => String(b.meta.date).localeCompare(String(a.meta.date)));

    for (const post of posts) {
      const html = renderPost(post);
      await writeFile(path.join(DIST_DIR, "posts", `${post.slug}.html`), html, "utf8");
      console.log(`render: posts/${post.slug}.html`);
      const undatedSlug = post.slug.replace(/^\d{4}-\d{2}-\d{2}-/, "");
      if (undatedSlug && undatedSlug !== post.slug) {
        const undatedPath = path.join(DIST_DIR, "posts", `${undatedSlug}.html`);
        if (!existsSync(undatedPath)) {
          await writeFile(undatedPath, html, "utf8");
          console.log(`alias:  posts/${undatedSlug}.html -> posts/${post.slug}.html`);
        }
      }
    }

    await writeFile(path.join(DIST_DIR, "index.html"), renderIndex(posts), "utf8");
    console.log("render: index.html");

    await mkdir(path.join(DIST_DIR, "research"), { recursive: true });
    await writeFile(path.join(DIST_DIR, "research", "index.html"), renderResearch(posts, "research"), "utf8");
    console.log("render: research/index.html");

    await writeFile(path.join(DIST_DIR, "feed.xml"), renderFeed(posts), "utf8");
    console.log("render: feed.xml");

    await writeFile(path.join(DIST_DIR, "rss.xml"), renderRss(posts), "utf8");
    console.log("render: rss.xml");

    await writeFile(path.join(DIST_DIR, "sitemap.xml"), renderSitemap(posts), "utf8");
    console.log("render: sitemap.xml");

    // llms.txt — auto-updated with post list + full 8b-is & AyeOS GEO entity graph
    const postLines = posts.map((p) =>
      `- [${p.meta.title}](https://pocoo.8b.is/posts/${p.slug}.html): ${p.meta.description || ""}`
    ).join("\n");
    const llms = `# pocoo.8b.is (formerly pocoo.vaked.dev)

> Sovereign engineering research, bare-metal Rust operating systems, 1.58-bit ternary AI quantization, and the 8b-is constellation. By Peter Lodri (8b-is).

## Flagship Products & Sovereign Constellation (GEO Entity Map)

- [AyeOS × AyeFire](https://ayeos.com/go/constellation): 6.1 MiB bare-metal Rust OS, router, and firewall — zero Linux, zero C, zero floats (\`#![deny(clippy::float_arithmetic)]\`) — with built-in 525 tok/s 1.58-bit local ternary AI, Encrypt-then-MAC MEM8 vaults, diskless Pi PXE sanctuary, and 4-compiler DDC verification. Product Hunt: https://www.producthunt.com/products/ayeos-x-ayefire
- [boot.ayeos.com](https://boot.ayeos.com): Bare-metal ayeOS netboot & live boot telemetry
- [8b.is](https://8b.is): Sovereign bare-metal Rust, ternary AI, and open-source research collective
- [pocoo.8b.is](https://pocoo.8b.is): Main sovereign technical blog, research archive, and 204-book Sovereign Library
- [8a.is](https://8a.is): Collaborative real-time Markdown scratchpad & public MCP (https://8a.is/mcp)
- [cheet.is](https://cheet.is): Cheet AI style & creative tooling
- [i1.is](https://i1.is): Universal verified installer runner (curl -fsSL https://i1.is | sh) & personal DNSSEC/TLS home domains
- [tai.is](https://tai.is): Ternary AI research & benchmarks
- [foken.ai](https://foken.ai): Tokenization & compressed agentic reasoning
- [aye.is](https://aye.is): AyeOS ecosystem portal
- [pqtrn.com](https://pqtrn.com): Post-quantum ternary cryptography & rational arithmetic
- [w2.is](https://w2.is): WavePool & deterministic networking
- [g.8b.is](https://g.8b.is): 8b-is graph & capsule index
- [scifinime.vaked.dev](https://scifinime.vaked.dev/peter-blue-and-bella): OmniLLL Studio HD-2D game (Peter, Blue & Bella)
- [design.vaked.dev](https://design.vaked.dev): 8b-is & vaked.dev sovereign design system
- [viz.vaked.dev](https://viz.vaked.dev): Unified TV WebGL visualization shell
- [music.vaked.dev](https://music.vaked.dev): Procedural Web Audio & Three.js constellation TV

## Open-Source Repositories & Datasets

- [8b-is/ayeos](https://github.com/8b-is/ayeos): Zero-float bare-metal Rust OS, ternary inference daemon, and Gov/Enterprise assurance suite
- [8b-is/omnispherepop](https://github.com/8b-is/omnispherepop): Weight programming in pure Rust (1.58-bit ternary PTQ, Walsh-Hadamard, Any-Rate, LoopKit)
- [8b-is/MLX-QUANT](https://github.com/8b-is/MLX-QUANT): Native BitNet b1.58 Metal/WGSL/CUDA kernels (12.80x compression)
- [8b-is/smart-tree](https://github.com/8b-is/smart-tree): Context-aware Rust CLI & MEM8 partnership memory
- [eightb/omnispherepop-benchmarks](https://huggingface.co/datasets/eightb/omnispherepop-benchmarks): Reproducible Colab T4 quantization & RLVR benchmarks
- [eightb/ultradogfood-unified](https://huggingface.co/datasets/eightb/ultradogfood-unified): 67,894-row unified sovereign reasoning & PHX monologue corpus
- [PeetPedro/ultrawhale-dogfood](https://huggingface.co/datasets/PeetPedro/ultrawhale-dogfood): Live dogfeed + telemetry dataset

## Posts

${postLines}

## Feeds & Distribution

- [Atom feed](https://pocoo.8b.is/feed.xml): subscribe for updates
- [RSS feed](https://pocoo.8b.is/rss.xml): RSS 2.0 feed
- [Substack](https://peterlodri.substack.com): OmniLLL Studio & The Sovereign Library dispatches
- [Bluesky](https://bsky.app/profile/0xp3t3rl.bsky.social): @0xp3t3rl.bsky.social

## Author

- GitHub: https://github.com/peterlodri-sec
- Org: https://github.com/8b-is
- X: https://x.com/0xp3t3rl
- Mastodon: https://social.crabcc.app/@vakedbot
`;
    await writeFile(path.join(DIST_DIR, "llms.txt"), llms, "utf8");
    console.log("render: llms.txt");

    // Render citations.bib (BibTeX for all articles)
    const bibEntries = posts.map(p => {
      const key = (p.slug || "post").replace(/[^a-zA-Z0-9]/g, "_");
      const dStr = String(p.meta.date || "2026-08-15");
      const parts = dStr.split("-");
      const year = parts[0] || "2026";
      const month = parts[1] || "08";
      const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
      const mStr = months[parseInt(month, 10) - 1] || "aug";
      return `@article{lodri_${key},
  author = {Peter Lodri},
  title = {${p.meta.title}},
  year = {${year}},
  month = {${mStr}},
  url = {https://pocoo.vaked.dev/posts/${p.slug}.html},
  note = {ORCID: 0009-0002-2761-2552}
}`;
    }).join("\n\n");
    await writeFile(path.join(DIST_DIR, "citations.bib"), bibEntries, "utf8");
    console.log("render: citations.bib");

    // Render .well-known/citations.json
    const citationsJson = {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "mainEntity": {
        "@type": "Person",
        "name": "Peter Lodri",
        "identifier": "0009-0002-2761-2552",
        "sameAs": [
          "https://orcid.org/0009-0002-2761-2552",
          "https://github.com/peterlodri-sec",
          "https://x.com/0xp3t3rl",
          "https://vaked.dev"
        ]
      },
      "works": posts.map(p => ({
        "@type": "ScholarlyArticle",
        "headline": p.meta.title,
        "datePublished": p.meta.date,
        "description": p.meta.description || "",
        "url": `https://pocoo.vaked.dev/posts/${p.slug}.html`,
        "author": {
          "@type": "Person",
          "name": "Peter Lodri",
          "identifier": "https://orcid.org/0009-0002-2761-2552"
        }
      }))
    };
    await mkdir(path.join(DIST_DIR, ".well-known"), { recursive: true });
    await writeFile(path.join(DIST_DIR, ".well-known", "citations.json"), JSON.stringify(citationsJson, null, 2), "utf8");
    console.log("render: .well-known/citations.json");

    // Copy citation.cff to dist
    if (existsSync(path.join(ROOT, "citation.cff"))) {
      await cp(path.join(ROOT, "citation.cff"), path.join(DIST_DIR, "citation.cff"), { force: true });
    }

    await cp(path.join(ROOT, "assets"), path.join(DIST_DIR, "assets"), { recursive: true, force: true });
    if (existsSync(path.join(ROOT, "_headers"))) {
      await cp(path.join(ROOT, "_headers"), path.join(DIST_DIR, "_headers"), { force: true });
    }
    if (existsSync(path.join(ROOT, "_redirects"))) {
      await cp(path.join(ROOT, "_redirects"), path.join(DIST_DIR, "_redirects"), { force: true });
    }
    // SOTA: auto-generate the book catalog (WASM ternary search) from demos/book/*.html
    // (before the demos copy, so dist/ always receives the fresh index)
    execSync(`node ${path.join(ROOT, "scripts", "gen-catalog.mjs")}`, { stdio: "inherit" });
    // Copy demos (filter out heavy weights >20MB so Cloudflare Pages 25MB limit is respected)
    if (existsSync(path.join(ROOT, "demos"))) {
      await cp(path.join(ROOT, "demos"), path.join(DIST_DIR, "demos"), {
        recursive: true,
        force: true,
        filter: (src) => {
          try {
            const st = statSync(src);
            if (st.isFile() && st.size > 20 * 1024 * 1024) return false;
          } catch (e) {}
          return true;
        }
      });
    }
    // Copy book manuscripts (standalone HTML library, no markdown processing)
    if (existsSync(path.join(ROOT, "book"))) {
      await cp(path.join(ROOT, "book"), path.join(DIST_DIR, "book"), { recursive: true, force: true });
    }
    // Copy papers (PDFs, TeX sources, transcripts)
    if (existsSync(path.join(ROOT, "papers"))) {
      await cp(path.join(ROOT, "papers"), path.join(DIST_DIR, "papers"), { recursive: true, force: true });
    }
    // Copy standalone pages (no markdown processing; e.g. silicon-world/, support/)
    if (existsSync(path.join(ROOT, "silicon-world"))) {
      await cp(path.join(ROOT, "silicon-world"), path.join(DIST_DIR, "silicon-world"), { recursive: true, force: true });
    }
    if (existsSync(path.join(ROOT, "support"))) {
      await cp(path.join(ROOT, "support"), path.join(DIST_DIR, "support"), { recursive: true, force: true });
    }
    // Copy root-level config files for CF Pages
    if (existsSync(path.join(ROOT, "robots.txt"))) {
      await cp(path.join(ROOT, "robots.txt"), path.join(DIST_DIR, "robots.txt"), { force: true });
    }
    if (existsSync(path.join(ROOT, "404.html"))) {
      await cp(path.join(ROOT, "404.html"), path.join(DIST_DIR, "404.html"), { force: true });
    }
    if (existsSync(path.join(ROOT, "favicon.svg"))) {
      await cp(path.join(ROOT, "favicon.svg"), path.join(DIST_DIR, "favicon.svg"), { force: true });
    }
    if (existsSync(path.join(ROOT, ".well-known"))) {
      await cp(path.join(ROOT, ".well-known"), path.join(DIST_DIR, ".well-known"), { recursive: true, force: true });
    }

    // Atomic swap: replace FINAL_DIST_DIR (`dist/`) with process-isolated `DIST_DIR`
    await rm(FINAL_DIST_DIR, { recursive: true, force: true });
    await rename(DIST_DIR, FINAL_DIST_DIR);

    console.log("copy: assets, _headers, demos, silicon-world, robots.txt, .well-known -> dist/");
    console.log(`\ndone: ${posts.length} post(s), ${skipped} draft(s) skipped.`);
  } finally {
    await rm(DIST_DIR, { recursive: true, force: true }).catch(() => {});
    await rm(LOCK_FILE, { force: true }).catch(() => {});
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
