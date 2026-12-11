import type { MouseEvent } from "react";

// The history state My Maps opens a map with.
export const FROM_MY_MAPS = { fromMyMaps: true };

// Back to the list a map was opened from, so the phone's back gesture does not
// land on the list a second time. Opened any other way, the link replaces the
// map page with the list.
export const backToMyMaps = (event: MouseEvent) => {
  if ((history.state as typeof FROM_MY_MAPS | null)?.fromMyMaps) {
    event.preventDefault();
    history.back();
  }
};
