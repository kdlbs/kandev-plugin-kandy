import { workActivity, workListeners } from "./work.js";
import { prefersReducedMotion } from "../utils/media.js";

export function useWork(React, shown, kandyAsleep, busy) {
  const [activity, setActivity] = React.useState(workActivity);
  React.useEffect(() => {
    workListeners.add(setActivity);
    setActivity(workActivity);
    return () => { workListeners.delete(setActivity); };
  }, []);

  // Keep the furniture still through a bite or splash.
  const restingScene = React.useRef(activity);
  React.useEffect(() => {
    if (!busy) restingScene.current = activity;
  }, [busy, activity]);
  const gear = busy ? restingScene.current : activity;
  const activeWork = gear && gear.mode;
  let work = "";
  if (shown.level > 1 && activeWork) {
    work = kandyAsleep ? "nap" : activeWork;
  }
  // Give the old furniture a short exit before revealing the next pose.
  // A change of activity cancels the pending swap. No per-frame renders.
  var target = work || (kandyAsleep ? "nap" : "");
  var lastGear = React.useRef(gear);
  var poseHook = React.useState(target);
  var previous = poseHook[0];
  var packing = !!previous && !prefersReducedMotion() &&
    (!target || (target === "nap") !== (previous === "nap"));
  React.useEffect(function () {
    if (previous === target) return;
    if (!packing) {
      poseHook[1](target);
      return;
    }
    var timer = setTimeout(function () { poseHook[1](target); }, 480);
    return function () { clearTimeout(timer); };
  }, [target, previous, packing]);
  React.useEffect(function () {
    if (!packing) lastGear.current = gear;
  }, [packing, gear]);
  if (packing) work = previous;
  var chipShown = shown;
  var chipAsleep = kandyAsleep;
  if (activity && !chipAsleep && shown.level > 1) {
    chipShown = Object.assign({}, shown, { work_glasses: true });
  }
  if (chipAsleep) chipShown = Object.assign({}, shown, { sleep_state: "asleep" });
  return {
    activeWork, chipShown, chipAsleep,
    props: { work, packing, gear: packing ? lastGear.current : gear },
  };
}
