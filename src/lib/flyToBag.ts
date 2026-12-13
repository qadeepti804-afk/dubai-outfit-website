import { prefersReducedMotion } from "./motion";

/**
 * Flies a copy of the product photo into the bag icon in the header, then bounces the bag.
 * Transform and opacity only; the copy is removed when it lands.
 */
export function flyToBag(source: HTMLElement | null) {
  const bag = document.getElementById("bag-button");
  if (!source || !bag || prefersReducedMotion()) return;

  const from = source.getBoundingClientRect();
  const to = bag.getBoundingClientRect();
  if (from.width === 0) return;

  const ghost = source.cloneNode(true) as HTMLElement;
  ghost.removeAttribute("class");
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    margin: "0",
    objectFit: "cover",
    borderRadius: "8px",
    transformOrigin: "0 0",
    zIndex: "95",
    pointerEvents: "none",
    willChange: "transform, opacity",
  });
  document.body.appendChild(ghost);

  const size = 30;
  const scale = size / from.width;
  const dx = to.left + to.width / 2 - size / 2 - from.left;
  const dy = to.top + to.height / 2 - (from.height * scale) / 2 - from.top;

  const flight = ghost.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(${(1 + scale) / 2.4})`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0.4 },
    ],
    { duration: 750, easing: "cubic-bezier(0.55, 0, 0.35, 1)" }
  );

  flight.onfinish = () => {
    ghost.remove();
    bag.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], {
      duration: 380,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
  };
}
