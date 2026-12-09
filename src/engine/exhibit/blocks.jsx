// The blocks added on 2026-12-02, as a reader sees them.
//
// Andrew had every COMM 3 and COMM 118 student name three sites they like and
// say why, then asked for blocks "pulled from what they said they liked about
// these sites", the same set in both classes. He picked from sixteen; these
// are the ones he said yes to. His notes that shape this file:
//   - "numbers should never feature as so small. they should always be center
//     justified or right justified in some cases": a number here is the
//     largest thing in its block, centred, or right-aligned in a column.
//   - Flip cards: "allow students to put a circular image like an avatar in
//     there, and to turn that on or off".
//   - Story cards: "number should be on its own line and all should be center
//     justified", and each card "should have to include a source that's linked".
//   - Photo wall: the caption opens on the picture, "in a closer place than
//     at the bottom".
//   - A poll saves what readers pick ("yes"); nothing else here saves anything.
//
// Nothing is imported from reader.jsx: the reader hands each block a kit (x)
// with the pieces it already has, so the two files never wait on each other.
//   x.rich(text)   paragraphs with bold, italic, source links and notes
//   x.line(text)   the same marks with no paragraphs, for the back of a flip card
//   x.sl(id)       a source's name as a link that opens the source, or null
//   x.src(url)     an address this page will show, or ""
//   x.Fig, x.AudioClip, x.Icon   the reader's own
//   x.still        true in the builder's preview: nothing moves, nothing is sent
//   x.zoom         opens a photo full screen, null in the builder
//   x.ctx          { id, cls, scrollEl } of the exhibit on screen

import { useEffect, useMemo, useRef, useState } from "react";
import { blockName, blockFilled, chartRows, tableOf, tagsOf, numOf, plain } from "./model.js";

