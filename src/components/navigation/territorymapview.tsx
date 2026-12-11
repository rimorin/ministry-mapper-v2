import { useState, Fragment, useRef, useEffect } from "react";
import { MapContainer, Polygon, Marker } from "react-leaflet";
import L, { LatLngExpression, LatLngBounds } from "leaflet";
import { DEFAULT_COORDINATES } from "../../utils/constants";
import type {
  TerritoryListingProps,
  latlongInterface,
  territoryDetails
} from "../../utils/interface";
import {
  getPolygonCenter,
  isValidCoordinate
} from "../../utils/helpers/maphelpers";
import { currentLocationIcon } from "../../utils/helpers/mapicons";
import { MapController } from "../map/mapcontroller";
import CustomControl from "../map/customcontrol";
import { MapCurrentTarget } from "../map/mapcurrenttarget";
import { FitAll } from "../map/fitall";
import useLocalStorage from "../../hooks/useLocalStorage";
import useGeolocation from "../../hooks/useGeolocation";
import { useTranslation } from "react-i18next";
import { ThemedTileLayer } from "../map/themedtilelayer";
import UnboundedTerritories from "./unboundedterritories";
import "leaflet/dist/leaflet.css";
import escapeHtml from "../../utils/helpers/escapehtml";

const DEFAULT_MAP_ZOOM =
  typeof window !== "undefined" && window.innerWidth < 768 ? 16 : 17;

const POLYGON_OPACITY = {
  selected: 0.5,
  hovered: 0.4,
  default: 0.3
} as const;

const POLYGON_WEIGHT = {
  selected: 4,
  hovered: 3,
  default: 2.5
} as const;

const getColorForTerritory = (index: number, total: number) => {
  const hue = (360 / total) * index;
  const saturation = 75;
  const lightness = 55;
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};

const getProgressColor = (aggregate: number): string => {
  if (aggregate > 90) return "var(--mm-urgency-high)";
  if (aggregate > 70) return "var(--mm-urgency-medium)";
  return "var(--mm-urgency-low)";
};

const calculateFontSize = (
  text: string,
  availableWidth: number,
  maxSize: number,
  minSize: number
): number => {
  const pixelsPerChar = 8;
  const estimatedWidth = text.length * pixelsPerChar;
  const scaleFactor = availableWidth / estimatedWidth;
  const calculatedSize = 12 * scaleFactor;
  return Math.max(minSize, Math.min(maxSize, calculatedSize));
};

const getPolygonWidthInPixels = (
  coordinates: Array<{ lat: number; lng: number }>
): number => {
  if (!coordinates || coordinates.length === 0) return 150;

  const bounds = new LatLngBounds(
    coordinates.map((coord) => [coord.lat, coord.lng])
  );
  const latWidth = bounds.getNorthEast().lat - bounds.getSouthWest().lat;
  const lngWidth = bounds.getNorthEast().lng - bounds.getSouthWest().lng;
  const avgWidthInDegrees = Math.max(latWidth, lngWidth);
  const widthInMeters = avgWidthInDegrees * 111000;
  const widthInPixels = (widthInMeters / 1000) * 100;

  return widthInPixels;
};

const createLabelIcon = (
  territory: territoryDetails,
  color: string,
  isSelected: boolean,
  coordinates: Array<{ lat: number; lng: number }>
) => {
  const polygonWidthPx = getPolygonWidthInPixels(coordinates);
  const codeAvailableWidth = polygonWidthPx * 0.6;
  const codeFontSize = calculateFontSize(
    territory.code,
    codeAvailableWidth,
    22,
    14
  );
  const percentFontSize = Math.max(10, codeFontSize * 0.65);
  const codeSize = isSelected ? Math.min(codeFontSize * 1.1, 24) : codeFontSize;
  const percentSize = isSelected
    ? Math.min(percentFontSize * 1.1, 14)
    : percentFontSize;
  const progressColor = getProgressColor(territory.aggregates || 0);

  return L.divIcon({
    className: "territory-label-icon",
    html: `
      <div style="
        text-align: center;
        pointer-events: none;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      ">
        <div style="
          font-size: ${codeSize}px;
          font-weight: 800;
          color: ${color};
          text-shadow:
            0 0 2px rgb(0 0 0 / 0.95),
            0 0 2px rgb(0 0 0 / 0.95),
            0 1px 4px rgb(0 0 0 / 0.6);
          margin-bottom: 4px;
          letter-spacing: 1px;
        ">${escapeHtml(territory.code)}</div>
        <div style="
          font-size: ${percentSize}px;
          font-weight: 700;
          color: ${progressColor};
          background-color: rgba(255, 255, 255, 0.95);
          padding: 2px 8px;
          border-radius: 12px;
          display: inline-block;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
        ">${escapeHtml(territory.aggregates || 0)}%</div>
      </div>
    `,
    iconSize: [Math.min(codeAvailableWidth, 200), 60],
    iconAnchor: [Math.min(codeAvailableWidth, 200) / 2, 30]
  });
};

type TerritoryMapViewProps = Pick<
  TerritoryListingProps,
  "selectedTerritoryId" | "handleSelect" | "territories" | "congregationCode"
>;

