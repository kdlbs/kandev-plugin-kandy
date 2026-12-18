// --- Grotto navigation -----------------------------------------------------

// Which walk class the creature on a given surface wears for a transit step.
// Surfaces are "card" (above ground), "hub" (the cave), and "room" (a
// chamber). Side is the wall the chosen passage sits on, so Kandy leaves and
// arrives on the same side it travelled through; anything else stands still.
// A passage on the hub's right wall puts Kandy on the chamber's left: you leave
// one room by its right side and walk in through the far room's left, the way
// screen direction works on film. The mirrored side is where Kandy then stands.
export function grottoRoomSide(side) {
  return side === "left" ? "right" : "left";
}

function walkOffClass(side) {
  return side === "left" ? "kandev-kandy-walkoff-left" : "kandev-kandy-walkoff";
}

// Arriving in the hub, Kandy comes up the shore: it stands partway up that
// scene, so the walk can afford to climb.
function walkInClass(side) {
  return side === "left" ? "kandev-kandy-walkin-shore" : "kandev-kandy-walkin-shore-right";
}

// Arriving in a chamber it is already on the floor at the bottom of a clipped
// scene, so the same climb would walk it in from under the ground. Flat walk.
function walkInFloorClass(side) {
  return side === "left" ? "kandev-kandy-walkin-floor" : "kandev-kandy-walkin-floor-right";
}

export function grottoTransitClass(transit, surface, side) {
  if (surface === "card") {
    if (transit === "depart-surface") return "kandev-kandy-walkoff";
    if (transit === "arrive-surface") return "kandev-kandy-walkin-side";
    return null;
  }
  if (surface === "hub") {
    // Out through the passage's own wall; back in through it as well. With no
    // passage in play the visitor is leaving the grotto entirely, so Kandy
    // climbs back out through the cave mouth it came in by.
    if (transit === "depart-hub") return side ? walkOffClass(side) : "kandev-kandy-walkout-entrance";
    // Coming down from the surface there is no passage to match: Kandy appears
    // at the cave mouth in the middle of the scene and walks out of it.
    if (transit === "arrive-hub") return side ? walkInClass(side) : "kandev-kandy-walkin-entrance";
    return null;
  }
  if (surface === "room") {
    if (transit === "arrive-room") return walkInFloorClass(grottoRoomSide(side));
    // It leaves a chamber the same way it came in.
    if (transit === "depart-room") return walkOffClass(grottoRoomSide(side));
    return null;
  }
  return null;
}

export function focusGrottoDoor(panel, agentType) {
  if (!panel || !panel.querySelectorAll) return false;
  var doors = panel.querySelectorAll("[data-grotto-agent]");
  for (var i = 0; i < doors.length; i++) {
    if (doors[i].dataset && doors[i].dataset.grottoAgent === agentType && doors[i].focus) {
      doors[i].focus();
      return true;
    }
  }
  return false;
}