export const MORE_CSS = `
.xr{--stick:76px;--c0:var(--accent);--c1:var(--pop);--c2:var(--ink);--c3:color-mix(in srgb,var(--accent) 50%,var(--paper));--c4:color-mix(in srgb,var(--ink) 42%,var(--paper));--c5:color-mix(in srgb,var(--pop) 50%,var(--paper))}
.xr .panel{background:var(--wash);border-radius:14px;padding:36px 40px 40px}
.xr .panel > .lab{color:var(--ink);font-size:15px}
.xr .panel > .q{font-size:calc(clamp(28px,3.6cqi,42px)*var(--h-scale));margin:10px 0 24px}
.xr .from2{margin-top:16px;font:15.5px/1.4 var(--f-label);color:var(--soft)}
.xr .go{font:600 17px/1 var(--f-label);background:var(--ink);color:var(--paper);border:0;border-radius:99px;min-height:52px;padding:0 28px;cursor:pointer}
.xr .go:hover{background:var(--accent);color:var(--on)}
.xr .go.line{background:none;color:var(--ink);box-shadow:inset 0 0 0 2px var(--ink)}
.xr .rich p{margin:0 0 .8em}
.xr .rich p:last-child{margin-bottom:0}
.xr .round{flex:none;width:48px;height:48px;border-radius:50%;border:2px solid var(--ink);background:none;color:var(--ink);cursor:pointer;display:grid;place-items:center}
.xr .round:hover:not(:disabled){background:var(--ink);color:var(--paper)}
.xr .round:disabled{opacity:.3;cursor:default}
.xr .ct2{font:600 15px var(--f-label);font-variant-numeric:tabular-nums}

.xr .dv{display:flex;align-items:center;gap:16px;margin:8px 0}
.xr .dv::before,.xr .dv::after{content:"";flex:1;height:2px;background:var(--line)}
.xr .dv i{width:56px;height:8px;border-radius:4px;background:var(--accent)}

.xr .person{display:grid;grid-template-columns:auto minmax(0,1fr);gap:28px;align-items:center;background:var(--wash);border-radius:14px;padding:30px 34px}
.xr .person .face{width:148px;height:148px;border-radius:50%;object-fit:cover;display:block;box-shadow:0 0 0 6px var(--paper)}
.xr .person .nm{font-size:calc(clamp(28px,3.4cqi,40px)*var(--h-scale))}
.xr .person .lab{color:var(--ink);margin-top:8px}
.xr .person .say{margin:14px 0 0;font-size:1.02em}
.xr .person + .audio{margin-top:12px}
.xr .pcred{font:13.5px/1.4 var(--f-label);color:var(--soft);margin-top:10px}

.xr .cht .ttl{font-size:calc(clamp(24px,3cqi,34px)*var(--h-scale));margin:0 0 24px}
.xr .bars2{display:grid;grid-template-columns:minmax(0,max-content) minmax(0,1fr) auto;gap:14px 16px;align-items:center}
.xr .bars2 .l{font:600 17px/1.25 var(--f-label);max-width:16ch;overflow-wrap:anywhere}
.xr .bars2 .tk{height:34px;background:color-mix(in srgb,var(--ink) 7%,transparent);border-radius:6px;overflow:hidden}
.xr .bars2 .tk i{display:block;height:100%;background:var(--accent);border-radius:6px;min-width:3px}
.xr .bars2 .v{font-family:var(--f-head);font-weight:var(--h-weight);font-stretch:var(--h-stretch);font-size:calc(30px*var(--h-scale));line-height:1;text-align:right;font-variant-numeric:tabular-nums}
.xr .cols2{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:12px;align-items:end;height:320px}
.xr .cols2 > div{display:flex;flex-direction:column;justify-content:flex-end;height:100%;min-width:0}
.xr .cols2 .v{font-family:var(--f-head);font-weight:var(--h-weight);font-stretch:var(--h-stretch);font-size:calc(clamp(18px,2.6cqi,30px)*var(--h-scale));line-height:1;text-align:center;margin-bottom:8px;font-variant-numeric:tabular-nums}
.xr .cols2 i{display:block;background:var(--accent);border-radius:6px 6px 0 0;min-height:3px}
.xr .colsl{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:12px;margin-top:10px;padding-top:10px;border-top:3px solid var(--ink)}
.xr .colsl span{font:600 15px/1.25 var(--f-label);text-align:center;overflow-wrap:anywhere}
.xr .line2{position:relative;height:260px;margin:44px 48px 0}
.xr .line2 svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.xr .line2 .pt{position:absolute;width:16px;height:16px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 4px var(--wash);transform:translate(-50%,50%)}
.xr .line2 .pv{position:absolute;transform:translate(-50%,0);margin-bottom:20px;font-family:var(--f-head);font-weight:var(--h-weight);font-stretch:var(--h-stretch);font-size:calc(clamp(17px,2.4cqi,26px)*var(--h-scale));line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums}
.xr .linel{position:relative;height:3.4em;margin:18px 48px 0;border-top:3px solid var(--ink)}
.xr .linel span{position:absolute;top:10px;transform:translateX(-50%);font:600 15px/1.2 var(--f-label);text-align:center;width:max-content;max-width:10ch;overflow-wrap:anywhere}
.xr .donut{display:grid;grid-template-columns:minmax(200px,300px) minmax(0,1fr);gap:40px;align-items:center}
.xr .donut .ring{position:relative;aspect-ratio:1;border-radius:50%}
.xr .donut .ring::after{content:"";position:absolute;inset:23%;border-radius:50%;background:var(--wash)}
.xr .donut .tot{position:absolute;inset:0;z-index:1;display:grid;place-content:center;text-align:center;font-family:var(--f-head);font-weight:var(--h-weight);font-stretch:var(--h-stretch);font-size:calc(clamp(30px,5cqi,54px)*var(--h-scale));line-height:1}
.xr .donut .tot small{display:block;font:600 14px/1.2 var(--f-label);color:var(--soft);margin-top:6px}
.xr .parts2{display:flex;height:64px;border-radius:10px;overflow:hidden;gap:3px;margin-bottom:24px}
.xr .parts2 i{display:block;min-width:4px}
.xr .leg{display:grid;gap:12px;margin:0;padding:0;list-style:none}
.xr .leg li{display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:12px;align-items:center;font:600 17px/1.25 var(--f-label)}
.xr .leg li i{width:20px;height:20px;border-radius:5px}
.xr .leg li b{font-family:var(--f-head);font-weight:var(--h-weight);font-stretch:var(--h-stretch);font-size:calc(26px*var(--h-scale));line-height:1;text-align:right;font-variant-numeric:tabular-nums}
.xr .leg li b small{font:600 14px var(--f-label);color:var(--soft);margin-left:8px}

.xr .tbl .ttl{font-size:calc(clamp(24px,3cqi,34px)*var(--h-scale));margin:0 0 18px}
.xr .tbl .sc{overflow-x:auto;border:2px solid var(--ink);border-radius:12px;background:var(--paper)}
.xr .tbl table{border-collapse:collapse;width:100%;font:16.5px/1.35 var(--f-label)}
.xr .tbl th{background:var(--ink);color:var(--paper);text-align:left;padding:0;white-space:nowrap}
.xr .tbl th button{display:flex;align-items:center;gap:8px;width:100%;min-height:52px;padding:8px 18px;background:none;border:0;color:inherit;font:600 15.5px/1.2 var(--f-label);cursor:pointer;text-align:inherit}
.xr .tbl th button:hover{background:color-mix(in srgb,var(--paper) 14%,transparent)}
.xr .tbl th.r button{justify-content:flex-end}
.xr .tbl th .ar{opacity:.45;font-size:15px}
.xr .tbl th[aria-sort="ascending"] .ar,.xr .tbl th[aria-sort="descending"] .ar{opacity:1;color:var(--popfg)}
.xr .tbl td{padding:13px 18px;border-top:1px solid var(--line);vertical-align:top}
.xr .tbl td.r{text-align:right;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}
.xr .tbl tbody tr:nth-child(even){background:color-mix(in srgb,var(--wash) 55%,var(--paper))}
.xr .tbl .hint{font:14.5px/1.4 var(--f-label);color:var(--soft);margin-top:10px}

.xr .gs{text-align:center}
.xr .gs .q{margin-left:auto;margin-right:auto;max-width:24ch}
.xr .gs .n{font-family:var(--f-head);font-weight:var(--h-weight);font-style:var(--h-style);font-stretch:var(--h-stretch);font-size:calc(clamp(84px,15cqi,170px)*var(--h-scale));line-height:.9;letter-spacing:-.03em;color:var(--accent);font-variant-numeric:tabular-nums}
.xr .gs .n.ink{color:var(--ink)}
.xr .gs .cap2{font:600 15px/1.2 var(--f-label);color:var(--soft);margin-top:10px}
.xr .gs input[type=range]{-webkit-appearance:none;appearance:none;width:100%;max-width:560px;height:44px;background:none;margin:18px auto 6px;display:block;cursor:pointer}
.xr .gs input[type=range]::-webkit-slider-runnable-track{height:10px;border-radius:5px;background:color-mix(in srgb,var(--ink) 16%,transparent)}
.xr .gs input[type=range]::-moz-range-track{height:10px;border-radius:5px;background:color-mix(in srgb,var(--ink) 16%,transparent)}
.xr .gs input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:40px;height:40px;border-radius:50%;background:var(--accent);border:5px solid var(--paper);box-shadow:0 2px 8px rgba(0,0,0,.25);margin-top:-15px}
.xr .gs input[type=range]::-moz-range-thumb{width:30px;height:30px;border-radius:50%;background:var(--accent);border:5px solid var(--paper);box-shadow:0 2px 8px rgba(0,0,0,.25)}
.xr .gs .ends{display:flex;justify-content:space-between;max-width:560px;margin:0 auto 22px;font:600 15px var(--f-label);color:var(--soft);font-variant-numeric:tabular-nums}
.xr .gs .two{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:end;margin:6px 0 22px}
.xr .gs .two .n{font-size:calc(clamp(56px,10cqi,120px)*var(--h-scale))}
.xr .gs .scale{position:relative;height:14px;border-radius:7px;background:color-mix(in srgb,var(--ink) 14%,transparent);max-width:560px;margin:0 auto 26px}
.xr .gs .scale i{position:absolute;top:50%;width:26px;height:26px;border-radius:50%;transform:translate(-50%,-50%);border:4px solid var(--paper)}
.xr .gs .scale i.g{background:var(--ink)}
.xr .gs .scale i.a{background:var(--accent)}
.xr .gs .rich{max-width:56ch;margin:0 auto;text-align:left}
.xr .gs .from2{text-align:center}

.xr .flips{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}
.xr .fc{perspective:1200px}
.xr .fc button{display:grid;width:100%;height:100%;min-height:300px;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.2,.8,.2,1);text-align:center}
.xr .fc button[aria-pressed="true"]{transform:rotateY(180deg)}
.xr .fc .face{grid-area:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;border-radius:16px;padding:28px 24px 52px;backface-visibility:hidden;-webkit-backface-visibility:hidden;position:relative;overflow:hidden}
.xr .fc .front{background:var(--c0);color:var(--on)}
.xr .fc.k1 .front{background:var(--pop);color:var(--onpop)}
.xr .fc.k2 .front{background:var(--ink);color:var(--paper)}
.xr .fc .front .t{font-family:var(--f-head);font-weight:var(--h-weight);font-style:var(--h-style);text-transform:var(--h-case);font-stretch:var(--h-stretch);letter-spacing:var(--h-track);font-size:calc(clamp(26px,3.2cqi,36px)*var(--h-scale));line-height:1.05;text-wrap:balance;overflow-wrap:anywhere}
.xr .fc .face img{width:112px;height:112px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 5px color-mix(in srgb,currentColor 30%,transparent);flex:none}
.xr .fc .back{background:var(--paper);color:var(--ink);box-shadow:inset 0 0 0 3px var(--ink);transform:rotateY(180deg);font-size:.92em;line-height:1.45;justify-content:center}
.xr .fc .turn{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;font:600 14px/1 var(--f-label);background:var(--paper);color:var(--ink);border-radius:99px;padding:5px 14px 5px 10px;white-space:nowrap}
.xr .fc .turn svg{width:16px;height:16px}

.xr .tap .card2{position:relative;border-radius:18px;overflow:hidden;min-height:440px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:64px 40px 84px;cursor:pointer;background:var(--c0);color:var(--on);user-select:none}
.xr .tap .card2.k1{background:var(--pop);color:var(--onpop)}
.xr .tap .card2.k2{background:var(--ink);color:var(--paper)}
.xr .tap .segs{position:absolute;left:20px;right:20px;top:18px;display:flex;gap:6px}
.xr .tap .segs i{flex:1;height:5px;border-radius:3px;background:currentColor;opacity:.3}
.xr .tap .segs i.on{opacity:1}
.xr .tap .n{font-family:var(--f-head);font-weight:var(--h-weight);font-style:var(--h-style);font-stretch:var(--h-stretch);font-size:calc(clamp(84px,16cqi,190px)*var(--h-scale));line-height:.88;letter-spacing:-.03em;overflow-wrap:anywhere;max-width:100%}
.xr .tap .t{font-family:var(--f-head);font-weight:var(--h-weight);font-style:var(--h-style);font-stretch:var(--h-stretch);font-size:calc(clamp(24px,3.4cqi,40px)*var(--h-scale));line-height:1.12;max-width:22ch;margin-top:18px;text-wrap:balance}
.xr .tap .n + .t{margin-top:22px}
.xr .tap .sr{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:max-content;max-width:calc(100% - 40px);font:15px/1.3 var(--f-label);background:var(--paper);color:var(--ink);border-radius:99px;padding:6px 16px}
.xr .tap .sr:empty{display:none}
.xr .tap .ctl2{display:flex;align-items:center;justify-content:center;gap:16px;margin-top:14px}

.xr .fcards .chips2,.xr .vw .chips2{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}
.xr .chips2 button{font:600 15.5px/1 var(--f-label);min-height:44px;padding:0 18px;border-radius:99px;border:2px solid var(--ink);background:none;color:var(--ink);cursor:pointer}
.xr .chips2 button[aria-pressed="true"],.xr .chips2 button[aria-selected="true"]{background:var(--ink);color:var(--paper)}
.xr .fcards .grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.xr .fcards .c{background:var(--wash);border-radius:14px;padding:24px 24px 22px;border-top:8px solid var(--accent);display:flex;flex-direction:column;gap:10px}
.xr .fcards .c .hd{font-size:calc(26px*var(--h-scale))}
.xr .fcards .c .rich{font-size:.9em;line-height:1.45}
.xr .fcards .c .tg{margin-top:auto;padding-top:8px;font:600 14.5px/1.3 var(--f-label);color:var(--ink)}
.xr .fcards .none{font:16px var(--f-label);color:var(--soft)}

.xr .more2{border-top:3px solid var(--ink)}
.xr .more2 .rw{border-bottom:3px solid var(--ink)}
.xr .more2 .rw > button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:18px;align-items:center;width:100%;min-height:72px;padding:16px 4px;background:none;border:0;color:var(--ink);cursor:pointer;text-align:left}
.xr .more2 .rw > button .hd{font-size:calc(clamp(22px,2.8cqi,30px)*var(--h-scale));line-height:1.1}
.xr .more2 .pm{width:40px;height:40px;border-radius:50%;background:var(--accent);color:var(--on);display:grid;place-items:center;transition:transform .25s ease}
.xr .more2 .rw.on .pm{transform:rotate(45deg)}
.xr .more2 .in2{padding:0 4px 24px;max-width:62ch}

.xr .vw .pn{background:var(--wash);border-radius:14px;padding:30px 34px;display:grid;gap:26px;align-items:start}
.xr .vw .pn.pic{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr)}
.xr .vw .pn figure{margin:0}

.xr .scr{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr);gap:44px}
.xr .scr .fig{position:sticky;top:var(--stick);height:min(66vh,580px);align-self:start}
.xr .scr .fig .st{position:absolute;inset:0;border-radius:12px;overflow:hidden;background:var(--wash);opacity:0;transition:opacity .5s ease}
.xr .scr .fig .st.on{opacity:1}
.xr .scr .fig img{width:100%;height:100%;object-fit:cover;display:block}
.xr .scr .fig .cr{position:absolute;right:10px;bottom:10px;font:13.5px/1.3 var(--f-label);background:rgba(0,0,0,.62);color:#fff;border-radius:99px;padding:5px 12px;max-width:calc(100% - 20px)}
.xr .scr .stp{min-height:min(66vh,580px);display:flex;align-items:center}
.xr .scr .stp:last-child{min-height:min(50vh,440px)}
.xr .scr .stp > div{border-left:8px solid var(--line);padding:6px 0 6px 22px;transition:border-color .3s ease, opacity .3s ease;opacity:.45}
.xr .scr .stp.on > div{border-left-color:var(--accent);opacity:1}
.xr .scr .stp .k{font:600 15px var(--f-label);color:var(--soft);margin-bottom:8px;font-variant-numeric:tabular-nums}
.xr .scr.nopic{grid-template-columns:minmax(0,1fr);max-width:740px;margin:0 auto}

.xr .wall{columns:3 220px;column-gap:12px}
.xr .wall .tl2{position:relative;display:block;width:100%;margin:0 0 12px;padding:0;border:0;border-radius:10px;overflow:hidden;break-inside:avoid;cursor:pointer;background:var(--wash);color:inherit;text-align:left}
.xr .wall .tl2 img{display:block;width:100%;height:auto;transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.xr .wall .tl2:hover img{transform:scale(1.03)}
.xr .wall .tl2 .cp{position:absolute;left:0;right:0;bottom:0;padding:34px 16px 14px;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.86) 46%);color:#fff;font:15.5px/1.4 var(--f-label);display:grid;gap:4px}
.xr .wall .tl2 .cp b{font-weight:600;font-size:13.5px;opacity:.85}
.xr .wall .tl2 .cp u{text-decoration:underline;font-weight:600;font-size:14.5px;margin-top:4px}
.xr .wall .tl2[aria-expanded="true"]{outline:4px solid var(--accent);outline-offset:-4px}

.xr .score{text-align:center;padding:10px 0 4px}
.xr .score .n{font-family:var(--f-head);font-weight:var(--h-weight);font-style:var(--h-style);font-stretch:var(--h-stretch);font-size:calc(clamp(84px,15cqi,170px)*var(--h-scale));line-height:1;margin-top:10px;color:var(--accent);font-variant-numeric:tabular-nums}
.xr .score .cap2{font:600 16px var(--f-label);color:var(--soft);margin:12px 0 24px}
.xr .quiz .nx{margin-top:22px}

.xr .poll .res{display:grid;gap:16px}
.xr .poll .res .r1{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 18px;align-items:end}
.xr .poll .res .l{font:600 19px/1.25 var(--f-label)}
.xr .poll .res .l small{font:600 14px var(--f-label);color:var(--paper);background:var(--ink);border-radius:99px;padding:3px 10px;margin-left:10px;white-space:nowrap}
.xr .poll .res .p{font-family:var(--f-head);font-weight:var(--h-weight);font-stretch:var(--h-stretch);font-size:calc(40px*var(--h-scale));line-height:.9;text-align:right;font-variant-numeric:tabular-nums}
.xr .poll .res .tk{grid-column:1/-1;height:14px;border-radius:7px;background:color-mix(in srgb,var(--ink) 12%,transparent);overflow:hidden}
.xr .poll .res .tk i{display:block;height:100%;border-radius:7px;background:var(--ink);transition:width .6s cubic-bezier(.2,.8,.2,1)}
.xr .poll .res .mine .tk i{background:var(--accent)}
.xr .poll .tot{font:600 15px var(--f-label);color:var(--soft);margin-top:20px;text-align:right}
.xr .poll .bad{font:600 16px var(--f-label);color:var(--ink);margin:16px 0 0}

.xr .src.nt{border-bottom-style:dashed}
.xr .pop.note2 .cite{font-size:17.5px;line-height:1.45;margin-top:6px}

.xr.narrow .panel{padding:26px 20px 28px}
.xr.narrow .person{grid-template-columns:minmax(0,1fr);justify-items:center;text-align:center;padding:26px 22px}
.xr.narrow .person .face{width:120px;height:120px}
.xr.narrow .bars2{grid-template-columns:minmax(0,1fr) auto;gap:6px 12px}
.xr.narrow .bars2 .l{grid-column:1/-1;max-width:none;margin-top:8px}
.xr.narrow .cols2{height:240px;gap:6px}
.xr.narrow .colsl{gap:6px}
.xr.narrow .colsl span{font-size:13.5px}
.xr.narrow .linel span{font-size:13.5px}
.xr.narrow .donut{grid-template-columns:minmax(0,1fr);gap:24px}
.xr.narrow .donut .ring{max-width:260px;margin:0 auto;width:100%}
.xr.narrow .gs .two{gap:8px}
.xr.narrow .tap .card2{min-height:400px;padding:56px 22px 88px}
.xr.narrow .vw .pn{padding:22px 20px}
.xr.narrow .vw .pn.pic{grid-template-columns:minmax(0,1fr)}
.xr.narrow .scr{grid-template-columns:minmax(0,1fr);gap:0}
.xr.narrow .scr .fig{height:42vh;z-index:1;top:calc(var(--stick) - 12px)}
.xr.narrow .scr .stp{min-height:56vh;align-items:flex-end;padding-bottom:10vh}
.xr.narrow .scr .stp > div{background:var(--paper);border-radius:0 12px 12px 0;padding:16px 16px 16px 18px;box-shadow:0 6px 24px rgba(0,0,0,.14);position:relative;z-index:2;opacity:1}
.xr.narrow .wall{columns:2 140px}
`;