const TerritoryMapView = ({
  selectedTerritoryId,
  handleSelect,
  territories,
  congregationCode
}: TerritoryMapViewProps) => {
  const { t } = useTranslation();
  const [cachedMapState, setCachedMapState] = useLocalStorage<{
    center: [number, number];
    congregationId: string;
  } | null>(`territoryMapViewState_${congregationCode || "default"}`, null);
  const [hoveredTerritoryId, setHoveredTerritoryId] = useState<
    string | undefined
  >();
  const { currentLocation } = useGeolocation({ skipGeolocation: false });
  const [centerToLocation, setCenterToLocation] =
    useState<latlongInterface | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  const hasBoundary = (territory: territoryDetails) =>
    Array.isArray(territory.coordinates) && territory.coordinates.length >= 3;

  const territoriesWithCoordinates = territories?.filter(hasBoundary) || [];

  const territoriesWithoutCoordinates =
    territories?.filter((territory) => !hasBoundary(territory)) || [];

  const defaultCenter: [number, number] = [
    DEFAULT_COORDINATES.Singapore.lat,
    DEFAULT_COORDINATES.Singapore.lng
  ];

  const hasSavedView =
    !!cachedMapState?.center &&
    cachedMapState.congregationId === congregationCode;

  const getMapCenter = (): [number, number] => {
    if (hasSavedView) return cachedMapState!.center;

    if (territoriesWithCoordinates.length === 0) return defaultCenter;

    const firstTerritory = territoriesWithCoordinates[0];
    if (firstTerritory.coordinates && firstTerritory.coordinates.length >= 3) {
      const validCoords = firstTerritory.coordinates.filter(isValidCoordinate);
      if (validCoords.length >= 3) {
        return getPolygonCenter(validCoords);
      }
    }

    return defaultCenter;
  };

  const mapCenter = getMapCenter();

  const handleMapCenterChange = (center: latlongInterface) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      setCachedMapState({
        center: [center.lat, center.lng],
        congregationId: congregationCode || "default"
      });
    }, 500);
  };

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  if (territoriesWithCoordinates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="text-center p-12 text-muted-foreground">
          <div className="text-5xl mb-4 opacity-30">🗺️</div>
          <div className="text-xl font-semibold mb-2">
            {t("territory.noTerritoryCoordinates", "No Territory Boundaries")}
          </div>
          <div className="text-base text-muted-foreground">
            {t(
              "territory.noTerritoryCoordinatesDescription",
              "Use 'Change Boundary' in the Territory menu to draw territory boundaries."
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: "100%", width: "100%" }}>
      <MapContainer
        center={mapCenter}
        zoom={DEFAULT_MAP_ZOOM}
        style={{ height: "100%", width: "100%" }}
      >
        <ThemedTileLayer />

        {/* MapController for centering to current location */}
        <MapController
          center={centerToLocation}
          zoomLevel={DEFAULT_MAP_ZOOM}
          onCenterChange={(center) => {
            setCenterToLocation(null);
            handleMapCenterChange(center);
          }}
        />

        <FitAll
          points={territoriesWithCoordinates
            .flatMap((territory) => territory.coordinates ?? [])
            .filter(isValidCoordinate)}
          fitOnOpen={!hasSavedView}
        />

        {/* Current location marker and target button */}
        {currentLocation && (
          <>
            <Marker
              position={[currentLocation.lat, currentLocation.lng]}
              icon={currentLocationIcon}
            />
            <CustomControl position="topright">
              <MapCurrentTarget
                onClick={() => {
                  setCenterToLocation({ ...currentLocation });
                  handleMapCenterChange(currentLocation);
                }}
              />
            </CustomControl>
          </>
        )}

        {/* Territories without a polygon to tap */}
        {territoriesWithoutCoordinates.length > 0 && (
          <CustomControl position="bottomright">
            <UnboundedTerritories
              territories={territoriesWithoutCoordinates}
              handleSelect={handleSelect}
            />
          </CustomControl>
        )}

        {territoriesWithCoordinates.map((territory, index) => {
          const isSelected = territory.id === selectedTerritoryId;
          const isHovered = territory.id === hoveredTerritoryId;
          const color = getColorForTerritory(
            index,
            territoriesWithCoordinates.length
          );

          const validCoordinates = territory.coordinates!.filter(
            (coord) =>
              coord &&
              typeof coord.lat === "number" &&
              typeof coord.lng === "number"
          );

          if (validCoordinates.length < 3) return null;

          const center = getPolygonCenter(validCoordinates);

          return (
            <Fragment key={territory.id}>
              <Polygon
                positions={validCoordinates.map(
                  (coord) => [coord.lat, coord.lng] as LatLngExpression
                )}
                pathOptions={{
                  color: color,
                  fillColor: color,
                  fillOpacity: isSelected
                    ? POLYGON_OPACITY.selected
                    : isHovered
                      ? POLYGON_OPACITY.hovered
                      : POLYGON_OPACITY.default,
                  weight: isSelected
                    ? POLYGON_WEIGHT.selected
                    : isHovered
                      ? POLYGON_WEIGHT.hovered
                      : POLYGON_WEIGHT.default,
                  opacity: 1
                }}
                eventHandlers={{
                  mouseover: () => setHoveredTerritoryId(territory.id),
                  mouseout: () => setHoveredTerritoryId(undefined),
                  click: () => {
                    if (handleSelect) {
                      handleSelect(territory.id, {} as React.SyntheticEvent);
                    }
                  }
                }}
              />
              <Marker
                position={center}
                icon={createLabelIcon(
                  territory,
                  color,
                  isSelected,
                  validCoordinates
                )}
                interactive={false}
              />
            </Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default TerritoryMapView;
