// The final project builder: the form on the left, the finished page live on
// the right, the way the audio story builder works.
//
// Andrew, 2026-11-23: "I want to give them a website builder, but on our
// page, I want to keep it relatively simple." A student picks one of three
// ways to make the project (an exhibit, a film, their own HTML), and every
// way carries a headline, a summary and sources. His answers that shape this
// file:
//   - Pre-production is the first step here, not a sheet of its own: name
//     the pages and say what goes on each. That outline is graded Thursday,
//     December 3, and is already the exhibit's skeleton.
//   - Nothing is handed in. "The deadline takes whatever is there": the
//     builder saves as they type and locks Friday, December 11, at 11:59 PM.
//   - Partners share one exhibit and either can edit. A save merges with the
//     partner's (model.js mergeDocs), so neither overwrites the other.
//   - A checklist per class ticks itself and never blocks anything.
//   - Undo brings back a deleted block or page.
//   - Laptop for building; a phone gets the form above the page.
//
// Andrew, 2026-12-02, on adding blocks: "they should be able to add it
// directly on to the right panel of the site... the left panel is page
// outline on bottom, block adder on top. they click add, a block adder window
// pops up on left, and then in the much larger right side, they drag and drop
// to add to the page." And: "use mailchimp's style of building emails as a
// template". So Add a block opens the block list over the outline, a block is
// dragged from the list onto the page and a line shows where the block will
// land, and a press on a block still adds the block for anyone not dragging.
// The picked block carries a small bar on the page: drag, up, down, remove.
//
// The same day: "allow them to leave notes for their partner or themselves. a
// notes drawer". Notes opens a drawer over the left panel. A note carries who
// wrote it and when, can be marked done, and can be removed with Undo. Notes
// live in the project's file (doc.memos) and merge one by one, like sources.

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Reader, { useExhibitFonts } from "./reader.jsx";
import { GROUPS, noteSafe, BLOCKS, blockName, newBlock, newPage, newSource, WAYS, TYPES, PALETTES, LAYOUTS, MAX_PAGES, SUMMARY_WORDS, FINAL_DUE, OUTLINE_DUE, ALL_TOPICS, PART_SAY, asksOf, words, wordCount, checklist, outlineDone, mergeDocs, videoOf, embedOf, safeUrl, exhibitHref } from "./model.js";
import { loadMine, saveDoc, upload, loadNotes, dropNote } from "./client.js";
import { SAY, GLYPH } from "./say.jsx";
import Guide from "./guide.jsx";
import { PreCard } from "./prefeedback.jsx";
import { ExtraEditor, EXTRA_FORMS } from "./forms.jsx";
import { ENGINE } from "../../config/registry.js";
import { defaultCopy } from "../finalproject/sheet.jsx";