const has = (s) => !!String(s || "").trim();
const fmt = (n) => (Number.isFinite(n) ? n.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "");
const COLORS = 6;

function Empty({ b }) { return <div className="blk col"><div className="empty">{blockName(b.t)}, nothing added yet</div></div>; }

/* ── Divider ── */
function Divider() { return <div className="blk col"><div className="dv" role="separator"><i /></div></div>; }

/* ── Person card ── */
function Person({ b, x }) {
  const u = x.src(b.url), a = x.src(b.audio);
  return <div className="blk col">
    <div className="person">
      {u && <img className="face" src={u} alt={b.alt || ""} loading="lazy" />}
      <div>
        {has(b.name) && <div className="hd nm">{b.name}</div>}
        {has(b.role) && <div className="lab">{b.role}</div>}
        {has(b.text) && <p className="say">{b.text}</p>}
        {u && has(b.credit) && <div className="pcred">{b.credit}</div>}
      </div>
    </div>
    {a && <x.AudioClip b={{ url: a, title: b.name || "Audio clip" }} />}
  </div>;
}

/* ── Chart: five kinds off one box of "Label, number" lines ── */
function Chart({ b, x }) {
  const rows = chartRows(b.data);
  const say = (v) => (b.pre || "") + fmt(v) + (b.post || "");
  const max = Math.max(...rows.map(r => r.value), 0) || 1;
  const total = rows.reduce((n, r) => n + Math.max(0, r.value), 0) || 1;
  const kind = b.kind || "bar";
  // A reader who cannot see the chart gets its rows in a sentence.
  const alt = (b.title ? b.title + ". " : "") + rows.map(r => r.label + ": " + say(r.value)).join(", ") + ".";
  let body;
  if (kind === "column") body = <>
    <div className="cols2" role="img" aria-label={alt}>{rows.map((r, i) => <div key={i}><span className="v">{say(r.value)}</span><i style={{ height: Math.max(0, r.value) / max * 82 + "%" }} /></div>)}</div>
    <div className="colsl" aria-hidden="true">{rows.map((r, i) => <span key={i}>{r.label}</span>)}</div>
  </>;
  else if (kind === "line") {
    const lo = Math.min(...rows.map(r => r.value), 0), span = (max - lo) || 1;
    const px = (i) => (rows.length > 1 ? i / (rows.length - 1) * 100 : 50), py = (v) => (v - lo) / span * 100;
    body = <>
      <div className="line2" role="img" aria-label={alt}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={rows.map((r, i) => px(i) + "," + (100 - py(r.value))).join(" ")} fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
        {rows.map((r, i) => <span key={"v" + i} className="pv" style={{ left: px(i) + "%", bottom: py(r.value) + "%" }}>{say(r.value)}</span>)}
        {rows.map((r, i) => <span key={"p" + i} className="pt" style={{ left: px(i) + "%", bottom: py(r.value) + "%" }} />)}
      </div>
      <div className="linel" aria-hidden="true">{rows.map((r, i) => <span key={i} style={{ left: px(i) + "%" }}>{r.label}</span>)}</div>
    </>;
  } else if (kind === "donut" || kind === "parts") {
    let at = 0;
    const stops = rows.map((r, i) => { const from = at; at += Math.max(0, r.value) / total * 100; return `var(--c${i % COLORS}) ${from}% ${at}%`; });
    const legend = <ul className="leg">{rows.map((r, i) => <li key={i}><i style={{ background: `var(--c${i % COLORS})` }} /><span>{r.label}</span><b>{say(r.value)}<small>{Math.round(Math.max(0, r.value) / total * 100)}%</small></b></li>)}</ul>;
    body = kind === "donut"
      ? <div className="donut"><div className="ring" role="img" aria-label={alt} style={{ background: `conic-gradient(${stops.join(",")})` }}><div className="tot">{say(total)}<small>in all</small></div></div>{legend}</div>
      : <><div className="parts2" role="img" aria-label={alt}>{rows.map((r, i) => <i key={i} style={{ flex: Math.max(0, r.value) + " 0 0", background: `var(--c${i % COLORS})` }} />)}</div>{legend}</>;
  } else body = <div className="bars2" role="img" aria-label={alt}>{rows.map((r, i) => [<span className="l" key={"l" + i}>{r.label}</span>, <span className="tk" key={"t" + i}><i style={{ width: Math.max(0, r.value) / max * 100 + "%" }} /></span>, <span className="v" key={"v" + i}>{say(r.value)}</span>])}</div>;
  return <div className="blk col"><div className="panel cht">
    {has(b.title) && <div className="hd ttl">{b.title}</div>}
    {body}
    {x.sl(b.source) && <div className="from2">Source: {x.sl(b.source)}</div>}
  </div></div>;
}

