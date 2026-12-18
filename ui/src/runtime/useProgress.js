import { generationValue, rememberedProgress } from "../components/status.js";
import { REFRESH_MS, refreshListeners } from "./refresh.js";

export function useProgress(host, mountedRef, setData, freezeMotionForInteraction) {
  const { React } = host;
  const prevRef = React.useRef(null);
  // celebration: null | {kind: "gain"|"levelup"} — set when a refetch
  // shows award_seq/level increased, cleared after the animation window.
  const [celebration, setCelebration] = React.useState(null);
  var celebrationTimerRef = React.useRef(null);
  function celebrate(kind) {
    freezeMotionForInteraction();
    setCelebration({ kind: kind });
    if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
    celebrationTimerRef.current = setTimeout(
      function () {
        if (mountedRef.current) setCelebration(null);
      },
      kind === "gain" ? 1400 : kind === "rebirth" ? 2800 : 2200,
    );
  }

  // Care responses update the baseline without playing an XP celebration.
  function applyProgress(body) {
    prevRef.current = rememberedProgress(body);
    setData(body);
  }

  function load() {
    host.api
      .fetch("webhooks/kandy")
      .then(function (r) {
        return r.json();
      })
      .then(function (body) {
        if (!mountedRef.current || !body || typeof body.level !== "number") return;
        var prev = prevRef.current;
        if (prev) {
          // Rebirth first: an ascension takes the level from 100 back to 1,
          // so the level-up check below would miss the single biggest
          // moment in a kandy's life. The generation is what moved.
          if (generationValue(body) > generationValue(prev)) celebrate("rebirth");
          else if (body.level > prev.level) celebrate("levelup");
          else if (
            typeof body.award_seq === "number" &&
            typeof prev.award_seq === "number" &&
            body.award_seq > prev.award_seq
          ) {
            celebrate("gain");
          }
        }
        applyProgress(body);
      })
      .catch(function () {
        /* keep the last known creature */
      });
  }

  React.useEffect(function () {
    mountedRef.current = true;
    load();
    var interval = setInterval(load, REFRESH_MS);
    refreshListeners.push(load);
    return function () {
      mountedRef.current = false;
      clearInterval(interval);
      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
      var i = refreshListeners.indexOf(load);
      if (i >= 0) refreshListeners.splice(i, 1);
    };
  }, []);

  return { load, celebration, applyProgress };
}