const CSS = `
/* The builder in the class site's own look: the theme's paper, cards and
   greys, Lora for a title and Outfit for the rest, sixteen of rounding on a
   card and twelve on anything pressed. --xa is the class colour, and means
   one thing: this can be pressed, or this is the one picked. */
.xb{--xa:#4c1d95;--serif:'Lora',Georgia,serif;--ink:var(--text-primary,#1c1917);--ink2:var(--text-secondary,#57534e);--ink3:var(--text-muted,#6b655f);
  --page:var(--surface-page,#fafaf9);--card:var(--surface-card,#fff);--sunk:var(--surface-sunk,#f6f4f1);--ls:var(--line-soft,#f0edea);--lst:var(--line-strong,#e3ded8);--lg:var(--line-ghost,#c9c2ba);
  --ok:var(--state-ok,#0f766e);--late:var(--state-late,#c81e1e);--warn:var(--state-warn,#b45309);
  position:fixed;inset:0;z-index:60;display:grid;grid-template-columns:minmax(400px,480px) minmax(0,1fr);background:var(--page);color:var(--ink);font:16px/1.45 var(--font-body,'Outfit',-apple-system,BlinkMacSystemFont,sans-serif);text-align:left}
.xb *{box-sizing:border-box}
.xb button,.xb input,.xb textarea,.xb select{font-family:inherit}
.xb .side{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--lst);position:relative}
.xb .top{padding:16px 20px 0;flex:none}
.xb .top .row{display:flex;align-items:center;gap:12px;justify-content:space-between}
.xb .back{color:var(--ink2);text-decoration:none;font-weight:600;font-size:15px}
.xb .back:hover{color:var(--ink)}
.xb .saved{display:inline-flex;align-items:center;gap:8px;font-size:15px;font-weight:600;color:var(--ok)}
.xb .saved::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor}
.xb .saved.busy{color:var(--ink3)}
.xb .saved.busy::before{animation:xb-pulse .9s ease-in-out infinite}
.xb .saved.bad{color:var(--late)}
@keyframes xb-pulse{50%{opacity:.25;transform:scale(.7)}}
.xb .name{font:500 30px/1.08 var(--serif);margin:12px 0 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.xb .due{font-size:15px;color:var(--ink2)}
.xb .left{font-weight:600;color:var(--warn)}
.xb .meterbar{height:8px;background:var(--sunk);border-radius:999px;overflow:hidden;margin-top:14px;box-shadow:inset 0 0 0 1px var(--ls)}
.xb .meterbar i{display:block;height:100%;border-radius:999px;background:var(--ok);transition:width .4s ease}
.xb .steps{display:flex;gap:2px;margin-top:14px;padding:3px;background:var(--sunk);border-radius:12px;flex-wrap:wrap}
.xb .steps button{flex:1 0 30%;font-size:15px;font-weight:600;color:var(--ink2);background:none;border:0;border-radius:10px;min-height:40px;padding:0 10px;cursor:pointer;white-space:nowrap}
.xb .steps button:hover{color:var(--ink)}
.xb .steps button[aria-current="true"]{background:var(--card);color:var(--ink);box-shadow:0 1px 2px rgba(28,25,23,.14)}
.xb .steps .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--ok);margin-left:6px;vertical-align:1px}
.xb .pane{flex:1;min-height:0;overflow-y:auto;padding:20px 20px 96px;margin-top:14px;border-top:1px solid var(--ls)}
.xb h3{font:600 20px/1.2 var(--serif);color:var(--ink);margin:30px 0 12px}
.xb h3:first-child{margin-top:0}
.xb p.say{margin:0 0 14px;color:var(--ink2);font-size:16px}
.xb label.f{display:block;margin-bottom:14px}
.xb label.f > span{display:flex;justify-content:space-between;gap:10px;font-size:15px;font-weight:600;color:var(--ink);margin-bottom:6px}
.xb div.f{display:block;margin-bottom:14px}
.xb .mkh{display:flex;align-items:center;justify-content:space-between;gap:6px 10px;flex-wrap:wrap;margin-bottom:6px}
.xb .mkh > span{font-size:15px;font-weight:600;color:var(--ink)}
.xb .mkh .tb{margin-bottom:0}
.xb .mkh .tb .btn{min-height:32px;padding:3px 10px}
.xb .mkh .tb select{min-height:32px;padding:3px 8px;font-size:14px}
.xb label.f > span em{font-style:normal;font-weight:500;color:var(--ink3)}
.xb label.f > span em.over{color:var(--late)}
.xb input[type=text],.xb input[type=url],.xb textarea,.xb select{width:100%;font-size:16px;line-height:1.4;color:var(--ink);background:var(--card);border:1.5px solid var(--lst);border-radius:12px;padding:10px 13px;min-height:44px}
.xb textarea{resize:vertical;min-height:84px}
.xb input::placeholder,.xb textarea::placeholder{color:var(--ink3)}
.xb input:focus,.xb textarea:focus,.xb select:focus{outline:0;border-color:var(--xa);box-shadow:0 0 0 3px color-mix(in srgb,var(--xa) 18%,transparent)}
.xb input[type=checkbox],.xb input[type=radio]{accent-color:var(--xa);width:18px;height:18px}
.xb button:focus-visible,.xb a:focus-visible{outline:2px solid var(--xa);outline-offset:2px}
.xb .btn{font-size:15px;font-weight:600;color:#fff;background:var(--xa);border:0;border-radius:12px;min-height:44px;padding:0 16px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
.xb .btn.ghost{background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1px var(--lst)}
.xb .btn.ghost:hover{background:var(--sunk)}
.xb .btn.sm{min-height:36px;padding:0 12px;font-size:15px;border-radius:10px}
.xb .btn:disabled{opacity:.5;cursor:default}
.xb .rowb{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.xb .tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
.xb .tile{font-size:17px;font-weight:600;line-height:1.2;color:var(--ink);background:var(--card);border:0;box-shadow:inset 0 0 0 1px var(--lst);border-radius:16px;padding:14px 14px 15px;cursor:pointer;text-align:left;transition:transform .12s ease}
.xb .tile:hover{transform:translateY(-2px)}
.xb .topics{display:grid;gap:8px;margin-bottom:16px}
.xb .topics .tile{font-weight:500;line-height:1.35;width:100%}
.xb .tile .tpart{display:block;font-weight:400;font-size:15px;line-height:1.4;margin-top:10px;white-space:pre-wrap}
.xb .tile .tpart i{display:block;font-style:normal;font-size:13px;opacity:.7;margin-bottom:2px}
.xb .team{font-size:17px;margin:0 0 14px;padding:12px 16px;border-radius:12px;background:color-mix(in srgb,var(--xa) 10%,transparent)}
.xb .team.draft{margin:22px 0 4px}
.xb .okmark{display:inline-block;margin-right:8px;padding:1px 8px;border-radius:99px;font-weight:600;background:color-mix(in srgb,currentColor 12%,transparent)}
.xb .okmark.yes{background:var(--xa);color:#fff}
.xb .tile small{display:block;font-weight:400;color:var(--ink2);margin-top:5px;font-size:14px;line-height:1.3}
.xb .tile[aria-pressed="true"]{background:var(--xa);box-shadow:none;color:#fff}
.xb .tile[aria-pressed="true"] small{color:#fff}
.xb .item{background:var(--card);border-radius:16px;box-shadow:0 0 0 1px var(--ls);margin-bottom:8px;transition:box-shadow .15s ease}
.xb .item.on{box-shadow:0 0 0 2px var(--xa)}
.xb .item > .hd{display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;min-height:56px;cursor:pointer}
.xb .item > .hd b{font-size:16px;font-weight:600;color:var(--ink);flex:none}
.xb .item > .hd span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink2);font-size:15px}
.xb .item > .hd .gl{flex:none;width:36px;height:36px;border-radius:10px;background:color-mix(in srgb,var(--xa) 10%,var(--card));color:var(--xa);display:grid;place-items:center}
.xb .item > .hd .grab{flex:none;color:var(--lg);cursor:grab;display:grid;place-items:center;margin:0 -4px 0 -4px}
.xb .item > .bd{padding:6px 14px 14px}
.xb .item .item{background:var(--sunk);box-shadow:none}
.xb .item.drag{opacity:.4}
.xb .item.over{box-shadow:0 -3px 0 var(--xa),0 0 0 1px var(--ls)}
.xb .item.new{animation:xb-in .35s ease}
@keyframes xb-in{from{opacity:0;transform:translateY(8px)}}
.xb .ic{flex:none;width:34px;height:34px;border-radius:10px;border:0;background:none;color:var(--ink2);cursor:pointer;display:grid;place-items:center}
.xb .ic svg{width:16px;height:16px}
.xb .ic:hover{background:var(--sunk);color:var(--ink)}
.xb .ic:disabled{opacity:.3;cursor:default}
.xb .ptabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}
.xb .ptabs button{font-size:15px;font-weight:600;color:var(--ink);background:var(--card);border:0;box-shadow:inset 0 0 0 1px var(--lst);border-radius:999px;min-height:40px;padding:0 16px;cursor:pointer}
.xb .ptabs button[aria-current="true"]{background:var(--ink);color:var(--page);box-shadow:none}
.xb .grp{font-size:16px;font-weight:600;color:var(--ink2);margin:18px 0 8px}
.xb .tb{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}
.xb .tb select{width:auto;min-height:36px;padding:4px 10px;font-size:15px;border-radius:10px}
.xb .tip{font-size:14px;color:var(--ink3);margin:8px 0 0}
.xb .thumb{width:100%;max-height:170px;object-fit:cover;border-radius:12px;display:block;margin-bottom:8px;background:var(--sunk)}
.xb .drop{display:flex;flex-direction:column;gap:4px;align-items:center;border:1.5px dashed var(--lg);border-radius:12px;padding:16px;text-align:center;color:var(--ink);font-weight:600;cursor:pointer;margin-bottom:12px;background:var(--card);transition:border-color .12s ease, background .12s ease}
.xb .drop:hover,.xb .drop.over{border-color:var(--xa);background:color-mix(in srgb,var(--xa) 6%,var(--card))}
.xb .drop input{display:none}
.xb .drop small{font-weight:400;color:var(--ink3);font-size:14px}
.xb .drop.busy{cursor:default;border-style:solid}
.xb .drop .meter{display:block;width:100%;height:8px;border-radius:999px;background:var(--sunk);overflow:hidden;margin-top:4px}
.xb .drop .meter i{display:block;height:100%;background:var(--xa);transition:width .15s linear}
.xb .err{color:var(--late);font-size:15px;font-weight:500;margin:0 0 12px}
.xb .chk{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;min-height:52px;padding:8px 0;background:none;border:0;border-bottom:1px solid var(--ls);color:inherit;font-size:16px;text-align:left;cursor:pointer}
.xb .chk:hover span:nth-child(2){text-decoration:underline}
.xb .chk .m{width:26px;height:26px;border-radius:50%;border:2px solid var(--lg);display:grid;place-items:center;color:#fff}
.xb .chk .m svg{width:15px;height:15px;opacity:0}
.xb .chk.ok .m{background:var(--ok);border-color:var(--ok)}
.xb .chk.ok .m svg{opacity:1}
.xb .chk .c{font-variant-numeric:tabular-nums;color:var(--ink2);font-weight:600;font-size:15px}
.xb .chk.ok .c{color:var(--ok)}
.xb .tally{margin:0 0 10px;font-size:17px;color:var(--ink2)}
.xb .tally b{color:var(--ink);font-weight:600}
.xb .link{display:flex;gap:8px;margin-bottom:12px}
.xb .link input{flex:1}
.xb .note{background:var(--card);box-shadow:0 0 0 1px var(--ls);border-radius:16px;padding:14px 16px;margin-bottom:8px}
.xb .note b{font-weight:600}
.xb .note small{color:var(--ink3);display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px;font-size:14px}
.xb .lock{background:#fdf1e6;color:#7c3a05;font-weight:600;padding:12px 20px}
.xb .flip{display:none}
.xb.pre{display:block;overflow-y:auto}
.xb.pre .view,.xb.pre .meterbar,.xb.pre .steps,.xb.pre .flip{display:none}
.xb.pre .side{max-width:760px;margin:0 auto;border-right:0;min-height:100%}
.xb.pre .pane{overflow:visible}
.xb .load{grid-column:1/-1;display:grid;place-items:center;font:500 26px var(--serif);color:var(--ink2)}
.xb .picker{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.xb .picker button{display:grid;grid-template-columns:40px minmax(0,1fr);gap:2px 12px;align-items:center;text-align:left;background:var(--card);border:0;box-shadow:inset 0 0 0 1px var(--ls);border-radius:16px;padding:12px;cursor:pointer;color:var(--ink);transition:transform .1s ease, box-shadow .1s ease}
.xb .picker button:hover{box-shadow:inset 0 0 0 2px var(--xa);transform:translateY(-1px)}
.xb .picker button:active{transform:scale(.98)}
.xb .picker .g{grid-row:1/3;width:40px;height:40px;border-radius:12px;background:color-mix(in srgb,var(--xa) 10%,var(--card));color:var(--xa);display:grid;place-items:center}
.xb .picker b{font-size:16px;font-weight:600;line-height:1.2}
.xb .picker small{font-size:14px;color:var(--ink2);line-height:1.3}
.xb .addhere{display:flex;align-items:center;gap:8px;width:100%;justify-content:center;font-size:16px;font-weight:600;color:#fff;background:var(--xa);border:0;border-radius:12px;min-height:48px;padding:0 16px;cursor:pointer;margin-top:4px}
.xb .addhere:hover{filter:brightness(1.08)}
.xb .addhere.thin{background:none;color:var(--ink2);border:1.5px dashed var(--lg);min-height:44px;margin:0 0 8px}
.xb .addhere.thin:hover{color:var(--ink);border-color:var(--xa);filter:none}
.xb .addhere:disabled{opacity:.5;cursor:default}
.xb .toasts{position:absolute;left:20px;right:20px;bottom:16px;z-index:3;display:flex;flex-direction:column;gap:8px;align-items:flex-start;pointer-events:none}
.xb .toast{pointer-events:auto;display:flex;gap:10px;align-items:center;background:var(--ink);color:var(--page);border-radius:12px;padding:10px 16px;font-weight:600;box-shadow:0 8px 30px rgba(28,25,23,.28);animation:xb-in .25s ease}
.xb .toast .tk{width:22px;height:22px;border-radius:50%;background:var(--ok);color:#fff;display:grid;place-items:center}
.xb .toast .tk svg{width:13px;height:13px}
.xb .toast.undo{padding:6px 6px 6px 16px}
.xb .toast.undo .btn{background:var(--page);color:var(--ink)}
.xb .view{min-width:0;min-height:0;overflow-y:auto;background:var(--sunk);position:relative}
.xb .viewbar{position:sticky;top:0;z-index:50;display:flex;gap:8px;align-items:center;justify-content:space-between;background:var(--card);color:var(--ink);padding:8px 16px;border-bottom:1px solid var(--lst)}
.xb .viewbar .seg{display:flex;gap:2px;background:var(--sunk);border-radius:12px;padding:3px}
.xb .viewbar .seg button{display:flex;gap:8px;align-items:center;font-size:15px;font-weight:600;color:var(--ink2);background:none;border:0;border-radius:10px;min-height:38px;padding:0 14px;cursor:pointer}
.xb .viewbar .seg button[aria-pressed="true"]{background:var(--card);color:var(--ink);box-shadow:0 1px 2px rgba(28,25,23,.14)}
.xb .viewbar .seg svg{width:16px;height:16px}
.xb .viewbar a{display:inline-flex;gap:8px;align-items:center;font-size:15px;font-weight:600;color:var(--ink);text-decoration:none;background:var(--card);box-shadow:inset 0 0 0 1px var(--lst);border-radius:12px;min-height:40px;padding:0 14px;margin-left:8px}
.xb .viewbar a:hover{background:var(--sunk)}
.xb .viewbar a svg{width:15px;height:15px}
.xb .stage{margin:0 auto;transition:max-width .3s ease;background:#fff;min-height:100%}
.xb .stage.phone{max-width:402px;margin:20px auto 40px;border-radius:28px;overflow:hidden;box-shadow:0 0 0 8px var(--card),0 0 0 9px var(--lst),0 20px 50px rgba(28,25,23,.18);min-height:0}
.xb .stage .xr .bar{top:57px}
.xb .pick{cursor:pointer;position:relative;transition:outline-color .15s ease}
.xb .pick.on{outline:3px solid var(--xa);outline-offset:6px;border-radius:6px}
.xb .pick:hover{outline:2px dashed var(--xa);outline-offset:6px;border-radius:6px}
.xb .pick.flash{animation:xb-flash 1s ease}
@keyframes xb-flash{0%,60%{outline:3px solid var(--xa);outline-offset:6px;border-radius:6px}100%{outline:3px solid transparent;outline-offset:6px}}
.xb .ghostb{margin:20px auto 0;max-width:740px;border:2px dashed var(--lg);border-radius:10px;padding:14px;color:var(--ink2);font-size:15px;font-weight:600;text-align:center}
.xb .hello{background:var(--xa);color:#fff;border-radius:16px;padding:20px 20px 18px;margin-bottom:22px;font-size:16px;line-height:1.5}
.xb .hello b{font:500 26px/1.1 var(--serif);display:block;margin-bottom:8px}
.xb .hello a{display:inline-flex;align-items:center;min-height:44px;margin-top:14px;padding:0 16px;border-radius:12px;background:#fff;color:var(--xa);font-weight:600;text-decoration:none}
.xb .stepfoot{display:flex;justify-content:space-between;gap:10px;margin-top:28px;padding-top:18px;border-top:1px solid var(--ls)}
.xb .looks{display:grid;gap:8px;margin-bottom:16px}
.xb .lookt{display:block;width:100%;text-align:left;border:0;box-shadow:inset 0 0 0 1px var(--lst);border-radius:16px;padding:18px 18px 14px;cursor:pointer;background:#faf6ee;color:#1d1a16;transition:transform .12s ease}
.xb .lookt:hover{transform:translateY(-2px)}
.xb .lookt[aria-pressed="true"]{box-shadow:inset 0 0 0 3px var(--xa)}
.xb .lookt .h{display:block;font-size:34px;line-height:1.05;margin-bottom:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xb .lookt .n{font-size:15px;font-weight:600;color:#57534e}
.xb .pals{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:16px}
.xb .palt{aspect-ratio:3/4;border-radius:14px;border:0;box-shadow:0 0 0 1px var(--lst);cursor:pointer;padding:0;overflow:hidden;display:flex;flex-direction:column;transition:transform .12s ease}
.xb .palt:hover{transform:translateY(-3px)}
.xb .palt[aria-pressed="true"]{box-shadow:0 0 0 3px var(--xa)}
.xb .palt .a{flex:1.3;display:flex;align-items:flex-end;padding:8px}
.xb .palt .a i{display:block;width:60%;height:6px;border-radius:2px}
.xb .palt .p{flex:1;padding:8px;display:flex;flex-direction:column;gap:5px}
.xb .palt .p i{display:block;height:3px;border-radius:2px;opacity:.55}
.xb .starts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:6px}
.xb .starts button{text-align:left;background:var(--card);border:0;box-shadow:inset 0 0 0 1px var(--ls);border-radius:16px;padding:14px;cursor:pointer;color:var(--ink);transition:transform .12s ease, box-shadow .12s ease}
.xb .starts button:hover{box-shadow:inset 0 0 0 2px var(--xa);transform:translateY(-2px)}
.xb .starts b{display:block;font:500 20px/1.1 var(--serif);margin-bottom:10px}
.xb .starts .mini{display:flex;flex-direction:column;gap:4px;background:var(--sunk);border-radius:10px;padding:10px}
.xb .starts .mini i{display:block;height:7px;border-radius:2px;background:var(--lg)}
.xb .starts .mini i.t{width:86%}.xb .starts .mini i.h{width:48%;height:10px;background:var(--ink)}.xb .starts .mini i.p{height:26px;background:color-mix(in srgb,var(--xa) 55%,var(--card))}.xb .starts .mini i.q{height:16px;background:var(--xa)}.xb .starts .mini i.n{width:30%;height:18px;background:var(--warn)}.xb .starts .mini i.a{width:70%;height:12px;border-radius:6px;background:var(--ok)}
.xb .rowhd{display:flex;align-items:center;gap:2px;margin:-4px -6px 8px 0}
.xb .rowhd b{flex:1;font-size:15px;font-weight:600;color:var(--ink2)}
.xb .adderhd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.xb .adderhd h3{margin:0}
.xb .picker button[draggable="true"]{cursor:grab}
.xb .notebox{background:var(--sunk);border-radius:12px;padding:12px 12px 4px;margin-bottom:8px}
.xb .pick.da::before,.xb .pick.db::after{content:"";position:absolute;left:0;right:0;height:6px;border-radius:3px;background:var(--xa);z-index:5;pointer-events:none}
.xb .pick.da::before{top:-14px}
.xb .pick.db::after{bottom:-14px}
.xb .view.dragging .pick{outline:2px dashed color-mix(in srgb,var(--xa) 40%,transparent);outline-offset:6px;border-radius:6px}
.xb .view.dragging .pick > *{pointer-events:none}
/* No height of its own, so the page under the pointer does not jump when a drag starts. */
.xb .dropnote{position:sticky;top:57px;z-index:49;height:0}
.xb .dropnote b{display:block;background:var(--xa);color:#fff;font-size:16px;font-weight:600;text-align:center;padding:10px 16px}
.xb .ptool{position:absolute;top:-24px;right:8px;z-index:6;display:flex;gap:2px;background:var(--ink);border-radius:12px;padding:3px;box-shadow:0 4px 14px rgba(28,25,23,.25)}
.xb .ptool button,.xb .ptool span{width:36px;height:36px;border-radius:9px;border:0;background:none;color:var(--page);display:grid;place-items:center;cursor:pointer;padding:0}
.xb .ptool span{cursor:grab}
.xb .ptool button:hover:not(:disabled),.xb .ptool span:hover{background:color-mix(in srgb,var(--page) 20%,transparent)}
.xb .ptool button:disabled{opacity:.35;cursor:default}
.xb .ptool svg{width:17px;height:17px}
.xb .ptool span svg{stroke-width:3.2}
.xb .top .row .right{display:flex;align-items:center;gap:12px}
.xb .subd{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0 0;padding:8px 8px 8px 16px;border-radius:12px;font-size:16px;font-weight:600;color:var(--ink);background:color-mix(in srgb,var(--ok) 18%,transparent)}
.xb .top .sure{margin:12px 0 0}
.xb .drawer{position:absolute;inset:0;z-index:8;background:var(--page);display:flex;flex-direction:column}
.xb.pre .drawer{position:fixed;left:50%;transform:translateX(-50%);width:100%;max-width:760px}
.xb .drawer .dh{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 20px 12px;border-bottom:1px solid var(--ls);flex:none}
.xb .drawer .dh h3{margin:0;font-size:24px}
.xb .drawer .dl{flex:1;min-height:0;overflow-y:auto;padding:16px 20px}
.xb .drawer .df{flex:none;padding:14px 20px 18px;border-top:1px solid var(--lst);background:var(--card)}
.xb .drawer .df textarea{min-height:72px;margin-bottom:10px}
.xb .memo{background:var(--card);box-shadow:0 0 0 1px var(--ls);border-radius:16px;padding:14px 16px;margin-bottom:8px}
.xb .memo .mt{white-space:pre-wrap;overflow-wrap:anywhere}
.xb .memo.done{background:var(--sunk);box-shadow:none}
.xb .memo.done .mt{text-decoration:line-through;color:var(--ink2)}
.xb .memo .mb{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px;font-size:14px;color:var(--ink2)}
.xb .memo .mb span{flex:1;min-width:120px}
.xb .confetti{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:4}
.xb .confetti i{position:absolute;top:-12px;width:9px;height:14px;border-radius:2px;animation:xb-fall linear forwards}
@keyframes xb-fall{to{transform:translateY(110vh) rotate(720deg);opacity:.9}}
@media (prefers-reduced-motion:reduce){ .xb *{animation:none!important;transition:none!important} .xb .confetti{display:none} }
@media (max-width:980px){
  .xb{grid-template-columns:minmax(0,1fr)}
  .xb .flip{display:inline-flex}
  .xb.show-view .side{display:none}
  .xb:not(.show-view) .view{display:none}
  .xb .flipback{position:fixed;right:14px;bottom:14px;z-index:70}
}
`;