/* ── Sortable table ── */
const NUMBERISH = /^[\s$€£]*-?[\d,]*\.?\d+\s*(%|[a-zA-Z]{0,3})?\s*$/;
function Table({ b, x }) {
  const { head, rows } = useMemo(() => tableOf(b.data), [b.data]);
  const [sort, setSort] = useState({ col: -1, dir: 1 });
  const numeric = useMemo(() => head.map((_, c) => { const cells = rows.map(r => r[c]).filter(has); return cells.length > 0 && cells.every(v => NUMBERISH.test(v)); }), [head, rows]);
  const shown = useMemo(() => {
    if (sort.col < 0) return rows;
    const c = sort.col;
    return [...rows].sort((p, q) => sort.dir * (numeric[c] ? (numOf(p[c]) || 0) - (numOf(q[c]) || 0) : String(p[c]).localeCompare(String(q[c]), "en", { numeric: true, sensitivity: "base" })));
  }, [rows, sort, numeric]);
  // The first press on a number column puts the largest on top; on a word column, A first.
  const press = (c) => setSort(s => (s.col === c ? { col: c, dir: -s.dir } : { col: c, dir: numeric[c] ? -1 : 1 }));
  return <div className="blk wide"><div className="tbl">
    {has(b.title) && <div className="hd ttl">{b.title}</div>}
    <div className="sc"><table>
      <thead><tr>{head.map((h, c) => <th key={c} className={numeric[c] ? "r" : ""} aria-sort={sort.col === c ? (sort.dir > 0 ? "ascending" : "descending") : "none"}><button type="button" onClick={() => press(c)}>{h}<span className="ar" aria-hidden="true">{sort.col === c ? (sort.dir > 0 ? "↑" : "↓") : "↕"}</span></button></th>)}</tr></thead>
      <tbody>{shown.map((r, i) => <tr key={i}>{r.map((v, c) => <td key={c} className={numeric[c] ? "r" : ""}>{v}</td>)}</tr>)}</tbody>
    </table></div>
    <div className="hint">Press a column heading to sort.{x.sl(b.source) && <> Source: {x.sl(b.source)}</>}</div>
  </div></div>;
}

