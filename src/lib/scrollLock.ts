// Several overlays can be open at once (quick view, then the bag). Count the locks so the page
// only scrolls again when the last one closes.
let locks = 0;
let previousOverflow = "";

/** Stops the page behind an overlay from scrolling. Returns the function that releases it. */
export function lockScroll() {
  if (locks === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  locks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0) document.body.style.overflow = previousOverflow;
  };
}