const now = () => Date.now();
const PAL_HEX = { orange: ["#d9541e", "#17324d", "#faf6ee", "#1d1a16"], green: ["#1c7a41", "#dbe64a", "#f5f8f1", "#12231a"], blue: ["#1560c8", "#ff5d62", "#f4f8fc", "#0e2033"], red: ["#b01f2d", "#f3b62f", "#fcf6f3", "#2a1114"], violet: ["#5a3ed2", "#17b89f", "#f7f5fc", "#1e1534"] };
const TYPE_FACE = { news: { fontFamily: "Newsreader, Georgia, serif", fontWeight: 600 }, museum: { fontFamily: "Archivo, sans-serif", fontWeight: 850, fontStretch: "72%", textTransform: "uppercase" }, magazine: { fontFamily: "'Instrument Serif', Georgia, serif", fontStyle: "italic", fontWeight: 400 } };
const dateSay = (iso) => new Date(iso).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" });

function F({ label, value, onChange, area, rows = 3, hint, over, type = "text", placeholder }) {
  return <label className="f"><span>{label}{hint != null && <em className={over ? "over" : ""}>{hint}</em>}</span>
    {area ? <textarea rows={rows} value={value || ""} placeholder={placeholder} onChange={e => onChange(e.target.value)} /> : <input type={type} value={value || ""} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
  </label>;
}

const Toast = createContext(() => {});

function Upload({ classId, as, accept, say, onDone, what = "File" }) {
  const toast = useContext(Toast);
  const [pct, setPct] = useState(null), [err, setErr] = useState(""), [over, setOver] = useState(false);
  const send = async (file) => {
    if (!file) return;
    setErr(""); setPct(0);
    try { const out = await upload(classId, file, { as, onProgress: p => setPct(Math.round(p * 100)) }); setPct(null); onDone(out); toast(what + " added"); }
    catch (e) { setPct(null); setErr(e.message || "The file did not go up."); }
  };
  return <>
    <label className={"drop" + (over ? " over" : "") + (pct != null ? " busy" : "")}
      onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); send(e.dataTransfer.files?.[0]); }}>
      {pct != null ? <><span>Sending, {pct}%</span><span className="meter"><i style={{ width: pct + "%" }} /></span></> : <><span>{say}</span><small>or drop the file here</small></>}
      <input type="file" accept={accept} disabled={pct != null} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; send(f); }} />
    </label>
    {err && <p className="err">{err}</p>}
  </>;
}
const IMG = "image/*,.heic,.heif";
const AUD = "audio/*,.m4a,.mp3,.wav,.aac";

function ImageFields({ classId, as, url, alt, credit, cap, set, keys = ["url", "alt", "credit", "cap"], noCap }) {
  const [ku, ka, kc, kp] = keys;
  return <>
    {safeUrl(url) && <img className="thumb" src={url} alt="" />}
    <Upload classId={classId} as={as} accept={IMG} what="Image" say={url ? "Replace the image" : "Choose an image"} onDone={o => set({ [ku]: o.url })} />
    <F label="Describe the image for a reader who cannot see the image" value={alt} onChange={v => set({ [ka]: v })} />
    <F label="Credit" value={credit} onChange={v => set({ [kc]: v })} placeholder="Photo: Name, where the image is from" />
    {!noCap && <F label="Caption" value={cap} onChange={v => set({ [kp]: v })} />}
  </>;
}

// A box of words in any block, with the text block's Bold, Italic and source
// link over it. A student in COMM 118, 2026-12-07: "is there any way that we
// can hyperlink things that aren't simply in the text boxes (ex: on the flip
// cards or when it's the photo & scroll)." The marks were already drawn in
// most of these blocks; nothing in their forms wrote them. Defined here and
// handed to forms.jsx whole, so the box is the same box on every key press.
// With nothing selected, Bold, Italic and a source link take the word the
// cursor is in, so a student does not have to drag over it first.
const WORD = "[\\p{L}\\p{N}'\u2019-]";
const wordAt = (t, a, z) => {
  if (a !== z) return [a, z];
  const l = t.slice(0, a).match(new RegExp(WORD + "+$", "u")), r = t.slice(a).match(new RegExp("^" + WORD + "+", "u"));
  return [a - (l ? l[0].length : 0), z + (r ? r[0].length : 0)];
};
function Marks({ label, value, onChange, rows = 3, sources, onNewSource }) {
  const ref = useRef(null);
  const wrap = (before, after) => {
    const el = ref.current; if (!el) return;
    const t = value || "", [a, z] = wordAt(t, el.selectionStart, el.selectionEnd);
    const mid = t.slice(a, z) || "words";
    onChange(t.slice(0, a) + before + mid + after + t.slice(z));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + mid.length); });
  };
  const keys = (e) => { if (!(e.metaKey || e.ctrlKey)) return; const k = e.key.toLowerCase(); if (k === "b") { e.preventDefault(); wrap("**", "**"); } if (k === "i") { e.preventDefault(); wrap("_", "_"); } };
  return <div className="f"><div className="mkh"><span>{label}</span>
    <div className="tb">
      <button type="button" className="btn ghost sm" title="Command B" onClick={() => wrap("**", "**")}><b>Bold</b></button>
      <button type="button" className="btn ghost sm" title="Command I" onClick={() => wrap("_", "_")}><i>Italic</i></button>
      <select value="" aria-label="Link the selected words to a source" onChange={e => { const v = e.target.value; if (v === "+") onNewSource(); else if (v) wrap("[[" + v + "|", "]]"); }}>
        <option value="">Link words to a source</option>
        {(sources || []).filter(s => s.title || s.author).map(s => <option key={s.id} value={s.id}>{(s.author || s.title).slice(0, 40)}{s.year ? " " + s.year : ""}</option>)}
        <option value="+">Add a new source</option>
      </select>
    </div></div>
    <textarea ref={ref} rows={rows} value={value || ""} aria-label={label} onChange={e => onChange(e.target.value)} onKeyDown={keys} />
  </div>;
}