/* ── Guess first ── */
function Guess({ b, x }) {
  const real = numOf(b.real);
  let lo = numOf(b.min), hi = numOf(b.max);
  if (!Number.isFinite(lo)) lo = 0;
  if (!Number.isFinite(hi) || hi <= lo) hi = lo + 100;
  if (real < lo) lo = real; if (real > hi) hi = real;
  const span = hi - lo;
  const step = span <= 10 ? 0.1 : span > 1000 ? Math.pow(10, Math.floor(Math.log10(span)) - 2) : 1;
  const mid = Math.round((lo + span / 2) / step) * step;
  const [g, setG] = useState(mid), [done, setDone] = useState(false);
  useEffect(() => { setG(mid); setDone(false); }, [mid, real]);
  const say = (v) => (b.pre || "") + fmt(v) + (b.post || "");
  const pct = (v) => Math.max(0, Math.min(100, (v - lo) / span * 100)) + "%";
  return <div className="blk col"><div className="panel gs">
    <div className="lab">Guess first</div>
    <div className="hd q">{b.q}</div>
    {!done ? <>
      <div className="n" aria-live="polite">{say(g)}</div>
      <div className="cap2">Your guess</div>
      <input type="range" min={lo} max={hi} step={step} value={g} aria-label="Your guess" onChange={e => setG(parseFloat(e.target.value))} />
      <div className="ends"><span>{say(lo)}</span><span>{say(hi)}</span></div>
      <button type="button" className="go" onClick={() => setDone(true)}>Show the answer</button>
    </> : <>
      <div className="two">
        <div><div className="n ink">{say(g)}</div><div className="cap2">Your guess</div></div>
        <div><div className="n">{say(real)}</div><div className="cap2">The answer</div></div>
      </div>
      <div className="scale" aria-hidden="true"><i className="g" style={{ left: pct(g) }} /><i className="a" style={{ left: pct(real) }} /></div>
      {has(b.ans) && <div className="rich">{x.rich(b.ans)}</div>}
      {x.sl(b.source) && <div className="from2">Source: {x.sl(b.source)}</div>}
      <div style={{ marginTop: 22 }}><button type="button" className="go line" onClick={() => setDone(false)}>Guess again</button></div>
    </>}
  </div></div>;
}

