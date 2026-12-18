// h0 is bound at initialize time so scene helpers can stay top-level.
export let h0 = null;

export function setJsx(jsx) {
  h0 = jsx;
}