function TextEditor({ b, set, sources, onNewSource }) {
  const ref = useRef(null);
  const wrap = (before, after) => {
    const el = ref.current; if (!el) return;
    const t = b.text || "", [a, z] = wordAt(t, el.selectionStart, el.selectionEnd);
    const mid = t.slice(a, z) || "words";
    set({ text: t.slice(0, a) + before + mid + after + t.slice(z) });
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + mid.length); });
  };
  const keys = (e) => { if (!(e.metaKey || e.ctrlKey)) return; const k = e.key.toLowerCase(); if (k === "b") { e.preventDefault(); wrap("**", "**"); } if (k === "i") { e.preventDefault(); wrap("_", "_"); } };
  const pick = (v) => { if (v === "+") onNewSource(); else if (v) wrap("[[" + v + "|", "]]"); };
  // A note on words: the reader presses the words and a short note opens. Written into the text as {{words|note}}.
  const [note, setNote] = useState(null);
  const openNote = () => { const el = ref.current; if (el) setNote({ a: el.selectionStart, z: el.selectionEnd, say: "" }); };
  const picked = note ? noteSafe((b.text || "").slice(note.a, note.z)) : "";
  const addNote = () => { const t = b.text || "", say = noteSafe(note.say); if (!picked || !say) return; set({ text: t.slice(0, note.a) + "{{" + picked + "|" + say + "}}" + t.slice(note.z) }); setNote(null); };
  return <>
    <div className="tb">
      <button type="button" className="btn ghost sm" title="Command B" onClick={() => wrap("**", "**")}><b>Bold</b></button>
      <button type="button" className="btn ghost sm" title="Command I" onClick={() => wrap("_", "_")}><i>Italic</i></button>
      <select value="" aria-label="Link the selected words to a source" onChange={e => pick(e.target.value)}>
        <option value="">Link words to a source</option>
        {sources.filter(s => s.title || s.author).map(s => <option key={s.id} value={s.id}>{(s.author || s.title).slice(0, 40)}{s.year ? " " + s.year : ""}</option>)}
        <option value="+">Add a new source</option>
      </select>
      <button type="button" className="btn ghost sm" onClick={openNote}>Add a note</button>
    </div>
    {note && <div className="notebox">
      {picked
        ? <><F label={"The note a reader sees on \u201c" + picked.slice(0, 40) + (picked.length > 40 ? "\u2026" : "") + "\u201d"} area rows={2} value={note.say} onChange={v => setNote(n => ({ ...n, say: v }))} />
          <div className="rowb" style={{ marginBottom: 8 }}><button type="button" className="btn sm" disabled={!noteSafe(note.say)} onClick={addNote}>Add the note</button><button type="button" className="btn ghost sm" onClick={() => setNote(null)}>Cancel</button></div></>
        : <><p className="err">Select the words in your text first, then press Add a note.</p><div className="rowb" style={{ marginBottom: 8 }}><button type="button" className="btn ghost sm" onClick={() => setNote(null)}>Close</button></div></>}
    </div>}
    <textarea ref={ref} rows={8} value={b.text || ""} onKeyDown={keys} onChange={e => set({ text: e.target.value })} />
    <p className="tip">Select words, then press Bold, Italic, Add a note, or pick a source. Leave a blank line between paragraphs.</p>
  </>;
}

function MapEditor({ b, set }) {
  const [q, setQ] = useState(""), [hits, setHits] = useState(null), [busy, setBusy] = useState(false);
  const find = async () => {
    if (!q.trim()) return; setBusy(true);
    try { const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=5&q=" + encodeURIComponent(q)); setHits(r.ok ? await r.json() : []); } catch { setHits([]); }
    setBusy(false);
  };
  const pins = b.pins || [];
  const pin = (i, patch) => set({ pins: pins.map((p, k) => (k === i ? { ...p, ...patch } : p)) });
  return <>
    <div className="link"><input type="text" value={q} placeholder="Search for a place" onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === "Enter") find(); }} /><button type="button" className="btn ghost" onClick={find} disabled={busy}>Find</button></div>
    {hits && hits.length === 0 && <p className="err">No place by those words. Try a city or an address.</p>}
    {hits && hits.map(h => <button type="button" key={h.place_id} className="btn ghost sm" style={{ display: "block", marginBottom: 6, textAlign: "left" }} onClick={() => { set({ pins: [...pins, { lat: +h.lat, lng: +h.lon, name: String(h.display_name || "").split(",").slice(0, 2).join(","), note: "" }] }); setHits(null); setQ(""); }}>{h.display_name}</button>)}
    {pins.map((p, i) => <div className="item" key={i}><div className="bd" style={{ paddingTop: 12 }}>
      <F label="Name of the place" value={p.name} onChange={v => pin(i, { name: v })} />
      <F label="Note" value={p.note} onChange={v => pin(i, { note: v })} />
      <button type="button" className="btn ghost sm" onClick={() => set({ pins: pins.filter((_, k) => k !== i) })}>Remove the pin</button>
    </div></div>)}
    <F label="Caption" value={b.cap} onChange={v => set({ cap: v })} />
  </>;
}

function BlockEditor({ b, set, sources, classId, as, onNewSource }) {
  const toast = useContext(Toast);
  const SourcePick = ({ k = "source" }) => <label className="f"><span>Source</span><select value={b[k] || ""} onChange={e => (e.target.value === "+" ? onNewSource() : set({ [k]: e.target.value }))}><option value="">None</option>{sources.filter(s => s.title || s.author).map(s => <option key={s.id} value={s.id}>{(s.author || s.title).slice(0, 50)}</option>)}<option value="+">Add a new source</option></select></label>;
  if (EXTRA_FORMS.includes(b.t)) return <ExtraEditor b={b} set={set} sources={sources} classId={classId} as={as} onNewSource={onNewSource} kit={{ F, Marks, Upload, ImageFields, AUD, GLYPH, toast }} />;
  if (b.t === "text") return <TextEditor b={b} set={set} sources={sources} onNewSource={onNewSource} />;
  if (b.t === "heading") return <F label="Heading" value={b.text} onChange={v => set({ text: v })} />;
  if (b.t === "quote") return <><F label="The quote" area value={b.text} onChange={v => set({ text: v })} /><F label="Who said the quote" value={b.who} onChange={v => set({ who: v })} /></>;
  if (b.t === "concept") return <><F label="Concept" value={b.name} onChange={v => set({ name: v })} /><F label="Definition" area value={b.def} onChange={v => set({ def: v })} /><SourcePick /></>;
  if (b.t === "number") return <><F label="The number" value={b.n} onChange={v => set({ n: v })} /><F label="What the number counts" value={b.w} onChange={v => set({ w: v })} /><SourcePick /></>;
  if (b.t === "photo") return <>
    <label className="f"><span>Size</span><select value={b.size} onChange={e => set({ size: e.target.value })}><option value="col">Column width</option><option value="full">Full width</option><option value="pair">Two side by side</option><option value="wrap">Beside the text below</option></select></label>
    <ImageFields classId={classId} as={as} url={b.url} alt={b.alt} credit={b.credit} cap={b.cap} set={set} />
    <label className="f" style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}><input type="checkbox" checked={!!b.mine} onChange={e => set({ mine: e.target.checked, credit: e.target.checked && !b.credit ? "Photo by the makers" : b.credit })} /> I made this image</label>
    {b.size === "pair" && <><h3>The second image</h3><ImageFields classId={classId} as={as} url={b.url2} alt={b.alt2} credit={b.credit2} cap={b.cap2} set={set} keys={["url2", "alt2", "credit2", "cap2"]} /></>}
  </>;
  if (b.t === "gallery") { const items = b.items || []; const it = (i, patch) => set({ items: items.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
    return <><label className="f"><span>How the photos show</span><select value={b.show === "wall" ? "wall" : "one"} onChange={e => set({ show: e.target.value })}><option value="one">One at a time, with arrows</option><option value="wall">A wall, every photo at once</option></select></label>
      {items.map((x, i) => <div className="item" key={i}><div className="bd" style={{ paddingTop: 12 }}><ImageFields classId={classId} as={as} url={x.url} alt={x.alt} credit={x.credit} cap={x.cap} set={p => it(i, p)} /><button type="button" className="btn ghost sm" onClick={() => set({ items: items.filter((_, k) => k !== i) })}>Remove this photo</button></div></div>)}
      <button type="button" className="btn ghost" onClick={() => set({ items: [...items, { url: "", alt: "", credit: "", cap: "" }] })}>Add a photo</button></>; }
  if (b.t === "slider") return <>
    <h3>The first image</h3><F label="Label" value={b.labelA} onChange={v => set({ labelA: v })} /><ImageFields classId={classId} as={as} url={b.a} alt={b.aAlt} set={set} keys={["a", "aAlt", "credit", "cap"]} credit={b.credit} noCap />
    <h3>The second image</h3><F label="Label" value={b.labelB} onChange={v => set({ labelB: v })} /><ImageFields classId={classId} as={as} url={b.b} alt={b.bAlt} set={set} keys={["b", "bAlt", "credit", "cap"]} credit={b.credit} cap={b.cap} />
  </>;
  if (b.t === "audio") return <>
    {safeUrl(b.url) && <audio controls src={b.url} style={{ width: "100%", marginBottom: 8 }} />}
    <Upload classId={classId} as={as} accept={AUD} what="Audio clip" say={b.url ? "Replace the audio file" : "Choose an audio file: m4a, mp3, wav or aac"} onDone={o => set({ url: o.url })} />
    <F label="Title" value={b.title} onChange={v => set({ title: v })} /><F label="Transcript" area rows={5} value={b.transcript} onChange={v => set({ transcript: v })} />
  </>;
  if (b.t === "video") return <><F label="Link to the video" type="url" value={b.url} onChange={v => set({ url: v })} placeholder="YouTube, Vimeo or Google Drive" />{b.url && !videoOf(b.url) && <p className="err">This link is not a YouTube, Vimeo or Google Drive video.</p>}<F label="Caption" value={b.title} onChange={v => set({ title: v })} /></>;
  if (b.t === "embed") return <><F label="Link to the post or chart" type="url" value={b.url} onChange={v => set({ url: v })} placeholder="TikTok, Instagram, Datawrapper or Canva" />{b.url && !embedOf(b.url) && <p className="err">This link is not a TikTok or Instagram post, or a Datawrapper or Canva chart.</p>}<F label="Caption" value={b.title} onChange={v => set({ title: v })} /></>;
  if (b.t === "link") return <><F label="Link" type="url" value={b.url} onChange={v => set({ url: v })} placeholder="https://" /><F label="Title" value={b.title} onChange={v => set({ title: v })} /><F label="A line under the title" value={b.sub} onChange={v => set({ sub: v })} /></>;
  if (b.t === "timeline") { const rows = b.rows || []; const row = (i, patch) => set({ rows: rows.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
    return <>{rows.map((r, i) => <div className="item" key={i}><div className="bd" style={{ paddingTop: 12 }}><F label="When" value={r.when} onChange={v => row(i, { when: v })} /><F label="What happened" value={r.title} onChange={v => row(i, { title: v })} /><F label="A few words more" value={r.text} onChange={v => row(i, { text: v })} /><button type="button" className="btn ghost sm" onClick={() => set({ rows: rows.filter((_, k) => k !== i) })}>Remove this moment</button></div></div>)}
      <button type="button" className="btn ghost" onClick={() => set({ rows: [...rows, { when: "", title: "", text: "" }] })}>Add a moment</button></>; }
  if (b.t === "quiz") { const os = b.options || [];
    return <><F label="The question" value={b.q} onChange={v => set({ q: v })} />
      {os.map((o, i) => <label className="f" key={i}><span>Answer {i + 1}<em><input type="radio" name={"right-" + b.id} checked={b.right === i} onChange={() => set({ right: i })} /> the right answer</em></span><input type="text" value={o} onChange={e => set({ options: os.map((x, k) => (k === i ? e.target.value : x)) })} /></label>)}
      <div className="rowb" style={{ marginBottom: 12 }}>{os.length < 5 && <button type="button" className="btn ghost sm" onClick={() => set({ options: [...os, ""] })}>Add an answer</button>}{os.length > 2 && <button type="button" className="btn ghost sm" onClick={() => set({ options: os.slice(0, -1), right: Math.min(b.right, os.length - 2) })}>Remove the last answer</button>}</div>
      <F label="What the reader sees after answering" area value={b.ans} onChange={v => set({ ans: v })} /></>; }
  if (b.t === "map") return <MapEditor b={b} set={set} />;
  return null;
}
const firstOf = (b) => { const x = (b.cards || b.rows || b.tabs || b.steps || b.qs || [])[0] || {}; return x.front || x.title || x.n || x.name || x.q || x.text || ""; };
const gist = (b) => String(b.text || b.name || b.title || b.q || b.w || b.cap || firstOf(b) || String(b.data || "").split("\n")[0] || b.url || "").replace(/\{\{([^|}]*)\|[^}]*\}\}/g, "$1").replace(/\[\[[^|\]]*\|([^\]]*)\]\]/g, "$1").replace(/\*\*|_/g, "").slice(0, 80);