// True once the thing has been on screen, for a card that turns over by itself.
function useOnScreen(off) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (off || seen || !ref.current || typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(ref.current); return () => io.disconnect();
  }, [off, seen]);
  return [ref, seen];
}

/* ── Flip cards ── */
function FlipCard({ c, k, pics, auto, x }) {
  const [on, setOn] = useState(false);
  const [ref, seen] = useOnScreen(!auto || x.still);
  useEffect(() => { if (!seen) return; const t = setTimeout(() => setOn(true), 500 + k * 260); return () => clearTimeout(t); }, [seen, k]);
  const u = pics ? x.src(c.url) : "";
  return <div className={"fc k" + (k % 3)} ref={ref}>
    <button type="button" aria-pressed={on} onClick={() => setOn(v => !v)}>
      <span className="face front" aria-hidden={on}>
        {u && <img src={u} alt={c.alt || ""} loading="lazy" />}
        <span className="t">{c.front}</span>
        <span className="turn">{x.Icon.lr()} Turn over</span>
      </span>
      <span className="face back" aria-hidden={!on}><span>{on && x.line ? x.line(c.back) : plain(c.back)}</span></span>
    </button>
  </div>;
}
function Flip({ b, x }) {
  const cards = (b.cards || []).filter(c => has(c.front) || has(c.back));
  return <div className="blk wide"><div className="flips">{cards.map((c, i) => <FlipCard key={i} c={c} k={i} pics={!!b.pics} auto={!!b.auto} x={x} />)}</div></div>;
}

/* ── Story cards: one at a time, a press for the next ── */
function Tap({ b, x }) {
  const cards = (b.cards || []).filter(c => has(c.n) || has(c.text));
  const [i, setI] = useState(0);
  const at = Math.min(i, cards.length - 1), c = cards[at];
  const go = (d) => setI(Math.max(0, Math.min(cards.length - 1, at + d)));
  const press = (e) => { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX - r.left < r.width * 0.3) go(-1); else setI(at + 1 >= cards.length ? 0 : at + 1); };
  const src = x.sl(c.source);
  return <div className="blk col tap">
    <div className={"card2 k" + (at % 3)} role="group" aria-roledescription="card" aria-label={`Card ${at + 1} of ${cards.length}`} tabIndex={0} onClick={press}
      onKeyDown={e => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
      <div className="segs" aria-hidden="true">{cards.map((_, k) => <i key={k} className={k <= at ? "on" : ""} />)}</div>
      {has(c.n) && <div className="n">{c.n}</div>}
      {has(c.text) && <div className="t">{c.text}</div>}
      <div className="sr">{src ? <>Source: {src}</> : x.still ? "This card has no source yet" : null}</div>
    </div>
    {cards.length > 1 && <div className="ctl2">
      <button type="button" className="round" aria-label="Previous card" disabled={at === 0} onClick={() => go(-1)}>{x.Icon.l()}</button>
      <span className="ct2">{at + 1} / {cards.length}</span>
      <button type="button" className="round" aria-label="Next card" disabled={at === cards.length - 1} onClick={() => go(1)}>{x.Icon.r()}</button>
    </div>}
  </div>;
}

