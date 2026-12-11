import { useEffect } from "react";
import { useMap } from "react-leaflet";
import { latLngBounds } from "leaflet";
import { Maximize } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import CustomControl from "./customcontrol";
import { latlongInterface } from "../../utils/interface";

const FIT_PADDING: [number, number] = [48, 48];
const FIT_MAX_ZOOM = 18;

// Brings every point into view, once when the map opens (unless the screen
// restores a view of its own) and again from its button.
export const FitAll = ({
  points,
  fitOnOpen = true
}: {
  points: latlongInterface[];
  fitOnOpen?: boolean;
}) => {
  const map = useMap();
  const { t } = useTranslation();

  const fit = (animate: boolean) =>
    map.fitBounds(latLngBounds(points.map((p) => [p.lat, p.lng])), {
      padding: FIT_PADDING,
      maxZoom: FIT_MAX_ZOOM,
      animate
    });

  useEffect(() => {
    if (fitOnOpen && points.length > 1) fit(false);
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- once, when the map opens
  }, []);

  if (points.length < 2) return null;

  return (
    <CustomControl position="topright">
      <Button
        variant="outline"
        size="icon"
        type="button"
        className="min-h-[44px] min-w-[44px] bg-background/95 shadow-md"
        aria-label={t("navigation.showAll", "Show all")}
        onClick={() => fit(true)}
      >
        <Maximize className="size-5" />
      </Button>
    </CustomControl>
  );
};