// Where a checklist line is fixed.
const FIX = { headline: "outline", summary: "outline", film: "outline", captions: "outline", html: "outline", sources: "sources", academic: "sources", popular: "sources", ai: "check", interview: "check" };
const daysLeft = (iso) => { const d = Math.ceil((Date.parse(iso) - Date.now()) / 86400000); return d > 1 ? d + " days left" : d === 1 ? "1 day left" : d === 0 ? "Due today" : ""; };

// A page to start from: a few empty blocks in an order that reads well. The student fills or removes each one.
const STARTS = [
  { name: "An opening", blocks: ["text", "photo", "number", "text"] },
  { name: "A case study", blocks: ["heading", "photo", "text", "quote", "text"] },
  { name: "By the numbers", blocks: ["number", "text", "timeline", "text"] },
  { name: "Listen and look", blocks: ["audio", "text", "gallery", "quote"] },
];
const MINI = { text: "t", heading: "h", photo: "p", gallery: "p", quote: "q", number: "n", timeline: "t", audio: "a" };
const BITS = ["#f0b45c", "#d9541e", "#0f766e", "#1560c8", "#be123c", "#5a3ed2"];
function Confetti({ run }) {
  if (!run) return null;
  return <div className="confetti" key={run} aria-hidden="true">{Array.from({ length: 46 }, (_, i) => <i key={i} style={{ left: ((i * 37) % 100) + "%", background: BITS[i % BITS.length], animationDuration: 1.6 + ((i * 13) % 10) / 6 + "s", animationDelay: ((i * 7) % 10) / 22 + "s", transform: `rotate(${(i * 47) % 360}deg)` }} />)}</div>;
}

function Picker({ classId, onPick, onDrag, onDragEnd }) {
  return <>{GROUPS.map(g => <div key={g}><div className="grp">{g}</div><div className="picker">
    {BLOCKS.filter(b => b.group === g && (b.t !== "concept" || classId !== "comm3")).map(b => <button type="button" key={b.t} draggable={!!onDrag}
      onDragStart={e => { e.dataTransfer.setData("text/plain", b.name); e.dataTransfer.effectAllowed = "copyMove"; onDrag({ t: b.t }); }} onDragEnd={onDragEnd}
      onClick={() => onPick(b.t)}><span className="g">{GLYPH[b.t]}</span><b>{b.name}</b><small>{SAY[b.t]}</small></button>)}
  </div></div>)}</>;
}

