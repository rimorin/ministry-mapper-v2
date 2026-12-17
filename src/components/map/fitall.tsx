import { useMap } from "react-leaflet";
import { latLngBounds } from "leaflet";
import { Group } from "lucide-react";
import { useTranslation } from "react-i18next";
import CustomControl from "./customcontrol";
import { MapControlButton } from "./mapcurrenttarget";
import { latlongInterface } from "../../utils/interface";
import { getDefaultMapCenter } from "../../utils/helpers/maphelpers";

const FIT_OPTIONS = { padding: [48, 48] as [number, number], maxZoom: 18 };

const boundsOf = (points: latlongInterface[]) =>
  latLngBounds(points.map((p) => [p.lat, p.lng]));

// MapContainer props that open the map fitted to its points, or on the given
// centre when there are too few to frame. A map saved without a location
// opens on the default centre.
export const initialView = (
  points: latlongInterface[],
  center: latlongInterface | undefined,
  zoom: number
) => {
  if (points.length > 1)
    return { bounds: boundsOf(points), boundsOptions: FIT_OPTIONS };
  const { lat, lng } = getDefaultMapCenter(center);
  return { center: [lat, lng] as [number, number], zoom };
};

export const FitAll = ({ points }: { points: latlongInterface[] }) => {
  const map = useMap();
  const { t } = useTranslation();

  if (points.length < 2) return null;

  return (
    <CustomControl position="topright">
      <MapControlButton
        label={t("navigation.showAll", "Show all")}
        onClick={() => map.fitBounds(boundsOf(points), FIT_OPTIONS)}
      >
        <Group className="size-5" />
      </MapControlButton>
    </CustomControl>
  );
};
