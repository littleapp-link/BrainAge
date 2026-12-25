// Big screens (tablets): the page keeps its phone layout and the device scales it up, so text, boards and buttons grow together. Pure.

/** The phone screen the layout is designed for (CSS px). */
export const PHONE = { w: 430, h: 860 }         ;

/**
 * Layout width to put in the viewport meta for a screen of w × h CSS px, or null to keep `device-width`.
 * The scale is whatever fits the phone layout both ways; below 1.1× (phones, or a tablet turned sideways) it is not worth it.
 */
export function layoutWidth(w        , h        )                {
  if (!(w > 0 && h > 0)) return null;
  const scale = Math.min(w / PHONE.w, h / PHONE.h);
  return scale >= 1.1 ? Math.round(w / scale) : null;
}