function Builder({ classId, viewer, as }) {
  useExhibitFonts();
  const [doc, setDoc] = useState(null);
  const [err, setErr] = useState("");
  const [locked, setLocked] = useState(false);
  const [sure, setSure] = useState(false);         // "Are you sure?" on Submit, top right
  const [asking, setAsking] = useState(false);     // "Are you sure?" under an unfinished pre-production
  const [waiting, setWaiting] = useState(false);   // the teams and topics are not released yet
  const [me, setMe] = useState("");
  const [topics, setTopics] = useState([]);        // the topics approved for this team
  const [reway, setReway] = useState(null);        // a change of kind waiting on its reason: { to, why }
  const [full, setFull] = useState(true);          // false until he marks this team's outline complete
  // His feedback on pre-production, once he has sent it. Andrew, 2026-12-03,
  // asked where a team sees the card: "both", the pre-production step and the
  // top of the builder all week. So the card heads the panel on every step.
  const [feedback, setFeedback] = useState(null);
  const [saved, setSaved] = useState("Saved");
  const [step, setStep] = useState("outline");
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState("");
  const [fresh, setFresh] = useState("");
  const [adding, setAdding] = useState(null);     // where a new block will go: an index, or null when the picker is shut
  const [toasts, setToasts] = useState([]);
  const [notes, setNotes] = useState([]);
  const [showView, setShowView] = useState(false);
  const [phone, setPhone] = useState(false);
  // drag: what is being dragged, { t } for a new block off the list or { from } for a block already on the page.
  // over: where the block would land, { i, where }, i the place in the page's blocks and where "view" or "list".
  const [drag, setDrag] = useState(null), [over, setOver] = useState(null);
  const [party, setParty] = useState(0);
  const [guide, setGuide] = useState(null);   // the block guide: null closed, "" open at the start, or a block's type
  const [drawer, setDrawer] = useState(false), [memo, setMemo] = useState("");   // the notes drawer, and the note being typed
  const was = useRef(null);
  const docRef = useRef(null), dirty = useRef(false), timer = useRef(null), busy = useRef(false), view = useRef(null), pane = useRef(null);
  docRef.current = doc;

  const toast = useCallback((say, back) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t.filter(x => !x.back || back).slice(-2), { id, say, back }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), back ? 9000 : 2200);
  }, []);

  useEffect(() => {
    let on = true;
    loadMine(classId, as).then(out => { if (!on) return; if (out.waiting) { setWaiting(true); return; } const all = out.full !== false; setMe(out.me || ""); setTopics(out.topics || []); setFull(all); setFeedback(out.feedback || null); setDoc(out.doc); setLocked(out.locked); {
        // The card on the assignment page has two ways in once he has approved
        // pre-production. Andrew, 2026-12-03: "lets say: reopen worksheet and
        // another button should be start work on final project." ?step=pre is
        // the worksheet; ?step=build is the first step past it.
        const want = new URLSearchParams(window.location.search).get("step");
        const next = out.doc.way === "exhibit" ? "build" : "sources";
        setStep(want === "pre" || !all ? "outline" : want === "build" ? next : outlineDone(out.doc) && out.doc.way === "exhibit" ? "build" : "outline");
      } })
      .catch(e => on && setErr(e.message));
    return () => { on = false; };
  }, [classId, as]);
  useEffect(() => { if (doc?.id) loadNotes(classId, doc.id).then(o => setNotes(o.notes)).catch(() => {}); }, [classId, doc?.id]);

  const flush = useCallback(async () => {
    if (busy.current || !dirty.current || !docRef.current) return;
    busy.current = true; dirty.current = false; setSaved("Saving");
    try {
      const sentFinal = docRef.current.at?.final || 0;
      const out = await saveDoc(classId, docRef.current, as);
      // The server's submit time is taken unless Submit or Unsubmit was pressed again while this save was out.
      setDoc(d => { const base = out.doc ? mergeDocs(out.doc, d) : d; return { ...base, rev: out.rev, ...(out.handed ? { handed: out.handed, handedFirst: out.handedFirst || out.handed } : {}), ...((d.at?.final || 0) === sentFinal ? { final: out.final || 0, finalFirst: out.finalFirst || 0 } : {}) }; });
      if (out.doc) toast("Your partner's changes came in");
      setSaved(dirty.current ? "Saving" : "Saved");
    } catch (e) { if (e.locked) setLocked(true); else dirty.current = true; setSaved(e.locked ? "Closed" : "Not saved"); }
    busy.current = false;
    if (dirty.current) timer.current = setTimeout(flush, 2500);
  }, [classId, as, toast]);
  const change = useCallback((fn) => {
    if (locked) return;
    setDoc(d => fn(d));
    dirty.current = true; setSaved("Saving");
    clearTimeout(timer.current); timer.current = setTimeout(flush, 900);
  }, [flush, locked]);
  useEffect(() => {
    const bye = () => { if (dirty.current) flush(); };
    const warn = (e) => { if (dirty.current || busy.current) { flush(); e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("pagehide", bye); window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("pagehide", bye); window.removeEventListener("beforeunload", warn); clearTimeout(timer.current); };
  }, [flush]);
  // A partner's work comes in while this side is idle.
  useEffect(() => {
    if (!doc || ((doc.makers || []).length < 2 && full) || locked) return;
    const t = setInterval(() => { if (document.hidden || dirty.current || busy.current) return; loadMine(classId, as).then(out => { if (out.waiting) return; setFeedback(f => (JSON.stringify(f) === JSON.stringify(out.feedback || null) ? f : out.feedback || null)); if (out.full !== false && !full) { setFull(true); toast("The rest of the builder is open"); } if (!dirty.current && out.doc.rev !== docRef.current?.rev) { setDoc(d => ({ ...mergeDocs(out.doc, d), rev: out.doc.rev })); toast("Your partner's changes came in"); } setLocked(out.locked); }).catch(() => {}); }, 10000);
    return () => clearInterval(t);
  }, [classId, as, doc?.id, locked, full]);   // eslint-disable-line react-hooks/exhaustive-deps

  // The picked block comes into view on both sides, and its first box takes the cursor.
  useEffect(() => {
    if (!sel) return;
    const t = setTimeout(() => {
      const card = pane.current?.querySelector(".item.on");
      if (card) { card.scrollIntoView({ block: "nearest", behavior: "smooth" }); if (sel === fresh) { const box = card.querySelector(".bd input[type=text], .bd input[type=url], .bd textarea"); if (box) box.focus({ preventScroll: true }); } }
      const shown = view.current?.querySelector(`[data-b="${sel}"]`);
      if (shown) { const r = shown.getBoundingClientRect(), v = view.current.getBoundingClientRect(); if (r.top < v.top + 60 || r.bottom > v.bottom) view.current.scrollTo({ top: view.current.scrollTop + r.top - v.top - 120, behavior: "smooth" }); shown.classList.remove("flash"); void shown.offsetWidth; shown.classList.add("flash"); }
    }, 60);
    return () => clearTimeout(t);
  }, [sel, fresh, step]);

  const top = (patch) => change(d => { const t = now(), at = { ...(d.at || {}) }; Object.keys(patch).forEach(k => { at[k] = t; }); return { ...d, ...patch, at }; });
  const pagePatch = (id, patch, order) => change(d => ({ ...d, ...(order ? { pagesAt: now() } : {}), pages: d.pages.map(p => (p.id === id ? { ...p, ...patch, at: now() } : p)) }));
  const blockPatch = (pid, bid, patch) => change(d => ({ ...d, pages: d.pages.map(p => (p.id === pid ? { ...p, blocks: p.blocks.map(b => (b.id === bid ? { ...b, ...patch, at: now() } : b)) } : p)) }));
  const srcPatch = (id, patch) => change(d => ({ ...d, sources: d.sources.map(s => (s.id === id ? { ...s, ...patch, at: now() } : s)) }));

  if (err) return <div className="xb"><style>{CSS}</style><div className="load">{err}</div></div>;
  if (waiting) return <div className="xb"><style>{CSS}</style><div className="load">The final project opens once your team and topics are released.</div></div>;
  if (!doc) return <div className="xb"><style>{CSS}</style><div className="load">Opening your project</div></div>;

  const pages = doc.pages || [], cur = pages[Math.min(page, pages.length - 1)] || null;
  const list = checklist(doc, classId);
  const done = list.filter(l => l.ok).length;
  const sources = doc.sources || [];
  const exhibit = doc.way === "exhibit";
  // Finishing the outline, or the whole checklist, gets a moment.
  const nowState = { outline: outlineDone(doc), all: list.length > 0 && done === list.length };
  if (was.current && !locked) {
    if (nowState.outline && !was.current.outline) setTimeout(() => { setParty(Date.now()); toast("Your pre-production is ready to submit"); }, 0);
    else if (nowState.all && !was.current.all) setTimeout(() => { setParty(Date.now()); toast("Everything on the checklist is done"); }, 0);
  }
  was.current = nowState;
  const skin = { "--xa": ENGINE[classId]?.accent || "#4c1d95" };
  const blank = !doc.headline && !doc.summary && pages.every(p => !p.blocks.length && !p.plan);

  const addBlock = (t, at) => {
    if (!cur) return;
    const b = newBlock(t), i = at == null ? cur.blocks.length : at;
    change(d => ({ ...d, pages: d.pages.map(p => (p.id === cur.id ? { ...p, orderAt: now(), blocks: [...p.blocks.slice(0, i), b, ...p.blocks.slice(i)] } : p)) }));
    setAdding(null); setFresh(b.id); setSel(b.id); toast(blockName(t) + " added");
  };
  const startPage = (st) => {
    if (!cur) return;
    const made = st.blocks.map((t, k) => ({ ...newBlock(t), ...(t === "photo" && st.name === "A case study" ? { size: "wrap" } : t === "photo" ? { size: "full" } : {}), at: now() + k }));
    change(d => ({ ...d, pages: d.pages.map(p => (p.id === cur.id ? { ...p, orderAt: now(), blocks: [...p.blocks, ...made] } : p)) }));
    setFresh(made[0].id); setSel(made[0].id); toast(st.name + " laid out");
  };
  // Set a moment after the drag starts: a page that redraws inside dragstart can cancel the drag.
  const startDrag = (d) => setTimeout(() => setDrag(d), 0);
  const endDrag = () => { setDrag(null); setOver(null); };
  const hover = (i, where) => setOver(o => (o && o.i === i && o.where === where ? o : { i, where }));
  const place = (i) => { const d = drag; endDrag(); if (!d || !cur || locked) return; const to = Math.max(0, Math.min(cur.blocks.length, i)); if (d.t) addBlock(d.t, to); else reorder(d.from, to); };
  // The place on the page under the pointer: before the first block whose middle is below the pointer, or the end.
  const spot = (y) => { for (let k = 0; k < cur.blocks.length; k++) { const el = view.current?.querySelector('[data-b="' + cur.blocks[k].id + '"]'); if (!el) continue; const r = el.getBoundingClientRect(); if (y < r.top + r.height / 2) return k; } return cur.blocks.length; };
  const reorder = (from, to) => { if (from === to || from == null || to == null) return; const bs = [...cur.blocks]; const [m] = bs.splice(from, 1); bs.splice(to > from ? to - 1 : to, 0, m); pagePatch(cur.id, { blocks: bs, orderAt: now() }); };
  const moveBlock = (i, d) => { const bs = [...cur.blocks]; const j = i + d; if (j < 0 || j >= bs.length) return; [bs[i], bs[j]] = [bs[j], bs[i]]; pagePatch(cur.id, { blocks: bs, orderAt: now() }); };
  const dropBlock = (i) => { const b = cur.blocks[i], pid = cur.id; change(d => ({ ...d, gone: { ...(d.gone || {}), [b.id]: now() }, pages: d.pages.map(p => (p.id === pid ? { ...p, orderAt: now(), blocks: p.blocks.filter(x => x.id !== b.id) } : p)) })); toast(blockName(b.t) + " removed", () => change(d => ({ ...d, pages: d.pages.map(p => (p.id === pid ? { ...p, orderAt: now() + 1, blocks: [...p.blocks.slice(0, i), { ...b, at: now() + 1 }, ...p.blocks.slice(i)] } : p)) }))); };
  const addPage = () => { if (pages.length >= MAX_PAGES) return; const p = newPage(""); change(d => ({ ...d, pagesAt: now(), pages: [...d.pages, p] })); setPage(pages.length); toast("Page added"); };
  const movePage = (i, d) => { const ps = [...pages]; const j = i + d; if (j < 0 || j >= ps.length) return; [ps[i], ps[j]] = [ps[j], ps[i]]; change(x => ({ ...x, pagesAt: now(), pages: ps })); };
  const dropPage = (i) => { const p = pages[i]; change(d => ({ ...d, pagesAt: now(), gone: { ...(d.gone || {}), [p.id]: now() }, pages: d.pages.filter(x => x.id !== p.id) })); setPage(0); toast((p.name || "Page") + " removed", () => change(d => ({ ...d, pagesAt: now() + 1, pages: [...d.pages.slice(0, i), { ...p, at: now() + 1 }, ...d.pages.slice(i)] }))); };
  // Notes the makers leave for each other, or for themselves.
  const memos = doc.memos || [];
  const myAt = (doc.makers || []).indexOf(me);
  const myName = (doc.names || [])[myAt < 0 ? 0 : myAt] || "";
  const partners = (doc.names || []).filter((_, i) => i !== (myAt < 0 ? 0 : myAt));
  const addMemo = () => { const text = memo.trim().slice(0, 600); if (!text || locked) return; const m = { id: "m" + Math.random().toString(36).slice(2, 10), by: myName, text, done: false, at: now() }; change(d => ({ ...d, memosAt: now(), memos: [...(d.memos || []), m].slice(-100) })); setMemo(""); toast("Note added"); };
  const memoPatch = (id, patch) => change(d => ({ ...d, memos: (d.memos || []).map(m => (m.id === id ? { ...m, ...patch, at: now() } : m)) }));
  const dropMemo = (m) => { const i = memos.findIndex(x => x.id === m.id); change(d => ({ ...d, memosAt: now(), gone: { ...(d.gone || {}), [m.id]: now() }, memos: (d.memos || []).filter(x => x.id !== m.id) })); toast("Note removed", () => change(d => ({ ...d, memosAt: now() + 1, memos: [...(d.memos || []).slice(0, i), { ...m, at: now() + 1 }, ...(d.memos || []).slice(i)] }))); };
  const memoList = [...memos.filter(m => !m.done).reverse(), ...memos.filter(m => m.done).reverse()];
  const addSource = () => { const s = newSource(); change(d => ({ ...d, sourcesAt: now(), sources: [...d.sources, s] })); setFresh(s.id); setSel(s.id); toast("Source added"); };
  const dropSource = (s, i) => { change(d => ({ ...d, sourcesAt: now(), gone: { ...(d.gone || {}), [s.id]: now() }, sources: d.sources.filter(x => x.id !== s.id) })); toast("Source removed", () => change(d => ({ ...d, sourcesAt: now() + 1, sources: [...d.sources.slice(0, i), { ...s, at: now() + 1 }, ...d.sources.slice(i)] }))); };

  // Until he marks the outline complete, the outline is the whole builder.
  const STEPS = !full ? [["outline", "Pre-production"]] : [["outline", "Pre-production"], ...(exhibit ? [["build", "Build"]] : []), ["sources", "Sources"], ["look", "Look"], ["check", "Checklist"], ["share", "Share"]];
  const topic = doc.topic || {};
  const hand = () => { const t = now(); top({ handed: t, handedFirst: doc.handedFirst || t }); setAsking(false); toast("Pre-production submitted"); };
  const setTopic = (patch) => top({ topic: { ...topic, ...patch } });
  const at = STEPS.findIndex(s => s[0] === step);
  const goStep = (id) => { setStep(id); setAdding(null); if (pane.current) pane.current.scrollTo({ top: 0 }); };
  // Andrew, 2026-12-10: "add a submit button ... top right? make sure they can press it and then press, are you sure?" Nothing locks on a submit, and Unsubmit asks nothing.
  const submit = () => { top({ final: now() }); setSure(false); toast("Submitted"); };
  const unsubmit = () => { top({ final: 0 }); toast("Unsubmitted"); };
  const previewUrl = `${window.location.origin}${exhibitHref(doc)}?preview=${doc.preview}`;
  const around = (b, node) => {
    const k = cur ? cur.blocks.findIndex(x => x.id === b.id) : -1, n = cur ? cur.blocks.length : 0;
    const mark = drag && over?.where === "view" && k >= 0 ? (over.i === k ? " da" : over.i === n && k === n - 1 ? " db" : "") : "";
    return <div data-b={b.id} className={"pick" + (sel === b.id ? " on" : "") + mark} onClick={() => { if (!full) return; setFresh(""); setSel(b.id); setStep("build"); setAdding(null); setShowView(false); }}>
      {sel === b.id && step === "build" && k >= 0 && !locked && !drag && <div className="ptool" onClick={e => e.stopPropagation()}>
        <span draggable title="Drag to move" onDragStart={e => { e.dataTransfer.setData("text/plain", blockName(b.t)); e.dataTransfer.effectAllowed = "copyMove"; const el = e.currentTarget.closest(".pick"); if (el) e.dataTransfer.setDragImage(el, 24, 24); startDrag({ from: k }); }} onDragEnd={endDrag}>{GLYPH.grip}</span>
        <button type="button" aria-label="Move up" disabled={k === 0} onClick={() => moveBlock(k, -1)}>{GLYPH.up}</button>
        <button type="button" aria-label="Move down" disabled={k === n - 1} onClick={() => moveBlock(k, 1)}>{GLYPH.down}</button>
        <button type="button" aria-label="Remove" onClick={() => dropBlock(k)}>{GLYPH.x}</button>
      </div>}
      {node || <div className="ghostb">{blockName(b.t)}, beside the text below</div>}
    </div>;
  };
  const fix = (l) => goStep(FIX[l.id] || (exhibit ? "build" : "outline"));

  return <Toast.Provider value={toast}><div className={"xb" + (!full ? " pre" : showView ? " show-view" : "")} style={skin}>
    <style>{CSS}</style>
    <div className="side">
      {locked && <div className="lock">The final project closed on {dateSay(FINAL_DUE)}. Here is what you turned in.</div>}
      <div className="top">
        <div className="row"><a className="back" href={`/${classId}`}>Back to class</a><span className="right">{full && !locked && !doc.final && <button type="button" className="btn sm" onClick={() => setSure(true)}>Submit</button>}<button type="button" className="btn ghost sm" onClick={() => setGuide("")}>Guide</button><button type="button" className="btn ghost sm" aria-expanded={drawer} onClick={() => setDrawer(true)}>Notes{memos.some(m => !m.done) && <span className="dot" style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: "var(--warn)" }} aria-label="There are open notes" />}</button><span className={"saved" + (saved === "Not saved" ? " bad" : "") + (saved === "Saving" ? " busy" : "")} role="status">{saved}</span></span></div>
        {full && doc.final ? <div className="subd"><span>Submitted {dateSay(doc.final)}</span>{!locked && <button type="button" className="btn ghost sm" onClick={unsubmit}>Unsubmit</button>}</div> : null}
        {sure && !doc.final && !locked && <div className="team sure" role="alertdialog" aria-label="Submit"><p style={{ margin: "0 0 12px" }}><b>Are you sure?</b> You can always unsubmit, but whatever is on this page at the deadline will be your submission.</p><div className="rowb"><button type="button" className="btn" onClick={submit}>Submit</button><button type="button" className="btn ghost" onClick={() => setSure(false)}>Keep working</button></div></div>}
        <div className="name">{!full ? "Final pre-production document" : doc.headline || "Final project"}</div>
        <div className="due">{(doc.names || []).join(" and ")} · {!full ? "Due" : "Locks"} {dateSay(!full ? OUTLINE_DUE : FINAL_DUE)} {daysLeft(!full ? OUTLINE_DUE : FINAL_DUE) && <span className="left">· {daysLeft(!full ? OUTLINE_DUE : FINAL_DUE)}</span>}</div>
        <div className="meterbar" role="img" aria-label={`${done} of ${list.length} on the checklist`}><i style={{ width: (list.length ? (done / list.length) * 100 : 0) + "%" }} /></div>
        <div className="steps">{STEPS.map(([id, name]) => <button type="button" key={id} aria-current={step === id} onClick={() => goStep(id)}>{name}{id === "outline" && outlineDone(doc) && <span className="dot" />}{id === "check" && done === list.length && <span className="dot" />}</button>)}
          <button type="button" className="flip" onClick={() => setShowView(true)}>See the page</button></div>
      </div>
      <div className="pane" ref={pane}>
        {feedback && <PreCard fb={feedback} headline={doc.headline} />}
        {step === "outline" && <>
          {blank && <div className="hello"><b>Start with pre-production.</b>Pick how you are making your project, give the project a headline and a summary, then name your pages. Pre-production is due {dateSay(OUTLINE_DUE)}.<br /><a href={`/${classId}/exhibits/sample`} target="_blank" rel="noopener">See a finished sample</a></div>}
          {!full && <p className="say">The rest of the builder opens once Dr. Ishak marks your pre-production complete.</p>}
          {ALL_TOPICS.includes(classId) && !doc.staff && <p className="team">{(doc.makers || []).length > 1 ? <>You're working in a pair with <b>{(doc.names || []).filter((n, i) => (doc.makers || [])[i] !== me).join(" and ")}</b>.</> : "You're working individually."}</p>}
          {!doc.staff && <p className="team"><a href={"/" + classId + "/worksheets/final-prefs?all"} style={{ color: "inherit", fontWeight: 600 }}>Who is working together</a></p>}
          <h3>Your topic</h3>
          {topics.length > 0 && <div className="topics">{topics.map(t => <button type="button" className="tile" key={t.key} aria-pressed={topic.key === t.key} onClick={() => setTopic({ key: t.key, text: t.topic })}>{t.topic}{(t.parts || []).map(p => <span className="tpart" key={p.k}><i>{defaultCopy(classId)[p.k + "Ask"]}</i>{p.text}</span>)}{(typeof t.ok === "boolean" || ((doc.makers || []).length > 1 && t.by)) && <small>{typeof t.ok === "boolean" && <span className={"okmark" + (t.ok ? " yes" : "")}>{t.ok ? "Approved" : "Not approved yet"}</span>}{(doc.makers || []).length > 1 && t.by ? "From " + t.by : ""}</small>}</button>)}</div>}
          <F label={topics.length ? "Modification" : "Topic"} area value={topic.change} onChange={v => setTopic({ change: v })} />
          {ALL_TOPICS.includes(classId) && <F label={PART_SAY} area value={doc.part} onChange={v => top({ part: v })} />}
          <h3>How you are making your project</h3>
          <div className="tiles">{WAYS.map(w => <button type="button" className="tile" key={w.id} aria-pressed={doc.way === w.id} onClick={() => { if (doc.way === w.id) { setReway(null); return; } if (doc.handed) { setReway({ to: w.id, why: "" }); return; } top({ way: w.id }); toast(w.name + " chosen"); }}>{w.name}<small>{w.id === "exhibit" ? "Built here, page by page" : w.id === "film" ? "One video, linked" : "A file you made"}</small></button>)}</div>
          {reway && (() => { const to = WAYS.find(w => w.id === reway.to), from = WAYS.find(w => w.id === doc.way); return <div className="item" style={{ marginBottom: 16 }}><div className="bd" style={{ paddingTop: 12 }}>
            <F label={"Why are you changing from " + (from ? from.name : "") + " to " + to.name + "?"} area value={reway.why} onChange={v => setReway({ ...reway, why: v })} />
            <p className="tip" style={{ margin: "-6px 0 12px" }}>Everything you made so far is kept. Dr. Ishak sees your reason.</p>
            <div className="rowb"><button type="button" className="btn" disabled={locked || !reway.why.trim()} onClick={() => { top({ way: reway.to, wayWhy: reway.why.trim() }); setReway(null); toast(to.name + " chosen"); }}>Change to {to.name}</button><button type="button" className="btn ghost" onClick={() => setReway(null)}>Keep {from ? from.name : ""}</button></div>
          </div></div>; })()}
          <F label="Headline" value={doc.headline} onChange={v => top({ headline: v })} />
          <F label="Summary" area value={doc.summary} onChange={v => top({ summary: v })} hint={`${words(doc.summary)} of ${SUMMARY_WORDS} words`} over={words(doc.summary) > SUMMARY_WORDS} />
          {asksOf(classId).map(([k, say]) => <F key={k} label={say} area value={doc["q_" + k]} onChange={v => top({ ["q_" + k]: v })} />)}
          <h3>Cover image</h3>
          <ImageFields classId={classId} as={as} url={doc.cover?.url} alt={doc.cover?.alt} credit={doc.cover?.credit} noCap set={p => top({ cover: { ...(doc.cover || {}), ...p } })} />
          {/* Andrew, 2026-11-30, above the pages, the film link and the file box. */}
          {!full && <p className="team draft"><b>This is a first draft.</b> I want you to attempt something this week.</p>}
          {doc.way === "film" && <>
            <h3>Your film</h3>
            <p className="say">Link your film, write a transcript or a long description of your film, or add an audio file. You can do any and all of these.</p>
            <F label="Link to the film" type="url" value={doc.film?.url} onChange={v => top({ film: { ...(doc.film || {}), url: v } })} placeholder="YouTube, Vimeo or Google Drive" />
            {doc.film?.url && !videoOf(doc.film.url) && <p className="err">This link is not a YouTube, Vimeo or Google Drive video.</p>}
            <label className="f" style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={!!doc.film?.captions} onChange={e => top({ film: { ...(doc.film || {}), captions: e.target.checked } })} /> Captions are on</label>
            <F label="Transcript or long description of your film" area rows={8} value={doc.film?.text} onChange={v => top({ film: { ...(doc.film || {}), text: v } })} />
            <label className="f"><span>Audio file</span></label>
            {safeUrl(doc.film?.audio) && <audio controls preload="metadata" src={doc.film.audio} style={{ width: "100%", marginBottom: 8 }} />}
            <Upload classId={classId} as={as} accept={AUD} what="Audio file" say={doc.film?.audio ? "Replace the audio file" : "Choose an audio file: m4a, mp3, wav or aac"} onDone={o => top({ film: { ...(doc.film || {}), audio: o.url } })} />
            {doc.film?.audio && <div className="rowb" style={{ marginTop: 8 }}><button type="button" className="btn ghost sm" onClick={() => top({ film: { ...(doc.film || {}), audio: "" } })}>Remove the audio file</button></div>}
          </>}
          {doc.way === "html" && <>
            <h3>Your HTML file</h3>
            <p className="say">One .html file with everything inside. {doc.html?.name ? "On file: " + doc.html.name : ""}</p>
            <Upload classId={classId} as={as} accept=".html,.htm,text/html" what="Your file" say={doc.html?.url ? "Replace the file" : "Choose your .html file"} onDone={o => top({ html: { url: o.url, name: o.name } })} />
          </>}
          {exhibit && <>
            <h3>Your pages</h3>
            <p className="say">Name each page and say what will go on the page. Up to {MAX_PAGES}.</p>
            {pages.map((p, i) => <div className="item" key={p.id}><div className="bd" style={{ paddingTop: 12 }}>
              <F label={"Page " + (i + 1)} value={p.name} onChange={v => pagePatch(p.id, { name: v })} />
              <F label="What goes on this page" area value={p.plan} onChange={v => pagePatch(p.id, { plan: v })} />
              <div className="rowb"><button type="button" className="ic" aria-label="Move the page up" disabled={i === 0} onClick={() => movePage(i, -1)}>{GLYPH.up}</button><button type="button" className="ic" aria-label="Move the page down" disabled={i === pages.length - 1} onClick={() => movePage(i, 1)}>{GLYPH.down}</button>{pages.length > 1 && <button type="button" className="btn ghost sm" onClick={() => dropPage(i)}>Remove the page</button>}</div>
            </div></div>)}
            <button type="button" className="addhere thin" onClick={addPage} disabled={pages.length >= MAX_PAGES}>{GLYPH.plus} Add a page</button>
          </>}
          {/* Andrew, 2026-12-02: "add a submit button to this and comm 3". The server sets the time. */}
          {/* Andrew, later the same day: an unfinished pre-production can be submitted, and the builder asks the student first. The question is his sentence. */}
          {asking && !outlineDone(doc) ? <div className="team" style={{ marginTop: 20 }}><p style={{ margin: "0 0 12px" }}><b>Are you sure?</b> You haven&apos;t completed everything. It&apos;s okay to submit now and fix later if you&apos;d like to, but better to submit when completed.</p><div className="rowb"><button type="button" className="btn" onClick={hand}>Submit now</button><button type="button" className="btn ghost" onClick={() => setAsking(false)}>Keep working</button></div></div>
            : <div className="rowb" style={{ marginTop: 20 }}><button type="button" className="btn" disabled={locked} onClick={() => (outlineDone(doc) ? hand() : setAsking(true))}>{doc.handed ? "Submit again" : "Submit pre-production"}</button>{doc.handed && <span className="say" style={{ margin: 0 }}>Submitted {dateSay(doc.handed)}</span>}</div>}
        </>}

        {step === "build" && exhibit && cur && <>
          <div className="ptabs">{pages.map((p, i) => <button type="button" key={p.id} aria-current={i === page} onClick={() => { setPage(i); setSel(""); setAdding(null); }}>{p.name || "Page " + (i + 1)}</button>)}</div>
          {adding != null || cur.blocks.length === 0 ? <>
            <div className="adderhd"><h3>Add a block</h3>{cur.blocks.length > 0 && <button type="button" className="btn ghost sm" onClick={() => setAdding(null)}>Back to your page</button>}</div>
            <p className="say">Drag a block onto the page on the right and let go where the block belongs. Or press a block to add the block {adding != null && adding < cur.blocks.length ? "below the one you picked" : "at the end of the page"}.</p>
            <button type="button" className="btn ghost" style={{ width: "100%", marginBottom: 4 }} onClick={() => setGuide("")}>See what each block does</button>
            <Picker classId={classId} onPick={t => addBlock(t, adding == null ? undefined : adding)} onDrag={startDrag} onDragEnd={endDrag} />
            <h3>{cur.blocks.length ? "Or add a layout" : "Or start from a layout"}</h3>
            <div className="starts">{STARTS.map(st => <button type="button" key={st.name} onClick={() => startPage(st)}><b>{st.name}</b><span className="mini">{st.blocks.map((t, k) => <i key={k} className={MINI[t] || "t"} />)}</span></button>)}</div>
          </> : <>
            <button type="button" className="addhere" style={{ marginTop: 0 }} disabled={locked} onClick={() => { setAdding(cur.blocks.length); pane.current?.scrollTo({ top: 0 }); }}>{GLYPH.plus} Add a block</button>
            <h3 style={{ marginTop: 24 }}>On this page</h3>
            {cur.plan && <p className="say">Your plan for this page: {cur.plan}</p>}
            {cur.blocks.map((b, i) => <div key={b.id}
              className={"item" + (sel === b.id ? " on" : "") + (drag?.from === i ? " drag" : "") + (drag && over?.where === "list" && over.i === i && drag.from !== i ? " over" : "") + (fresh === b.id ? " new" : "")}
              onDragOver={e => { if (drag) { e.preventDefault(); hover(i, "list"); } }} onDrop={e => { e.preventDefault(); place(i); }}>
              <div className="hd" draggable onDragStart={e => { e.dataTransfer.setData("text/plain", blockName(b.t)); e.dataTransfer.effectAllowed = "copyMove"; startDrag({ from: i }); }} onDragEnd={endDrag} onClick={() => { setFresh(""); setSel(sel === b.id ? "" : b.id); }}>
                <span className="grab" title="Drag to move">{GLYPH.grip}</span><span className="gl">{GLYPH[b.t]}</span><b>{blockName(b.t)}</b><span>{gist(b)}</span>
                <button type="button" className="ic" aria-label="Move up" disabled={i === 0} onClick={e => { e.stopPropagation(); moveBlock(i, -1); }}>{GLYPH.up}</button>
                <button type="button" className="ic" aria-label="Move down" disabled={i === cur.blocks.length - 1} onClick={e => { e.stopPropagation(); moveBlock(i, 1); }}>{GLYPH.down}</button>
                <button type="button" className="ic" aria-label="Remove" onClick={e => { e.stopPropagation(); dropBlock(i); }}>{GLYPH.x}</button></div>
              {sel === b.id && <div className="bd"><BlockEditor b={b} set={p => blockPatch(cur.id, b.id, p)} sources={sources} classId={classId} as={as} onNewSource={() => { goStep("sources"); addSource(); }} />
                <button type="button" className="addhere thin" style={{ marginTop: 12, marginBottom: 0 }} onClick={() => { setAdding(i + 1); pane.current?.scrollTo({ top: 0 }); }}>{GLYPH.plus} Add a block below</button></div>}
            </div>)}
            <p className="tip">Press a block to fill the block in. Drag a block by its dots to move the block, here or on the page.</p>
          </>}
        </>}

        {step === "sources" && <>
          <p className="say">Add each source once. In a text block, select words and link the words to a source.</p>
          {sources.map((s, i) => <div className={"item" + (sel === s.id ? " on" : "") + (fresh === s.id ? " new" : "")} key={s.id}>
            <div className="hd" onClick={() => { setFresh(""); setSel(sel === s.id ? "" : s.id); }}><b>{s.kind === "academic" ? "Academic" : s.kind === "popular" ? "Popular press" : "Source"}</b><span>{s.author || s.title}</span><button type="button" className="ic" aria-label="Remove" onClick={e => { e.stopPropagation(); dropSource(s, i); }}>{GLYPH.x}</button></div>
            {sel === s.id && <div className="bd">
              <label className="f"><span>Kind</span><select value={s.kind} onChange={e => srcPatch(s.id, { kind: e.target.value })}><option value="">Choose</option><option value="academic">Academic</option><option value="popular">Popular press</option><option value="other">Other</option></select></label>
              <F label="Author" value={s.author} onChange={v => srcPatch(s.id, { author: v })} placeholder="Last, F., & Last, F." />
              <F label="Year" value={s.year} onChange={v => srcPatch(s.id, { year: v })} />
              <F label="Title" value={s.title} onChange={v => srcPatch(s.id, { title: v })} />
              <F label="Journal, magazine or site" value={s.outlet} onChange={v => srcPatch(s.id, { outlet: v })} />
              <F label="Link" type="url" value={s.url} onChange={v => srcPatch(s.id, { url: v })} placeholder="https://" />
              <F label="Why you used this source" area value={s.note} onChange={v => srcPatch(s.id, { note: v })} />
            </div>}
          </div>)}
          <button type="button" className="addhere" onClick={addSource}>{GLYPH.plus} Add a source</button>
        </>}

        {step === "look" && <>
          <h3>Type</h3>
          <div className="looks">{TYPES.map(t => <button type="button" className="lookt" key={t.id} aria-pressed={doc.type === t.id} onClick={() => top({ type: t.id })}><span className="h" style={TYPE_FACE[t.id]}>{doc.headline || "Your headline"}</span><span className="n">{t.name}</span></button>)}</div>
          <h3>Color</h3>
          <div className="pals">{PALETTES.map(p => <button type="button" className="palt" key={p} aria-label={p} aria-pressed={doc.pal === p} onClick={() => top({ pal: p })}><span className="a" style={{ background: PAL_HEX[p][0] }}><i style={{ background: PAL_HEX[p][1] }} /></span><span className="p" style={{ background: PAL_HEX[p][2] }}><i style={{ background: PAL_HEX[p][3], width: "90%" }} /><i style={{ background: PAL_HEX[p][3], width: "70%" }} /><i style={{ background: PAL_HEX[p][0], width: "40%", opacity: 1 }} /></span></button>)}</div>
          {exhibit && <><h3>Layout</h3>
          <div className="tiles" style={{ gridTemplateColumns: "repeat(2,1fr)" }}>{LAYOUTS.map(l => <button type="button" className="tile" key={l.id} aria-pressed={doc.layout === l.id} onClick={() => top({ layout: l.id })}>{l.name}<small>{l.id === "pages" ? "A front page with pages behind" : "One long story"}</small></button>)}</div></>}
        </>}

        {step === "check" && <>
          <p className="tally"><b>{done} of {list.length}</b> on the checklist are done. <b>{wordCount(doc).toLocaleString("en-US")}</b> words so far.</p>
          {list.map(l => <button type="button" className={"chk" + (l.ok ? " ok" : "")} key={l.id} onClick={() => fix(l)}><span className="m">{GLYPH.check}</span><span>{l.say}</span><span className="c">{l.need > 1 ? `${Math.min(l.have, 999)} of ${l.need}` : ""}</span></button>)}
          <h3>For the public page</h3>
          {classId !== "comm118" && <F label="Who you interviewed" value={doc.interview} onChange={v => top({ interview: v })} />}
          <F label="How you used AI to assist you in your work" area value={doc.ai} onChange={v => top({ ai: v })} />
          <F label="Topic area, for the class gallery" value={doc.area} onChange={v => top({ area: v })} />
          {(doc.makers || []).length > 1 && <><h3>For Dr. Ishak only</h3><F label="Who did what" area value={doc.who} onChange={v => top({ who: v })} /></>}
        </>}

        {step === "share" && <>
          <h3>Private preview link</h3>
          <p className="say">Anyone with this link can read your draft and leave a note on any block. Only you and Dr. Ishak see the notes.</p>
          <div className="link"><input type="text" readOnly value={previewUrl} onFocus={e => e.target.select()} /><button type="button" className="btn" onClick={() => { navigator.clipboard?.writeText(previewUrl).then(() => toast("Link copied")).catch(() => toast("Select the link and copy")); }}>Copy</button></div>
          <h3>Notes from readers</h3>
          {notes.length === 0 && <p className="say">No notes yet.</p>}
          {notes.slice().reverse().map(n => <div className="note" key={n.id}><b>{n.name}</b>{n.classmate ? " (classmate)" : ""}<div>{n.text}</div><small>{new Date(n.at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} <button type="button" className="btn ghost sm" onClick={() => dropNote(classId, n.id, as).then(() => { setNotes(x => x.filter(y => y.id !== n.id)); toast("Note cleared"); }).catch(() => {})}>Done with this note</button></small></div>)}
        </>}

        <div className="stepfoot">
          {at > 0 ? <button type="button" className="btn ghost" onClick={() => goStep(STEPS[at - 1][0])}>Back: {STEPS[at - 1][1]}</button> : <span />}
          {at < STEPS.length - 1 && <button type="button" className="btn" onClick={() => goStep(STEPS[at + 1][0])}>Next: {STEPS[at + 1][1]}</button>}
        </div>
      </div>
      {guide != null && <Guide classId={classId} accent={skin["--xa"]} start={guide} onClose={() => setGuide(null)} onAdd={full && exhibit && cur && !locked ? (t) => { addBlock(t, adding == null ? undefined : adding); setGuide(null); goStep("build"); } : null} />}
      {drawer && <div className="drawer" role="dialog" aria-label="Notes">
        <div className="dh"><h3>Notes</h3><button type="button" className="btn ghost sm" onClick={() => setDrawer(false)}>Close</button></div>
        <div className="dl">
          <p className="say">{partners.length ? <>Notes for you and {partners.join(" and ")}. Leave a to-do, a question, or where you stopped.</> : "Notes to yourself. Leave a to-do, a question, or where you stopped."} Notes never show on your finished page.</p>
          {memoList.length === 0 && <p className="say">No notes yet.</p>}
          {memoList.map(m => <div className={"memo" + (m.done ? " done" : "")} key={m.id}>
            <div className="mt">{m.text}</div>
            <div className="mb"><span>{m.by || "A maker"}, {new Date(m.at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
              {!locked && <><button type="button" className="btn ghost sm" onClick={() => memoPatch(m.id, { done: !m.done })}>{m.done ? "Not done" : "Done"}</button><button type="button" className="btn ghost sm" onClick={() => dropMemo(m)}>Remove</button></>}</div>
          </div>)}
        </div>
        {!locked && <div className="df">
          <textarea rows={3} value={memo} placeholder="Write a note" aria-label="Write a note" onChange={e => setMemo(e.target.value)} onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") addMemo(); }} />
          <button type="button" className="btn" disabled={!memo.trim()} onClick={addMemo}>{GLYPH.plus} Add the note</button>
        </div>}
      </div>}
      <Confetti run={party} />
      <div className="toasts" aria-live="polite">{toasts.map(t => <div className={"toast" + (t.back ? " undo" : "")} key={t.id}>{!t.back && <span className="tk">{GLYPH.check}</span>}{t.say}{t.back && <button type="button" className="btn sm" onClick={() => { t.back(); setToasts(x => x.filter(y => y.id !== t.id)); }}>Undo</button>}</div>)}</div>
    </div>
    <div className={"view" + (drag ? " dragging" : "")} ref={view}
      onDragOver={e => { if (!drag || step !== "build" || !cur) return; e.preventDefault(); e.dataTransfer.dropEffect = drag.t ? "copy" : "move"; hover(spot(e.clientY), "view"); }}
      onDrop={e => { if (!drag || step !== "build" || !cur) return; e.preventDefault(); place(spot(e.clientY)); }}>
      <div className="viewbar">
        <div className="seg"><button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>{GLYPH.desk} Laptop</button><button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>{GLYPH.phone} Phone</button></div>
        <div><a href={`/${classId}/exhibits/sample`} target="_blank" rel="noopener">The sample</a><a href={previewUrl} target="_blank" rel="noopener">{GLYPH.out} Open as a reader</a></div>
      </div>
      {drag && <div className="dropnote"><b>{cur && cur.blocks.length ? "Let go where the block belongs. The line shows the place." : "Let go anywhere on the page."}</b></div>}
      <div className={"stage" + (phone ? " phone" : "")}><Reader doc={{ ...doc, term: "" }} page={page} onPage={(i) => { setPage(i); setSel(""); }} around={around} scrollEl={view} narrow={phone} still /></div>
      <button type="button" className="btn flip flipback" onClick={() => setShowView(false)}>Back to building</button>
    </div>
  </div></Toast.Provider>;
}

/** What a reader, or the student after the lock, sees on the worksheet's address: the project itself. */
function Finished({ classId, as }) {
  const [doc, setDoc] = useState(null), [err, setErr] = useState("");
  useEffect(() => { let on = true; loadMine(classId, as).then(o => on && setDoc(o.doc)).catch(e => on && setErr(e.message)); return () => { on = false; }; }, [classId, as]);
  if (err) return <p style={{ padding: 20 }}>{err}</p>;
  return doc ? <Reader doc={doc} /> : null;
}

export function mountExhibit(root, { viewer, classId, readOnly = false, peek = false } = {}) {
  const r = createRoot(root);
  // readOnly is the instructor reading one student's file (?s=) or the student's own after the sheet closed.
  r.render(readOnly ? <Finished classId={classId} as={peek ? viewer?.id : ""} /> : <Builder classId={classId} viewer={viewer} />);
  return { destroy() { r.unmount(); } };
}
export default Builder;