/* ── Filter cards ── */
function FilterCards({ b, x }) {
  const cards = (b.cards || []).filter(c => has(c.title) || has(c.text));
  const tags = useMemo(() => [...new Set(cards.flatMap(c => tagsOf(c.tags)))], [b.cards]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [tag, setTag] = useState("");
  const on = tags.includes(tag) ? tag : "";
  const shown = on ? cards.filter(c => tagsOf(c.tags).includes(on)) : cards;
  return <div className="blk wide fcards">
    {tags.length > 0 && <div className="chips2" role="group" aria-label="Show only">
      <button type="button" aria-pressed={!on} onClick={() => setTag("")}>All</button>
      {tags.map(t => <button type="button" key={t} aria-pressed={on === t} onClick={() => setTag(on === t ? "" : t)}>{t}</button>)}
    </div>}
    <div className="grid2" aria-live="polite">{shown.map((c, i) => <div className="c" key={i}>
      {has(c.title) && <div className="hd">{c.title}</div>}
      {has(c.text) && <div className="rich">{x.rich(c.text)}</div>}
      {tagsOf(c.tags).length > 0 && <div className="tg">{tagsOf(c.tags).join(" · ")}</div>}
    </div>)}</div>
  </div>;
}

/* ── Expanders ── */
function More({ b, x }) {
  const rows = (b.rows || []).filter(r => has(r.title));
  const [open, setOpen] = useState({});
  return <div className="blk col"><div className="more2">{rows.map((r, i) => <div className={"rw" + (open[i] ? " on" : "")} key={i}>
    <button type="button" aria-expanded={!!open[i]} onClick={() => setOpen(o => ({ ...o, [i]: !o[i] }))}><span className="hd">{r.title}</span><span className="pm" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M9 3v12M3 9h12" /></svg></span></button>
    {open[i] && <div className="in2 rich">{x.rich(r.text)}</div>}
  </div>)}</div></div>;
}

/* ── Views: two or three tabs over one spot ── */
function Views({ b, x }) {
  const tabs = (b.tabs || []).filter(t => has(t.name) || has(t.text) || x.src(t.url));
  const [i, setI] = useState(0);
  const at = Math.min(i, tabs.length - 1), t = tabs[at], u = x.src(t.url);
  return <div className="blk wide vw">
    <div className="chips2" role="tablist">{tabs.map((v, k) => <button type="button" role="tab" key={k} aria-selected={k === at} onClick={() => setI(k)}>{v.name || "View " + (k + 1)}</button>)}</div>
    <div className={"pn" + (u ? " pic" : "")} role="tabpanel">
      {u && <figure><x.Fig url={t.url} alt={t.alt} credit={t.credit} /></figure>}
      {has(t.text) && <div className="rich">{x.rich(t.text)}</div>}
    </div>
  </div>;
}

/* ── Scroll story: the picture stays, the words pass, the picture changes ── */
function Scroll({ b, x }) {
  const steps = (b.steps || []).filter(s => x.src(s.url) || has(s.text));
  const [at, setAt] = useState(0);
  const els = useRef([]);
  const pics = steps.some(s => x.src(s.url));
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    // A step is the one on show while it crosses the middle of the screen.
    const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) setAt(Number(e.target.getAttribute("data-k"))); }); }, { root: x.ctx?.scrollEl?.current || null, rootMargin: "-48% 0px -48% 0px", threshold: 0 });
    els.current.slice(0, steps.length).forEach(el => el && io.observe(el));
    return () => io.disconnect();
  }, [steps.length, x.ctx?.scrollEl]);
  const on = Math.min(at, steps.length - 1);
  // A step with no picture of its own keeps the last picture before it.
  const picFor = (k) => { for (let j = k; j >= 0; j--) if (x.src(steps[j].url)) return j; return steps.findIndex(s => x.src(s.url)); };
  const shown = picFor(on);
  return <div className={"blk wide scr" + (pics ? "" : " nopic")}>
    {pics && <div className="fig">{steps.map((s, k) => (x.src(s.url) ? <div key={k} className={"st" + (k === shown ? " on" : "")} aria-hidden={k !== shown}><img src={x.src(s.url)} alt={s.alt || ""} loading="lazy" />{has(s.credit) && <span className="cr">{s.credit}</span>}</div> : null))}</div>}
    <div>{steps.map((s, k) => <div key={k} data-k={k} ref={el => { els.current[k] = el; }} className={"stp" + (k === on ? " on" : "")}><div><div className="k">{k + 1} of {steps.length}</div><div className="rich">{x.rich(s.text)}</div></div></div>)}</div>
  </div>;
}

/* ── Photo wall: the gallery, every photo at once ── */
export function Wall({ b, x }) {
  const items = (b.items || []).filter(it => x.src(it.url));
  const [open, setOpen] = useState(-1);
  if (!items.length) return <div className="empty">Photo gallery</div>;
  // The first press shows the caption on the photo; a second opens the photo full screen.
  const press = (k, it) => { if (open === k && x.zoom) x.zoom(it); else setOpen(open === k ? -1 : k); };
  return <div className="wall">{items.map((it, k) => <button type="button" className="tl2" key={k} aria-expanded={open === k} onClick={() => press(k, it)}>
    <img src={x.src(it.url)} alt={it.alt || ""} loading="lazy" />
    {open === k && <span className="cp">{has(it.cap) && <span>{it.cap}</span>}{has(it.credit) && <b>{it.credit}</b>}{x.zoom && <u>Press again to see the photo larger</u>}</span>}
  </button>)}</div>;
}

