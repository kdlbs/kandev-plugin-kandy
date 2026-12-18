import { bondStyles } from "./bond.js";

var STYLE_ID = "kandev-kandy-style";

// ---------------------------------------------------------------------------
// Animations — injected once; disabled under prefers-reduced-motion.
// ---------------------------------------------------------------------------

var KANDY_CSS =
  ".kandev-kandy-work,.kandev-kandy-sleep{display:block;pointer-events:none;--kw-speed:.52s}" +
  ".kandev-kandy-work.kw-rush{--kw-speed:.29s}" +
  ".kandev-kandy-work.kw-watch{--kw-speed:2.8s}" +
  ".kandev-kandy-work .kw-seat{transform:translate(105px,65px)}" +
  ".kw-paper .kw-seat{transform:translate(119px,65px)}" +
  ".kandev-kandy-work .kw-grip{opacity:0}" +
  ".kandev-kandy-work .kw-occupant{height:101px}" +
  ".kw-paper .kw-computer,.kandev-kandy-work:not(.kw-paper) .kw-plans-kit{opacity:0;transform:translateY(17px) scale(.8)}" +
  // Kandy leans into the pull, grips the moving table, then releases it
  // as the legs settle. Equipment appears only after the table is level.
  "@keyframes kw-pull{0%,12%{transform:translateX(220px)}33%{transform:translateX(131px)}78%{transform:translateX(-4px)}91%{transform:translateX(1px)}100%{transform:none}}" +
  "@keyframes kw-reach{0%{transform:var(--kw-start)}33%{transform:translate(67px,4px) rotate(9deg)}78%{transform:translate(-3px,-2px) rotate(-5deg)}100%{transform:none}}" +
  "@keyframes kw-grab{0%,25%,91%,100%{opacity:0;transform:translateY(-7px)}34%,76%{opacity:1;transform:none}}" +
  "@keyframes kw-fit{0%{opacity:0;transform:translateY(-12px)}70%{opacity:1;transform:translateY(1px)}100%{opacity:1;transform:none}}" +
  "@keyframes kw-set{0%{opacity:0;transform:translateY(14px) scale(.7)}80%{opacity:1;transform:translateY(-1px) scale(1.02)}100%{opacity:1;transform:none}}" +
  "@keyframes kw-sit{0%,52%{height:124px}80%,100%{height:101px}}" +
  "@keyframes kw-clear{to{opacity:0;transform:translate(160px,6px)}}" +
  "@keyframes kw-wake{to{opacity:0;transform:translateY(12px)}}" +
  "@keyframes kw-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}" +
  "@keyframes kw-tuck{0%{transform:translate(18px,-8px) rotate(9deg)}75%{transform:translateY(2px) rotate(-2deg)}100%{transform:none}}" +
  "@keyframes kw-tap{0%,55%,100%{transform:translateY(0)}25%{transform:translateY(-4px)}}" +
  "@keyframes kw-steam{0%{opacity:0}40%{opacity:.9}100%{opacity:0;transform:translate(2px,-7px)}}" +
  "@keyframes kw-scan{0%,100%{transform:translate(-12px,4px)}50%{transform:translate(6px,0)}}" +
  "@keyframes kw-radar{to{transform:rotate(360deg)}}" +
  "@keyframes kw-write{50%{transform:translate(3px,2px) rotate(4deg)}}" +
  "@keyframes kw-rest{50%{transform:translateY(2.4px)}}" +
  "@keyframes kw-blink{50%{opacity:.15}}" +
  "@media(prefers-reduced-motion:no-preference){" +
  ".kandev-kandy-work .kw-seat{transition:transform .65s ease-in-out}" +
  ".kandev-kandy-work .kw-occupant{animation:kw-sit 1.22s ease-in-out backwards}" +
  ".kandev-kandy-work .kw-table{animation:kw-pull 1.22s ease-in-out both}" +
  ".kandev-kandy-work .kw-reach{animation:kw-reach 1.22s ease-in-out both}" +
  ".kandev-kandy-work .kw-grip{animation:kw-grab 1.22s ease-in-out both}" +
  ".kandev-kandy-work .kw-mug{animation:kw-fit .38s .90s ease-out backwards}" +
  ".kandev-kandy-work .kw-frames{animation:kw-fit .38s .86s ease-out backwards}" +
  ".kandev-kandy-work .kw-tools{transform-origin:120px 94px;animation:kw-set .46s 1s ease-out backwards}" +
  ".kandev-kandy-work :is(.kw-computer,.kw-plans-kit){transform-origin:120px 94px;transition:opacity .32s ease,transform .4s ease}" +
  ".kw-paper .kw-plans-kit,.kandev-kandy-work:not(.kw-paper) .kw-computer{transition-delay:.22s}" +
  ".kandev-kandy-work .kw-left,.kandev-kandy-work .kw-right{animation:kw-tap var(--kw-speed) ease-in-out infinite}" +
  ".kandev-kandy-work .kw-right{animation-delay:calc(var(--kw-speed) * -.5)}" +
  ".kandev-kandy-work .kw-steam{animation:kw-steam 2.8s ease-out infinite}" +
  ".kandev-kandy-work .kw-scan{animation:kw-scan 3.1s ease-in-out infinite}" +
  ".kandev-kandy-work .kw-swap{animation:kw-rise .38s ease-out backwards}" +
  ".kandev-kandy-work .kw-query{animation:kw-rest 1.65s ease-in-out infinite}" +
  ".kandev-kandy-work .kw-radar{transform-origin:169px 70px;animation:kw-radar 2.6s linear infinite}" +
  ".kandev-kandy-work .kw-pencil{animation:kw-write .8s ease-in-out infinite}" +
  ".kandev-kandy-work .kw-cursor{animation:kw-blink 1.4s steps(1) infinite}" +
  ".kandev-kandy-work .kw-focus,.kw-bed .kw-doze{animation:kw-rest 3.2s ease-in-out infinite}" +
  ".kw-bed .kw-frame{animation:kw-rise .46s ease-out backwards}" +
  ".kw-bed .kw-tuck{transform-origin:112px 69px;animation:kw-tuck .82s ease-in-out backwards}" +
  ".kw-bed .kw-cover{animation:kw-rise .52s .26s ease-out backwards}" +
  ".kw-leaving .kw-furniture{animation:kw-clear .48s ease-in both}" +
  ".kw-leaving .kw-bed,.kw-leaving .kw-frames{animation:kw-wake .48s ease-in both}" +
  ".kw-leaving .kw-occupant{animation:none;height:124px}" +
  ".kw-leaving .kw-seat{transform:var(--kw-home);transition-duration:.48s}}" +
  // Older hosts without ui.Action use the original button shell. Current
  // hosts own the action dimensions and icon box in the chat top bar.
  "#kandev-kandy-widget.kandev-kandy-widget-legacy{width:28px;height:28px}" +
  "@media (max-width:639px){#kandev-kandy-widget.kandev-kandy-widget-legacy{width:44px;height:44px}}" +
  ".kandev-kandy-widget-art{position:relative;display:inline-flex;align-items:center;justify-content:center}" +
  // The shared TooltipContent always renders a small rotated-square arrow
  // (a direct span child wrapping an svg). On our full-bleed scene card it
  // reads as a stray floating square — hide it. :has() keeps the OTHER
  // direct span (Radix's visually-hidden a11y clone) intact.
  ".kandev-kandy-tooltip > span:has(> svg){display:none!important}" +
  // Gaze tracking (v0.10.0): pupils slide toward the pointer. --kandy-gx/gy
  // are unit scalars in [-1,1] set on the card; --kandy-gr is this eye's
  // travel radius. translate() composes with the blink animation's scaleY.
  ".kandev-kandy-pupil{translate:calc(var(--kandy-gx,0) * var(--kandy-gr,1px)) calc(var(--kandy-gy,0) * var(--kandy-gr,1px));transition:translate 140ms ease-out}" +
  // Compact help beside the mood badge. Align the popover to the 248px card;
  // it can extend below the header without being clipped by either surface.
  // focus-within gives keyboard and touch users the same explanation as
  // mouse hover without adding another stateful overlay to the widget.
  // The card surfaces intentionally clip their rounded contents. Release
  // that clipping only while this panel is open so the panel can extend
  // below the header without changing the card's resting shape.
  ".kandev-kandy-tooltip:has(.kandev-kandy-help:hover),.kandev-kandy-tooltip:has(.kandev-kandy-help:focus-within),#kandev-kandy-dialog:has(.kandev-kandy-help:hover),#kandev-kandy-dialog:has(.kandev-kandy-help:focus-within){overflow:visible!important}" +
  ".kandev-kandy-help{position:relative;display:inline-flex;flex:0 0 auto}" +
  ".kandev-kandy-helpbutton{width:15px;height:15px;display:inline-flex;align-items:center;justify-content:center;padding:0;border:0;border-radius:999px;background:transparent;color:inherit;opacity:.5;cursor:help}" +
  ".kandev-kandy-helpbutton:hover,.kandev-kandy-helpbutton:focus-visible{opacity:.9;outline:none}" +
  ".kandev-kandy-helpbutton:focus-visible{box-shadow:0 0 0 1.5px var(--ring)}" +
  ".kandev-kandy-helpcontent{position:absolute;z-index:8;top:calc(100% + 6px);right:0;width:214px;padding:9px 10px;border:1px solid var(--border);border-radius:8px;background:var(--popover);color:var(--popover-foreground);box-shadow:0 8px 24px rgba(0,0,0,.22);font-size:9px;line-height:1.4;font-weight:400;text-transform:none;white-space:normal;opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-2px);transition:opacity .12s ease,transform .12s ease,visibility .12s}" +
  ".kandev-kandy-help:hover .kandev-kandy-helpcontent,.kandev-kandy-help:focus-within .kandev-kandy-helpcontent{opacity:1;visibility:visible;transform:translateY(0)}" +
  // The hidden help panel should not add scroll space below the hearts.
  ".kandev-kandy-help:not(:hover):not(:focus-within) .kandev-kandy-helpcontent{display:none}" +
  ".kandev-kandy-helpcontent strong{display:block;margin-bottom:4px;font-size:10px;font-weight:600}" +
  ".kandev-kandy-helpcontent ul{margin:0;padding-left:13px}" +
  ".kandev-kandy-helpcontent li+li{margin-top:3px}" +
  // Dialog card: the 248px design scaled by a CONTINUOUS zoom (default
  // 1.45 = ~360px) — zoom keeps every vector crisp and scales hit-targets
  // consistently. Since v0.6.2 the zoom (and the matching frame width) are
  // INLINE styles driven by widget state so the corner grip can drag them;
  // the classes remain as hooks for the phone override below.
  ".kandev-kandy-dialogframe{position:relative}" +
  // Token grotto: one bounded underground scene, sticky navigation, and
  // ordinary vertical overflow. Door/pile grids reflow; there is no
  // carousel, page state, or horizontal content track.
  ".kandev-kandy-grotto-panel{--grotto-ink:#f4ede2;--grotto-ink-dim:#b6a894;--grotto-edge:rgba(255,255,255,.1);box-sizing:border-box;width:100%;max-height:calc(100vh - 32px);overflow:hidden;border:1px solid var(--grotto-edge);border-radius:16px;background:linear-gradient(180deg,#241d17,#100d0b);color:var(--grotto-ink);box-shadow:0 18px 50px rgba(0,0,0,.45)}" +
  ".kandev-kandy-grotto-panel:focus{outline:none}.kandev-kandy-grotto-panel:focus-visible{outline:2px solid var(--ring);outline-offset:-3px}" +
  ".kandev-kandy-grotto-bar{position:sticky;top:0;z-index:5;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--grotto-edge);background:linear-gradient(180deg,rgba(30,24,19,.96),rgba(22,18,15,.86));backdrop-filter:blur(10px)}" +
  ".kandev-kandy-grotto-heading{min-width:0;text-align:center}.kandev-kandy-grotto-title{display:block;font-size:16px;font-weight:750;line-height:1.2;overflow-wrap:anywhere}.kandev-kandy-grotto-subtitle{margin-top:2px;color:var(--grotto-ink-dim);font-size:10px;line-height:1.35;overflow-wrap:anywhere}" +
  ".kandev-kandy-grotto-action{min-height:40px;min-width:44px;padding:0 10px;border:1px solid var(--grotto-edge);border-radius:10px;background:rgba(255,255,255,.07);color:inherit;font-size:11px;font-weight:650;cursor:pointer}.kandev-kandy-grotto-action:hover{background:rgba(255,255,255,.13)}.kandev-kandy-grotto-action:focus-visible,.kandev-kandy-grotto-door:focus-visible,.kandev-kandy-token-pile:focus-visible,.kandev-kandy-grotto-entry:focus-visible,.kandev-kandy-grotto-manifest-open:focus-visible{outline:2px solid var(--ring);outline-offset:2px}" +
  ".kandev-kandy-grotto-scroll{max-height:calc(100vh - 104px);overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;touch-action:pan-y}" +
  ".kandev-kandy-grotto-scene{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;min-height:340px;padding:18px;box-sizing:border-box;background:#0d1418}" +
  ".kandev-kandy-grotto-backdrop{position:absolute;inset:0;z-index:0;width:100%;height:100%;display:block;pointer-events:none}" +
  ".kandev-kandy-token-stage{position:absolute;inset:0;z-index:1;width:100%;height:100%;display:block;pointer-events:none;overflow:visible}" +
  // Room Kandy is a scene sibling of the absolute floor art — without its own
  // stack it sinks under the backdrop once the walk class (and its transform)
  // clears. pointer-events:none keeps the full-width row off pile hit targets.
  ".kandev-kandy-grotto-hub{position:relative;z-index:1;flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(70px,auto) minmax(0,1fr);gap:14px 24px;align-content:start}.kandev-kandy-grotto-kandy{position:relative;z-index:2;pointer-events:none;display:flex;align-items:flex-end;justify-content:center;min-height:72px}.kandev-kandy-grotto-room-scene .kandev-kandy-grotto-kandy{margin-top:auto}.kandev-kandy-grotto-kandy.is-left{justify-content:flex-start;padding-left:18px}.kandev-kandy-grotto-kandy.is-right{justify-content:flex-end;padding-right:18px}.kandev-kandy-grotto-kandy svg{filter:drop-shadow(0 8px 8px rgba(0,0,0,.24))}" +
  ".kandev-kandy-grotto-door{position:relative;min-width:0;display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--grotto-edge);background:linear-gradient(180deg,rgba(20,30,34,.72),rgba(6,11,14,.82));color:var(--grotto-ink);box-shadow:inset 0 -14px 20px rgba(0,0,0,.3),0 8px 18px rgba(0,0,0,.35);cursor:pointer;text-align:left}" +
  ".kandev-kandy-grotto-door.is-left{margin-right:auto;border-radius:12px 34px 34px 12px;padding-right:16px}" +
  ".kandev-kandy-grotto-door.is-right{margin-left:auto;flex-direction:row-reverse;border-radius:34px 12px 12px 34px;padding-left:16px;text-align:right}" +
  ".kandev-kandy-grotto-door-body{min-width:0;display:flex;flex-direction:column;gap:2px}" +
  ".kandev-kandy-grotto-door::after{content:\"\";position:absolute;top:50%;width:22px;height:2px;background:repeating-linear-gradient(90deg,rgba(196,238,215,.45) 0 5px,transparent 5px 11px)}" +
  ".kandev-kandy-grotto-door.is-left::after{right:-22px}.kandev-kandy-grotto-door.is-right::after{left:-22px}" +
  ".kandev-kandy-grotto-door:hover{background:linear-gradient(180deg,rgba(255,214,150,.16),rgba(0,0,0,.26))}.kandev-kandy-grotto-door-art{width:46px;height:46px;flex:0 0 auto}.kandev-kandy-grotto-door-label{max-width:100%;font-size:13px;font-weight:750;line-height:1.2;overflow-wrap:anywhere}.kandev-kandy-grotto-door-count{color:var(--grotto-ink-dim);font-size:10px}" +
  ".kandev-kandy-grotto-room{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;justify-content:flex-end;min-height:240px}" +
  ".kandev-kandy-token-pile{pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}.kandev-kandy-token-pile:focus{outline:none}" +
  ".kandev-kandy-token-pile-hit{fill:transparent;stroke:none}.kandev-kandy-token-pile:focus-visible .kandev-kandy-token-pile-hit{stroke:var(--ring);stroke-width:3}" +
  ".kandev-kandy-token-pile-name,.kandev-kandy-token-pile-compact,.kandev-kandy-grotto-exact{text-anchor:middle;paint-order:stroke;stroke:rgba(6,5,4,.72);stroke-width:5;stroke-linejoin:round;font-family:inherit}" +
  ".kandev-kandy-token-pile-name{fill:var(--grotto-ink);font-size:23px;font-weight:750}.kandev-kandy-token-pile-compact{fill:var(--grotto-ink-dim);font-size:19px}" +
  ".kandev-kandy-grotto-exact{fill:#ffe4a8;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;opacity:0;visibility:hidden}" +
  ".kandev-kandy-token-pile:hover .kandev-kandy-token-pile-hoard,.kandev-kandy-token-pile:focus-visible .kandev-kandy-token-pile-hoard,.kandev-kandy-token-pile.is-revealed .kandev-kandy-token-pile-hoard{filter:drop-shadow(0 2px 3px rgba(0,0,0,.3)) brightness(1.14)}" +
  ".kandev-kandy-token-pile-hoard{filter:drop-shadow(0 2px 2px rgba(0,0,0,.28))}" +
  ".kandev-kandy-token-pile:hover .kandev-kandy-grotto-exact,.kandev-kandy-token-pile:focus-visible .kandev-kandy-grotto-exact,.kandev-kandy-token-pile.is-revealed .kandev-kandy-grotto-exact{opacity:1;visibility:visible}" +
  ".kandev-kandy-grotto-manifest{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:2;box-sizing:border-box;width:min(300px,calc(100% - 24px));max-height:62%;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px;border:1px solid var(--grotto-edge);border-radius:12px;background:rgba(12,10,8,.94);color:var(--grotto-ink);font-size:11px}" +
  ".kandev-kandy-grotto-manifest strong{display:block;margin-bottom:6px;font-size:11px}.kandev-kandy-grotto-manifest ul{margin:0;padding:0;list-style:none}" +
  ".kandev-kandy-grotto-manifest li{padding:3px 0;border-top:1px solid rgba(255,255,255,.07);font-variant-numeric:tabular-nums}" +
  ".kandev-kandy-grotto-manifest-row{display:flex;align-items:baseline;gap:7px}.kandev-kandy-grotto-manifest-separator{flex:0 0 auto;color:var(--grotto-ink-dim)}.kandev-kandy-grotto-manifest-count{flex:0 0 auto;margin-left:auto;white-space:nowrap;text-align:right}" +
  ".kandev-kandy-grotto-manifest-open{width:100%;display:flex;justify-content:flex-start;align-items:baseline;gap:7px;margin:0;padding:0;border:none;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:6px}" +
  ".kandev-kandy-grotto-manifest-open:hover{color:#ffe4a8}" +
  ".kandev-kandy-grotto-manifest-name{min-width:0;overflow-wrap:anywhere;text-align:left}" +
  ".kandev-kandy-grotto-door-overflow.is-revealed{background:linear-gradient(180deg,rgba(255,214,150,.16),rgba(0,0,0,.26))}" +
  ".kandev-kandy-grotto-boundary{margin:16px 0 0;color:var(--grotto-ink-dim);font-size:10px;text-align:center}" +
  // Empty hub: shore dock only. Pile-less chambers use empty-msg instead.
  ".kandev-kandy-grotto-empty{position:relative;z-index:1;flex:1;min-height:270px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}.kandev-kandy-grotto-empty-msg{flex:1;min-height:240px;display:flex;align-items:center;justify-content:center;color:var(--grotto-ink-dim);text-align:center;font-size:12px}" +
  "@media (max-width:480px){.kandev-kandy-grotto-hub{grid-template-columns:1fr;grid-template-rows:auto!important;gap:10px}.kandev-kandy-grotto-hub>*{grid-column:1!important;grid-row:auto!important}.kandev-kandy-grotto-door{margin:0!important;border-radius:14px!important}.kandev-kandy-grotto-door::after{display:none}.kandev-kandy-grotto-scene{padding:12px}.kandev-kandy-grotto-bar{gap:6px;padding:8px}.kandev-kandy-grotto-subtitle{font-size:9px}.kandev-kandy-grotto-action{padding:0 8px}}" +
  // Kandy walks between the surface and the grotto: it strolls out of frame,
  // the panel swaps while it is gone, then it walks back in — down from the
  // ceiling into the grotto, in from the side back on the surface. These
  // classes sit on their own wrapper so the archetype gait keeps animating
  // underneath them.
  "@keyframes kandev-kandy-walkoff{0%{transform:translateX(0);opacity:1}78%{opacity:1}100%{transform:translateX(190px);opacity:0}}" +
  "@keyframes kandev-kandy-walkin-shore{0%{transform:translate(-170px,120px);opacity:0}22%{opacity:1}100%{transform:translate(0,0);opacity:1}}" +
  "@keyframes kandev-kandy-walkin-side{0%{transform:translateX(-180px);opacity:0}16%{opacity:1}100%{transform:translateX(0);opacity:1}}" +
  ".kandev-kandy-walkoff{animation:kandev-kandy-walkoff .62s linear both}" +
  "@keyframes kandev-kandy-walkoff-left{0%{transform:translateX(0);opacity:1}78%{opacity:1}100%{transform:translateX(-190px);opacity:0}}" +
  "@keyframes kandev-kandy-walkin-shore-right{0%{transform:translate(170px,120px);opacity:0}22%{opacity:1}100%{transform:translate(0,0);opacity:1}}" +
  "@keyframes kandev-kandy-walkin-entrance{0%{transform:translateY(-85px);opacity:0}70%{opacity:.9}100%{transform:translateY(0);opacity:1}}" +
  "@keyframes kandev-kandy-walkout-entrance{0%{transform:translateY(0);opacity:1}30%{opacity:.9}100%{transform:translateY(-85px);opacity:0}}" +
  ".kandev-kandy-walkoff-left{animation:kandev-kandy-walkoff-left .62s linear both}" +
  ".kandev-kandy-walkin-shore-right{animation:kandev-kandy-walkin-shore-right .76s linear both}" +
  ".kandev-kandy-walkin-entrance{animation:kandev-kandy-walkin-entrance .9s ease-out both}" +
  ".kandev-kandy-walkout-entrance{animation:kandev-kandy-walkout-entrance .62s ease-in both}" +
  ".kandev-kandy-walkin-shore{animation:kandev-kandy-walkin-shore .76s linear both}" +
  // A chamber Kandy stands on the floor (margin-top:auto) against one wall
  // (is-left/is-right), inside a scene that clips. Two things follow. It walks
  // in FLAT — the shore walk-in drops 120px, which down here starts it below
  // the floor. And it walks a SHORT way: the wall inset above is what buys the
  // walk its visible run, so the travel here has to stay close to that inset
  // plus the creature's own width, or the trip is over before it clears the
  // edge and Kandy just appears at its resting spot.
  "@keyframes kandev-kandy-walkin-floor{0%{transform:translateX(-96px);opacity:0}6%{opacity:1}100%{transform:translateX(0);opacity:1}}" +
  "@keyframes kandev-kandy-walkin-floor-right{0%{transform:translateX(96px);opacity:0}6%{opacity:1}100%{transform:translateX(0);opacity:1}}" +
  ".kandev-kandy-walkin-floor{animation:kandev-kandy-walkin-floor .9s linear both}" +
  ".kandev-kandy-walkin-floor-right{animation:kandev-kandy-walkin-floor-right .9s linear both}" +
  ".kandev-kandy-walkin-side{animation:kandev-kandy-walkin-side .7s linear both}" +
  // Resize grip: a ~16px muted diagonal-lines affordance hugging the
  // dialog's bottom-right corner, OUTSIDE the zoomed wrapper so its hit
  // area never scales. touch-action:none keeps pointer-captured drags from
  // turning into scrolls on touch-capable desktops/tablets.
  ".kandev-kandy-resizegrip{position:absolute;right:0;bottom:0;z-index:3;width:16px;height:16px;display:flex;align-items:flex-end;justify-content:flex-end;padding:0 3px 3px 0;margin:0;border:none;background:transparent;color:var(--muted-foreground);opacity:0.55;cursor:nwse-resize;touch-action:none}" +
  ".kandev-kandy-resizegrip:hover,.kandev-kandy-resizegrip:focus-visible{opacity:0.9}" +
  // Phones: fixed compact card, no resizing — !important so the media
  // query beats the inline zoom/width the resize state writes.
  "@media (max-width: 480px){.kandev-kandy-dialogzoom{zoom:1!important}.kandev-kandy-dialogframe{width:248px!important}.kandev-kandy-resizegrip{display:none}}" +
  "@keyframes kandev-kandy-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}" +
  "@keyframes kandev-kandy-bobsad{0%,100%{transform:translateY(0)}50%{transform:translateY(-0.7px)}}" +
  "@keyframes kandev-kandy-blink{0%,90%,100%{transform:scaleY(1)}93%,96%{transform:scaleY(0.08)}}" +
  "@keyframes kandev-kandy-wiggle{0%,86%,100%{transform:rotate(0deg)}90%{transform:rotate(-4deg)}94%{transform:rotate(4deg)}}" +
  "@keyframes kandev-kandy-hop{0%,100%{transform:translateY(0)}30%{transform:translateY(-4px)}60%{transform:translateY(0)}80%{transform:translateY(-2px)}}" +
  "@keyframes kandev-kandy-flash{0%{opacity:0;transform:scale(0.4)}35%{opacity:1;transform:scale(1.15)}100%{opacity:0;transform:scale(1.4)}}" +
  "@keyframes kandev-kandy-pulse{0%{box-shadow:0 0 0 0 rgba(255,209,102,0.9)}100%{box-shadow:0 0 0 9px rgba(255,209,102,0)}}" +
  // cardhop animates translateY ONLY. It must never carry a positional
  // translate: a transform animation REPLACES the element's base transform
  // for its duration, so any animated class has to live on a wrapper with
  // no layout transform (the outer positioning div owns translateX(-50%)).
  "@keyframes kandev-kandy-cardhop{0%,100%{transform:translateY(0)}18%{transform:translateY(-9px)}36%{transform:translateY(0)}52%{transform:translateY(-6px)}68%{transform:translateY(0)}84%{transform:translateY(-3px)}}" +
  "@keyframes kandev-kandy-burstpop{0%{opacity:0;transform:scale(0.3)}30%{opacity:1;transform:scale(1.2)}100%{opacity:0;transform:scale(1.6) translateY(-9px)}}" +
  "@keyframes kandev-kandy-namehl{0%,100%{background:transparent}30%{background:rgba(255,209,102,0.5)}}" +
  "@keyframes kandev-kandy-heartfloat{0%{opacity:0;transform:translateY(4px) scale(0.6)}25%{opacity:1;transform:translateY(-6px) scale(1.05)}100%{opacity:0;transform:translateY(-26px) scale(1)}}" +
  // turnaway animates transform ONLY and lives on the same inner wrapper
  // as wiggle/cardhop — never on the outer positioning div (see the
  // layering rule at kandyCard).
  "@keyframes kandev-kandy-turnaway{0%,100%{transform:rotate(0)}20%,80%{transform:rotate(-9deg) translateX(-4px)}}" +
  // Pause the work in place. The tray lowers while Kandy uses both paws.
  ".kandev-kandy-work.kc-busy .kw-tray{opacity:0}" +
  ".kc-puddle{opacity:.68}" +
  ".kc-jaw,.kc-cheeks{transform-origin:0 0}.kc-cheeks{opacity:.68}" +
  ".kc-hold{transform:translate(5px,6px)}.kc-cookie{stroke-linejoin:round}" +
  ".kc-wash{opacity:.42;clip-path:inset(0 0 0 0) fill-box}" +
  ".kc-wash [fill]:not([fill=none]){fill:#35bffd}.kc-wash [stroke]{stroke:#2881bf}" +
  ".kc-runoff{opacity:.88}.kc-bead{transform:translateY(12px)}" +
  "@media(prefers-reduced-motion:no-preference){" +
  ".kc-lean{transition:transform .38s cubic-bezier(.22,.74,.36,1)}" +
  "@keyframes kc-nod{0%,26%,45%,60%,80%,100%{transform:none}33%,68%{transform:translateY(1px) scale(1.04,.94)}39%,74%{transform:scale(.99,1.02)}}" +
  ".kc-nod,.kc-shake{transform-origin:50px 84px}.kc-nod{animation:kc-nod 2s both}" +
  ".kc-shake{animation:kandev-kandy-shiver 1.15s .88s ease-in-out both,kandev-kandy-wettint 2.4s .5s ease both}" +
  ".kandev-kandy-work .kw-tray{transition:opacity .24s,translate .32s ease-in-out}" +
  ".kandev-kandy-work.kc-busy .kw-tray{translate:0 15px}" +
  "@keyframes kc-pool{0%{opacity:0;transform:scale(.1)}40%,66%{opacity:.75;transform:scale(1)}100%{opacity:0;transform:scale(1.1,.4)}}" +
  ".kc-puddle{transform-origin:50px 90px;animation:kc-pool 2s .92s both}" +
  "@keyframes kc-lift{0%{opacity:0;transform:translate(29px,25px) rotate(28deg)}15%{opacity:1;transform:translate(19px,8px) rotate(-8deg)}26%,57%{transform:translate(10px,6px) rotate(7deg)}33%,68%{transform:translate(2px,2px) rotate(-5deg)}42%{transform:translate(11px,8px) rotate(12deg)}78%{opacity:1;transform:translate(0,5px)}100%{opacity:0;transform:translate(0,18px)}}" +
  "@keyframes kc-jaw{0%,18%,34%,49%,69%,81%,95%,100%{transform:scale(1,.23)}28%,62%{transform:scale(1,1)}41%,55%,75%,88%{transform:scale(.72,.58)}}" +
  "@keyframes kc-bite{0%,32%{opacity:1}33%,100%{opacity:0}}" +
  "@keyframes kc-gone{0%,62%{transform:none;opacity:1}68%{transform:scale(.35);opacity:1}69%,100%{transform:scale(.15);opacity:0}}" +
  "@keyframes kc-cheeks{0%,29%,55%,63%,100%{opacity:0;transform:scale(.8)}35%,46%,71%,84%{opacity:.88;transform:scale(1.08)}}" +
  "@keyframes kc-savor{0%,29%,44%,64%,91%,100%{transform:none}33%,39%,68%,85%{transform:scaleY(.13)}}" +
  ".kc-hold{animation:kc-lift 2s ease-in-out both}.kc-jaw{animation:kc-jaw 2s ease-in-out both}" +
  ".kc-bite{animation:kc-bite 2s both}.kc-cookie{animation:kc-gone 2s both}.kc-cheeks{animation:kc-cheeks 2s both}" +
  ".kc-eating,.kc-flinch{transform-box:fill-box;transform-origin:center}" +
  ".kc-eating{animation:kc-savor 2s ease-in-out both}" +
  "@keyframes kc-wash{0%{opacity:.6;clip-path:inset(0 0 100% 0) fill-box}19%{opacity:.58;clip-path:inset(0 0 0 0) fill-box}73%{opacity:.44}100%{opacity:0;clip-path:inset(0 0 0 0) fill-box}}" +
  "@keyframes kc-flow{0%{opacity:0;transform:scale(.25,.05)}12%,48%{opacity:.92;transform:none}78%{opacity:.65}100%{opacity:0;transform:translateY(10px) scale(1.08,1.3)}}" +
  "@keyframes kc-bead{0%{opacity:0;transform:scale(.2)}23%{opacity:1;transform:translateY(3px)}78%{opacity:1}100%{opacity:0;transform:translateY(29px)}}" +
  "@keyframes kc-flinch{0%,69%,100%{transform:none}6%,56%,82%{transform:scaleY(.12)}}" +
  ".kc-flinch{animation:kc-flinch 1.55s .5s both}.kc-wash{animation:kc-wash 2.4s .5s both}" +
  ".kc-runoff{animation:kc-flow 1.65s .5s both}.kc-bead{animation:kc-bead 1.35s ease-in both}}" +
  // treatfall: gravity drop from above the head onto the contact point —
  // translateY(0) IS the catch pose (the treat is positioned on the
  // contact point), reached at 56% of 0.8s = ~450ms (TREAT_CATCH_MS syncs
  // the munch/crumbs/hearts to it) — then it's gobbled: shrink + fade.
  "@keyframes kandev-kandy-treatfall{0%{opacity:0;transform:translateY(-52px) rotate(-24deg);animation-timing-function:ease-in}10%{opacity:1;animation-timing-function:ease-in}56%{transform:translateY(0) rotate(6deg)}64%{opacity:1;transform:translateY(1px) rotate(6deg) scale(0.8)}100%{opacity:0;transform:translateY(2px) rotate(6deg) scale(0.15)}}" +
  // treatbounce (distrust): same fall, but nobody catches it — it hits at
  // 38% of 1.3s = ~495ms, bounces off the turned-away creature and rolls
  // aside, fading where it lies. The sad beat is the point.
  "@keyframes kandev-kandy-treatbounce{0%{opacity:0;transform:translate(0,-52px) rotate(-24deg);animation-timing-function:ease-in}8%{opacity:1;animation-timing-function:ease-in}38%{transform:translate(0,0) rotate(0deg);animation-timing-function:ease-out}56%{transform:translate(13px,-10px) rotate(62deg);animation-timing-function:ease-in}72%{transform:translate(21px,2px) rotate(104deg);animation-timing-function:ease-out}82%{transform:translate(25px,-2px) rotate(116deg);animation-timing-function:ease-in}90%{opacity:1;transform:translate(27px,2px) rotate(122deg)}100%{opacity:0;transform:translate(27px,2px) rotate(122deg)}}" +
  // munchhop: the happy catch — a quick squash, a hop, a settle. Transform
  // only, origin bottom-center (set on the class), delayed to the catch.
  "@keyframes kandev-kandy-munchhop{0%{transform:none}14%{transform:translateY(2px) scale(1.07,0.88)}38%{transform:translateY(-7px) scale(0.97,1.05)}58%{transform:translateY(0) scale(1.05,0.94)}76%{transform:translateY(-3px)}100%{transform:none}}" +
  // fleck: generic burst particle (treat crumbs, water splash) — out fast
  // to the peak (--kx/--ky), then a short gravity fall to (--fx/--fy).
  "@keyframes kandev-kandy-fleck{0%{opacity:0;transform:translate(0,0) scale(0.4);animation-timing-function:ease-out}12%{opacity:1}55%{opacity:1;transform:translate(var(--kx),var(--ky)) scale(1);animation-timing-function:ease-in}100%{opacity:0;transform:translate(var(--fx),var(--fy)) scale(0.85)}}" +
  // buckettip: swing in above the head, a small anticipation tilt, then
  // tip hard — rotate(-104deg) IS the pouring pose, reached at 28% of
  // 1.5s = ~420ms; the pour stream (delay 0.42s) starts exactly then.
  // Hold the pour, then right the empty bucket and whisk it away.
  "@keyframes kandev-kandy-buckettip{0%{opacity:0;transform:translateY(-14px) rotate(0deg)}10%{opacity:1;transform:translateY(0) rotate(-6deg)}19%{transform:rotate(-13deg)}28%{transform:rotate(-104deg)}72%{transform:rotate(-110deg)}86%{opacity:1;transform:rotate(-70deg) translateY(-3px)}100%{opacity:0;transform:rotate(-30deg) translateY(-12px)}}" +
  // pour: the water column grows from the lip to the head (~85ms after the
  // stream starts — POUR_HIT_MS syncs the splash/soak), holds, trails off.
  "@keyframes kandev-kandy-pour{0%{opacity:0;transform:scaleY(0)}9%{opacity:0.9;transform:scaleY(1)}72%{opacity:0.9;transform:scaleY(1)}100%{opacity:0;transform:scaleY(0.92) translateY(8px)}}" +
  // holdtip: the hold-to-bonk progress — a quick fade-in, then a LINEAR
  // rotation to the pour pose across the whole duration (BONK_HOLD_MS,
  // set inline), so elapsed/BONK_HOLD_MS maps straight onto the current
  // angle (transform is only keyed at 0%/100%; the 14% key is opacity).
  "@keyframes kandev-kandy-holdtip{0%{opacity:0;transform:rotate(0deg)}14%{opacity:0.95}100%{opacity:0.95;transform:rotate(-104deg)}}" +
  // holdcancel: released early — the bucket rights itself from wherever
  // the hold left it (--kandy-holdrot, set inline) and fades away.
  "@keyframes kandev-kandy-holdcancel{0%{opacity:0.95;transform:rotate(var(--kandy-holdrot,-52deg))}55%{opacity:0.8;transform:rotate(0deg)}100%{opacity:0;transform:rotate(0deg)}}" +
  "@keyframes kandev-kandy-splat{0%{opacity:0;transform:scale(0.2)}30%{opacity:0.85;transform:scale(1)}100%{opacity:0;transform:scale(1.6)}}" +
  "@keyframes kandev-kandy-drip{0%{opacity:0;transform:translateY(-2px)}22%{opacity:0.9}100%{opacity:0;transform:translateY(11px)}}" +
  // wettint: filter ONLY — a quick splash-white pop, then the soaked
  // state: darkened, slightly cold sheen that dries off. The 0% frame must
  // be filter:none: fill-mode both holds it through the sync delay.
  "@keyframes kandev-kandy-wettint{0%{filter:none}3%{filter:brightness(1.5) saturate(0.8)}10%{filter:brightness(0.8) saturate(1.15)}75%{filter:brightness(0.86) saturate(1.05)}100%{filter:none}}" +
  // shiver: transform ONLY — a decaying cold shudder while soaked.
  "@keyframes kandev-kandy-shiver{0%,100%{transform:translateX(0)}12%{transform:translateX(-1.7px) rotate(-1.2deg)}28%{transform:translateX(1.5px) rotate(1deg)}44%{transform:translateX(-1.2px)}60%{transform:translateX(1px)}76%{transform:translateX(-0.6px)}88%{transform:translateX(0.3px)}}" +
  "@keyframes kandev-kandy-dotsfade{0%{opacity:0;transform:translateY(2px)}25%{opacity:1}75%{opacity:1}100%{opacity:0;transform:translateY(-6px)}}" +
  // zzz: a gentle looping rise-and-fade for the sleep bubble. Transform +
  // opacity only, on text elements positioned by x/y attributes (no layout
  // transform to clobber).
  "@keyframes kandev-kandy-zzz{0%,100%{opacity:0;transform:translateY(3px)}22%{opacity:0.9;transform:translateY(0)}60%{opacity:0.75;transform:translateY(-4px)}88%{opacity:0;transform:translateY(-7px)}}" +
  // Season particle drifts (v0.7.0): transform-only loops on SVG elements
  // positioned by attributes (transform-box fill-box inline), so reduced
  // motion (animation:none) leaves static particles at their seeded spots.
  "@keyframes kandev-kandy-snowdrift{0%,100%{transform:translate(0,0)}50%{transform:translate(2.5px,4px)}}" +
  "@keyframes kandev-kandy-petaldrift{0%,100%{transform:translate(0,0)}50%{transform:translate(-3px,2.5px)}}" +
  "@keyframes kandev-kandy-leafdrift{0%,100%{transform:translate(0,0) rotate(0deg)}50%{transform:translate(3px,4px) rotate(12deg)}}" +
  // Fireflies pulse opacity ONLY: their base opacity attribute keeps them
  // visible when the animation is off.
  "@keyframes kandev-kandy-glowpulse{0%,100%{opacity:0.3}50%{opacity:1}}" +
  // Speech bubble life: fade in, hold, fade out (duration inline from
  // BUBBLE_TOTAL_MS). Base opacity stays 1 — under reduced motion the
  // bubble is CONTENT and simply appears/disappears statically.
  "@keyframes kandev-kandy-bubblelife{0%{opacity:0;transform:translateY(3px)}6%{opacity:1;transform:translateY(0)}90%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-2px)}}" +
  // Arrival motion arcs: opacity only, quick in and out.
  "@keyframes kandev-kandy-greetarc{0%{opacity:0}25%{opacity:0.9}70%{opacity:0.75}100%{opacity:0}}" +
  // Gait keyframes (v0.8.0): transform-only loops that live on the
  // dedicated gait wrapper (no base transform there — the layering rule).
  // Periods echo the approved prototype (waddle ~0.45s ≈ ±4° at 14rad/s).
  "@keyframes kandev-kandy-gaitwaddle{0%,100%{transform:rotate(-3.5deg) translateY(0)}25%{transform:rotate(0deg) translateY(-2.2px)}50%{transform:rotate(3.5deg) translateY(0)}75%{transform:rotate(0deg) translateY(-2.2px)}}" +
  "@keyframes kandev-kandy-gaitstride{0%,100%{transform:rotate(-2.4deg)}50%{transform:rotate(2.4deg)}}" +
  "@keyframes kandev-kandy-gaitslither{0%,100%{transform:translateX(-2.5px) rotate(-1.6deg)}50%{transform:translateX(2.5px) rotate(1.6deg)}}" +
  "@keyframes kandev-kandy-gaitshuffle{0%,100%{transform:rotate(-1.8deg) translateY(0)}50%{transform:rotate(1.8deg) translateY(-1.2px)}}" +
  "@keyframes kandev-kandy-gaithopskip{0%,55%,100%{transform:translateY(0) rotate(0deg)}20%{transform:translateY(-5px) rotate(-2deg)}38%{transform:translateY(0) rotate(0deg)}70%{transform:translateY(-2.5px) rotate(2deg)}82%{transform:translateY(0)}}" +
  "@keyframes kandev-kandy-gaitglide{0%,100%{transform:rotate(-1.5deg) translateY(0)}50%{transform:rotate(1.5deg) translateY(-1.5px)}}" +
  // Sob-shudder (v0.8.0): a small decaying rock every ~2.5s while a bout
  // plays. Transform only — it shares the animation-safe inner wrapper
  // with wiggle and must be DECLARED after it (see the class rules).
  "@keyframes kandev-kandy-sob{0%,84%,100%{transform:rotate(0deg)}88%{transform:rotate(-2.2deg)}92%{transform:rotate(1.8deg)}96%{transform:rotate(-1deg)}}" +
  // Tears: ~1.1s gravity fall (ease-in on the class) over each eye's own
  // --tearfall distance, fading just before the ground.
  "@keyframes kandev-kandy-tearfall{0%{opacity:0;transform:translateY(0)}12%{opacity:0.95}75%{opacity:0.95}100%{opacity:0;transform:translateY(var(--tearfall,40px))}}" +
  // Puddle: grows through the bout (animationDuration = CRY_BOUT_MS
  // inline), caps small, fades out as the bout ends.
  "@keyframes kandev-kandy-puddlegrow{0%{opacity:0;transform:scaleX(0.25)}18%{opacity:0.42}80%{opacity:0.5;transform:scaleX(1)}100%{opacity:0;transform:scaleX(1)}}" +
  ".kandev-kandy-bob{animation:kandev-kandy-bob 2.8s ease-in-out infinite}" +
  ".kandev-kandy-bob-fast{animation-duration:1.6s}" +
  ".kandev-kandy-bob-slow{animation-duration:5.5s}" +
  ".kandev-kandy-bobsad{animation:kandev-kandy-bobsad 7s ease-in-out infinite}" +
  ".kandev-kandy-blink{animation:kandev-kandy-blink 4.6s ease-in-out infinite}" +
  ".kandev-kandy-wiggle{animation:kandev-kandy-wiggle 7s ease-in-out infinite;transform-origin:50% 70%}" +
  ".kandev-kandy-celebrate{animation:kandev-kandy-hop 0.8s ease}" +
  ".kandev-kandy-celebrate::after{content:\"\\2726\";position:absolute;top:-7px;right:-5px;font-size:11px;color:#ffd166;animation:kandev-kandy-flash 0.8s ease forwards;pointer-events:none}" +
  ".kandev-kandy-levelup{animation:kandev-kandy-hop 0.8s ease,kandev-kandy-pulse 1.4s ease}" +
  ".kandev-kandy-levelup::after{content:\"\\2726\";position:absolute;top:-8px;right:-6px;font-size:13px;color:#ffd166;animation:kandev-kandy-flash 1.2s ease forwards;pointer-events:none}" +
  ".kandev-kandy-cardhop{animation:kandev-kandy-cardhop 1.2s ease}" +
  ".kandev-kandy-burst{position:absolute;font-size:12px;color:#ffd166;animation:kandev-kandy-burstpop 1s ease forwards;pointer-events:none}" +
  ".kandev-kandy-namehl{animation:kandev-kandy-namehl 1.4s ease;border-radius:4px;padding:0 2px}" +
  // heartfloat: base opacity 0 + fill both — the hearts now start on a
  // delay (after the munch), so they must stay hidden until then.
  ".kandev-kandy-heartfloat{position:absolute;font-size:13px;color:#f43f5e;opacity:0;animation:kandev-kandy-heartfloat 1.4s ease both;pointer-events:none}" +
  // munch/soaked/turnaway must be declared AFTER wiggle: the animation
  // shorthand of the later single-class rule wins when both classes are
  // present. munch waits for the treat to land (delay = TREAT_CATCH_MS);
  // soaked waits for the water to hit (delay = POUR_HIT_MS); fill-mode
  // both holds the rest pose through the delay. All animate
  // transform/filter only — the layout transform stays on the outer
  // positioning div (see kandyCard).
  ".kandev-kandy-munch{animation:kandev-kandy-munchhop 0.7s ease 0.45s both;transform-origin:50% 100%}" +
  ".kandev-kandy-soaked{animation:kandev-kandy-wettint 1.9s ease 0.5s both,kandev-kandy-shiver 1.1s ease-in-out 0.9s both}" +
  ".kandev-kandy-turnaway{animation:kandev-kandy-turnaway 1.1s ease;transform-origin:50% 85%}" +
  // sob is declared after wiggle for the same reason as munch/soaked: the
  // later single-class animation shorthand wins while a bout plays.
  ".kandev-kandy-sob{animation:kandev-kandy-sob 2.5s ease-in-out infinite;transform-origin:50% 85%}" +
  // Gait classes (v0.8.0) live on the dedicated gait wrapper. The wisp's
  // drift is a STATIC trailing lean, not an animation — smooth floating,
  // no steps (the facing flip outside mirrors the lean automatically).
  ".kandev-kandy-gait-waddle{animation:kandev-kandy-gaitwaddle 0.45s linear infinite;transform-origin:50% 100%}" +
  ".kandev-kandy-gait-stride{animation:kandev-kandy-gaitstride 0.9s ease-in-out infinite;transform-origin:50% 100%}" +
  ".kandev-kandy-gait-slither{animation:kandev-kandy-gaitslither 0.6s ease-in-out infinite;transform-origin:50% 100%}" +
  ".kandev-kandy-gait-shuffle{animation:kandev-kandy-gaitshuffle 0.3s linear infinite;transform-origin:50% 100%}" +
  ".kandev-kandy-gait-hopskip{animation:kandev-kandy-gaithopskip 0.55s ease-in-out infinite;transform-origin:50% 100%}" +
  ".kandev-kandy-gait-glide{animation:kandev-kandy-gaitglide 1.2s ease-in-out infinite;transform-origin:50% 50%}" +
  ".kandev-kandy-gait-drift{transform:rotate(-5deg);transform-origin:50% 80%}" +
  // Overlay elements: base opacity 0 so nothing shows during their sync
  // delays — or at all under prefers-reduced-motion (animation:none
  // leaves the base state).
  ".kandev-kandy-treat{position:absolute;opacity:0;animation:kandev-kandy-treatfall 0.8s both;pointer-events:none}" +
  ".kandev-kandy-treat-ignored{position:absolute;opacity:0;animation:kandev-kandy-treatbounce 1.3s both;pointer-events:none}" +
  ".kandev-kandy-crumb{position:absolute;opacity:0;animation:kandev-kandy-fleck 0.55s ease-out both;pointer-events:none}" +
  ".kandev-kandy-bucket{position:absolute;opacity:0;animation:kandev-kandy-buckettip 1.5s ease both;pointer-events:none}" +
  // Hold-to-bonk progress bucket: tilt duration is inline (BONK_HOLD_MS).
  // The static variant is the reduced-motion "about to commit" signal —
  // no animation at all, just a visible tilted bucket from half-hold.
  ".kandev-kandy-holdtip{position:absolute;opacity:0;animation:kandev-kandy-holdtip linear both;pointer-events:none}" +
  ".kandev-kandy-holdcancel{position:absolute;animation:kandev-kandy-holdcancel 0.45s ease both;pointer-events:none}" +
  ".kandev-kandy-holdtip-static{position:absolute;opacity:0.95;transform:rotate(-52deg);pointer-events:none}" +
  ".kandev-kandy-pour{position:absolute;opacity:0;animation:kandev-kandy-pour 0.95s ease 0.42s both;transform-origin:50% 0;pointer-events:none}" +
  ".kandev-kandy-splat{position:absolute;opacity:0;animation:kandev-kandy-splat 0.5s ease 0.5s both;pointer-events:none}" +
  ".kandev-kandy-splashdrop{position:absolute;opacity:0;animation:kandev-kandy-fleck 0.6s ease-out both;pointer-events:none}" +
  ".kandev-kandy-drip{position:absolute;opacity:0;animation:kandev-kandy-drip 0.8s ease-in both;pointer-events:none}" +
  ".kandev-kandy-dots{position:absolute;font-size:15px;font-weight:700;opacity:0;letter-spacing:2px;animation:kandev-kandy-dotsfade 1.4s ease 0.35s both;pointer-events:none}" +
  // Cry overlay elements: base opacity 0 so reduced motion (animation:
  // none) shows nothing — the sad face's static teardrop stays the only
  // tear there.
  ".kandev-kandy-tear{position:absolute;opacity:0;animation:kandev-kandy-tearfall 1.1s ease-in infinite;pointer-events:none}" +
  ".kandev-kandy-puddle{position:absolute;opacity:0;animation:kandev-kandy-puddlegrow ease-out both;transform-origin:50% 50%;pointer-events:none}" +
  // zzz base opacity 0 (they fade in through the loop); the lead z carries
  // a visible base opacity so reduced motion shows a static single z.
  ".kandev-kandy-zzz{opacity:0;animation:kandev-kandy-zzz 2.7s ease-in-out infinite}" +
  ".kandev-kandy-zzz-lead{opacity:0.85}" +
  ".kandev-kandy-snow{animation:kandev-kandy-snowdrift 5s ease-in-out infinite}" +
  ".kandev-kandy-petal{animation:kandev-kandy-petaldrift 6s ease-in-out infinite}" +
  ".kandev-kandy-leaf{animation:kandev-kandy-leafdrift 7s ease-in-out infinite}" +
  ".kandev-kandy-firefly{animation:kandev-kandy-glowpulse 3.4s ease-in-out infinite}" +
  // The speech bubble is styled like the app's popovers: popover bg,
  // subtle border, small italic text, soft shadow. The tail is a rotated
  // square span (static base transform on the CHILD — the animated bubble
  // div itself carries no base transform, per the layering rule).
  ".kandev-kandy-bubble{position:absolute;z-index:2;box-sizing:border-box;pointer-events:none;background:#ffffff;color:#414b5c;border:1px solid #d9dee8;border-radius:10px;padding:5px 9px;font-size:10px;font-style:italic;line-height:1.35;box-shadow:0 2px 10px rgba(0,0,0,0.14);animation:kandev-kandy-bubblelife ease both}" +
  ".kandev-kandy-bubbletail{position:absolute;bottom:-4px;width:7px;height:7px;background:#ffffff;border-right:1px solid #d9dee8;border-bottom:1px solid #d9dee8;transform:rotate(45deg)}" +
  ".kandev-kandy-greetarc{opacity:0;animation:kandev-kandy-greetarc 1.2s ease both}" +
  ".kandev-kandy-control{transition-property:transform,background-color,box-shadow;transition-duration:150ms;transition-timing-function:ease-out}" +
  ".kandev-kandy-control:active:not(:disabled){transform:scale(0.96)}" +
  ".kandev-kandy-control:focus-visible{outline:2px solid var(--ring);outline-offset:2px}" +
  ".kandev-kandy-photo-entry-surface{transition-property:background-color,box-shadow;transition-duration:150ms;transition-timing-function:ease-out}" +
  ".kandev-kandy-photo-entry:hover .kandev-kandy-photo-entry-surface{background:color-mix(in oklch,var(--background) 94%,var(--foreground) 6%);box-shadow:0 0 0 1px color-mix(in oklch,var(--foreground) 10%,transparent),0 2px 6px rgba(0,0,0,0.10)}" +
  ".kandev-kandy-photo-panel:focus{outline:none}" +
  ".kandev-kandy-photo-panel:focus-visible{outline:2px solid var(--ring);outline-offset:-2px}" +
  ".kandev-kandy-static,.kandev-kandy-static *{animation:none!important}" +
  "@media (prefers-reduced-motion: reduce){.kandev-kandy-walkoff,.kandev-kandy-walkoff-left,.kandev-kandy-walkin-shore,.kandev-kandy-walkin-shore-right,.kandev-kandy-walkin-floor,.kandev-kandy-walkin-floor-right,.kandev-kandy-walkin-entrance,.kandev-kandy-walkout-entrance,.kandev-kandy-walkin-side,.kandev-kandy-bob,.kandev-kandy-bob-fast,.kandev-kandy-bob-slow,.kandev-kandy-bobsad,.kandev-kandy-blink,.kandev-kandy-wiggle,.kandev-kandy-celebrate,.kandev-kandy-celebrate::after,.kandev-kandy-levelup,.kandev-kandy-levelup::after,.kandev-kandy-cardhop,.kandev-kandy-burst,.kandev-kandy-namehl,.kandev-kandy-heartfloat,.kandev-kandy-munch,.kandev-kandy-soaked,.kandev-kandy-turnaway,.kandev-kandy-treat,.kandev-kandy-treat-ignored,.kandev-kandy-crumb,.kandev-kandy-bucket,.kandev-kandy-holdtip,.kandev-kandy-holdcancel,.kandev-kandy-pour,.kandev-kandy-splat,.kandev-kandy-splashdrop,.kandev-kandy-drip,.kandev-kandy-dots,.kandev-kandy-zzz,.kandev-kandy-snow,.kandev-kandy-petal,.kandev-kandy-leaf,.kandev-kandy-firefly,.kandev-kandy-bubble,.kandev-kandy-greetarc,.kandev-kandy-sob,.kandev-kandy-tear,.kandev-kandy-puddle,.kandev-kandy-gait-waddle,.kandev-kandy-gait-stride,.kandev-kandy-gait-slither,.kandev-kandy-gait-shuffle,.kandev-kandy-gait-hopskip,.kandev-kandy-gait-glide{animation:none}.kandev-kandy-gait-drift{transform:none}.kandev-kandy-control{transition:none}.kandev-kandy-photo-entry-surface{transition:none}.kandev-kandy-token-pile-hoard{animation:none!important;transition:none!important}.kandev-kandy-helpcontent{transition:none}.kandev-kandy-control:active:not(:disabled){transform:none}}";

export function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  var el = document.createElement("style");
  el.id = STYLE_ID;
  el.textContent = KANDY_CSS + bondStyles;
  document.head.appendChild(el);
}

export function removeStyles() {
  var el = document.getElementById(STYLE_ID);
  if (el && el.parentNode) el.parentNode.removeChild(el);
}