/* ── Scored quiz ── */
function QuizPlus({ b, x }) {
  const qs = (b.qs || []).filter(q => has(q.q));
  const [n, setN] = useState(0), [pick, setPick] = useState(null), [score, setScore] = useState(0);
  if (n >= qs.length) return <div className="blk col"><div className="quiz score">
    <div className="lab">Your score</div>
    <div className="n">{score} / {qs.length}</div>
    <div className="cap2">questions right</div>
    <button type="button" className="go" onClick={() => { setN(0); setPick(null); setScore(0); }}>Start over</button>
  </div></div>;
  const q = qs[n];
  const options = (q.options || []).map((o, i) => [o, i]).filter(([o]) => has(o));
  const choose = (i) => { if (pick != null) return; setPick(i); if (i === q.right) setScore(s => s + 1); };
  return <div className="blk col"><div className="quiz">
    <div className="lab">Question {n + 1} of {qs.length}</div><div className="hd q">{q.q}</div>
    <div className="os">{options.map(([o, i]) => <button type="button" key={n + "-" + i} className={pick != null ? (i === q.right ? "right" : "wrong") : ""} onClick={() => choose(i)}>{o}</button>)}</div>
    {pick != null && has(q.ans) && <p className="ans">{q.ans}</p>}
    {pick != null && <button type="button" className="go nx" onClick={() => { setN(n + 1); setPick(null); }}>{n + 1 < qs.length ? "Next question" : "See your score"}</button>}
  </div></div>;
}

/* ── Poll: the one block that saves what a reader picks ── */
const voteKey = (ctx, b) => "xr-vote-" + (ctx?.id || "") + "-" + b.id;
async function votes(ctx, body) {
  const preview = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("preview") || "" : "";
  const r = body
    ? await fetch("/api/exhibit?class=" + encodeURIComponent(ctx.cls), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "vote", id: ctx.id, preview, ...body }) })
    : await fetch("/api/exhibit?class=" + encodeURIComponent(ctx.cls) + "&id=" + encodeURIComponent(ctx.id) + "&votes=1&preview=" + encodeURIComponent(preview));
  const out = await r.json().catch(() => ({}));
  if (!r.ok || !out.ok) throw new Error(out.error || "The vote did not go through.");
  return out.votes || {};
}
function Poll({ b, x }) {
  const options = (b.options || []).map((o, i) => [o, i]).filter(([o]) => has(o));
  const [mine, setMine] = useState(null), [counts, setCounts] = useState(null), [bad, setBad] = useState(""), [busy, setBusy] = useState(false);
  const live = !x.still && !!x.ctx?.id && x.ctx.id !== "sample";
  useEffect(() => {
    if (!live) return;
    let was = null;
    try { const v = window.localStorage.getItem(voteKey(x.ctx, b)); if (v != null && v !== "") was = Number(v); } catch { /* a browser with storage off votes fresh each visit */ }
    if (was == null || !Number.isFinite(was)) return;
    setMine(was);
    let on = true;
    votes(x.ctx).then(v => { if (on) setCounts(v[b.id] || []); }).catch(() => { if (on) setCounts([]); });
    return () => { on = false; };
  }, [live, b.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const choose = async (i) => {
    if (busy || mine != null) return;
    // In the builder and on the sample the press shows the result without saving a vote.
    if (!live) { setMine(i); setCounts(options.map(([, k]) => (k === i ? 1 : 0)).reduce((a, n, idx) => { a[options[idx][1]] = n; return a; }, [])); return; }
    setBusy(true); setBad("");
    try { const v = await votes(x.ctx, { block: b.id, option: i }); setMine(i); setCounts(v[b.id] || []); try { window.localStorage.setItem(voteKey(x.ctx, b), String(i)); } catch { /* the vote still counted */ } }
    catch (e) { setBad(e.message || "The vote did not go through. Try again."); }
    setBusy(false);
  };
  const total = counts ? options.reduce((n, [, i]) => n + (Number(counts[i]) || 0), 0) : 0;
  return <div className="blk col"><div className="quiz poll">
    <div className="lab">Poll</div><div className="hd q">{b.q}</div>
    {mine == null || !counts
      ? <div className="os">{options.map(([o, i]) => <button type="button" key={i} disabled={busy} onClick={() => choose(i)}>{o}</button>)}</div>
      : <><div className="res">{options.map(([o, i]) => { const c = Number(counts[i]) || 0, p = total ? Math.round(c / total * 100) : 0; return <div className={"r1" + (i === mine ? " mine" : "")} key={i}><span className="l">{o}{i === mine && <small>Your pick</small>}</span><span className="p">{p}%</span><span className="tk"><i style={{ width: p + "%" }} /></span></div>; })}</div>
        <div className="tot">{total === 1 ? "1 vote" : total.toLocaleString("en-US") + " votes"}{!live && ". Votes are counted on the finished page."}</div></>}
    {bad && <p className="bad" role="alert">{bad}</p>}
  </div></div>;
}

const KINDS = { divider: Divider, person: Person, chart: Chart, table: Table, guess: Guess, flip: Flip, tap: Tap, cards: FilterCards, more: More, views: Views, scroll: Scroll, quizplus: QuizPlus, poll: Poll };
export const isExtra = (t) => Object.prototype.hasOwnProperty.call(KINDS, t);

/** One of the new blocks. Empty, it shows a frame in the builder and nothing on the finished page. */
export function Extra({ b, x }) {
  const K = KINDS[b.t];
  if (!K) return null;
  const filled = b.t === "divider" ? true : b.t === "person" ? has(b.name) || has(b.text) || !!x.src(b.url) : blockFilled(b);
  if (!filled) return x.still ? <Empty b={b} /> : null;
  return <K b={b} x={x} />;
}
