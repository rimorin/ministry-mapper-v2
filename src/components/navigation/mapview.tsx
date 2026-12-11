import "leaflet/dist/leaflet.css";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MapContainer, Marker } from "react-leaflet";
import {
  DEFAULT_COORDINATES,
  LINK_TYPES,
  USER_ACCESS_LEVELS
} from "../../utils/constants";
import { currentLocationIcon } from "../../utils/helpers/mapicons";
import {
  addressDetails,
  AssignmentStatus,
  latlongInterface,
  MapViewProps
} from "../../utils/interface";
import AddressMarker from "../map/marker";
import AssignmentButtonGroup from "./assignmentbtn";
import { getList, getUser } from "../../utils/pocketbase";
import ComponentAuthorizer from "./authorizer";
import NotHomeIcon from "../table/nothome";
import { ChevronRight, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MapController } from "../map/mapcontroller";
import { FitAll } from "../map/fitall";
import CustomControl from "../map/customcontrol";
import useGeolocation from "../../hooks/useGeolocation";
import { ThemedTileLayer } from "../map/themedtilelayer";
import { isValidCoordinate } from "../../utils/helpers/maphelpers";
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "@/components/ui/popover";

// A key should look like the thing it describes: assignment and personal are
// solid dials on the marker face, progress is the ring around it.
const MARKER_LEGEND = [
  {
    color: "var(--mm-success)",
    shape: "dial",
    labelKey: "navigation.normalRing"
  },
  {
    color: "var(--mm-warning)",
    shape: "dial",
    labelKey: "navigation.personalRing"
  },
  {
    color: "var(--mm-progress)",
    shape: "ring",
    labelKey: "navigation.progressRing"
  }
] as const;

const MapView: React.FC<MapViewProps> = ({
  sortedAddressList,
  policy,
  territoryName,
  onOpenMap
}) => {
  const { t } = useTranslation();
  const { currentLocation } = useGeolocation();
  const [center, setCenter] = useState<latlongInterface>();
  const [selectedAddress, setSelectedAddress] = useState<addressDetails | null>(
    null
  );
  const [assignmentStatuses, setAssignmentStatuses] = useState<
    Map<string, AssignmentStatus>
  >(new Map());

  const mapIdsKey = sortedAddressList.map((a) => a.id).join(",");

  useEffect(() => {
    if (!sortedAddressList.length) return;
    const mapIds = sortedAddressList.map((a) => a.id);
    const mapsFilter = mapIds.map((id) => `map="${id}"`).join(" || ");
    const filter = `(${mapsFilter}) && expiry_date >= @now`;
    getList("assignments", {
      filter,
      fields: "map, type",
      requestKey: "mapview-assignments-bulk"
    }).then((assignments) => {
      const statuses = new Map<string, AssignmentStatus>();
      for (const id of mapIds) {
        statuses.set(id, { hasAssignments: false, hasPersonal: false });
      }
      for (const a of assignments) {
        const current = statuses.get(a.map) ?? {
          hasAssignments: false,
          hasPersonal: false
        };
        if (a.type === LINK_TYPES.ASSIGNMENT) current.hasAssignments = true;
        if (a.type === LINK_TYPES.PERSONAL) current.hasPersonal = true;
        statuses.set(a.map, current);
      }
      setAssignmentStatuses(statuses);
    });
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- mapIdsKey is a stable string derived from sortedAddressList ids; using it prevents the fetch re-firing on referential array changes
  }, [mapIdsKey]);

  if (!sortedAddressList.length) return <div>No addresses found</div>;

  const defaultCenter = sortedAddressList[0].coordinates || DEFAULT_COORDINATES;

  return (
    <div className="relative z-0 min-h-0 w-full flex-1 overflow-hidden rounded-xl shadow-md">
      <MapContainer
        center={[defaultCenter.lat, defaultCenter.lng]}
        zoom={18}
        style={{ height: "100%", width: "100%" }}
        zoomControl
        scrollWheelZoom
      >
        <ThemedTileLayer />
        <MapController
          center={center}
          onCenterChange={setCenter}
          onMapClick={() => setSelectedAddress(null)}
          zoomLevel={18}
        />
        <FitAll
          points={sortedAddressList
            .map((address) => address.coordinates)
            .filter(isValidCoordinate)}
        />
        {currentLocation && (
          <Marker
            position={[currentLocation.lat, currentLocation.lng]}
            icon={currentLocationIcon}
          />
        )}
        {sortedAddressList.map((addressElement) => (
          <AddressMarker
            key={addressElement.id}
            addressElement={addressElement}
            initialStatus={assignmentStatuses.get(addressElement.id)}
            isSelected={selectedAddress?.id === addressElement.id}
            onClick={() => {
              setSelectedAddress(addressElement);
              setCenter(addressElement.coordinates);
            }}
          />
        ))}
        <CustomControl position="topright">
          <Popover>
            <PopoverTrigger
              className="flex size-[44px] items-center justify-center rounded-md border bg-background/95 shadow-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={t("navigation.markerGuide")}
            >
              <span
                className="flex flex-col items-center gap-[3px]"
                aria-hidden="true"
              >
                {MARKER_LEGEND.map(({ color, labelKey }) => (
                  <span
                    key={labelKey}
                    className="block size-[5px] rounded-full"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
            </PopoverTrigger>
            <PopoverContent
              side="left"
              align="start"
              sideOffset={8}
              className="w-auto p-0 gap-0 overflow-hidden"
            >
              <div className="px-3 py-2 border-b">
                <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">
                  {t("navigation.markerGuide")}
                </p>
              </div>
              <div className="px-3 py-2 flex flex-col gap-2">
                {MARKER_LEGEND.map(({ color, shape, labelKey }) => (
                  <div key={labelKey} className="flex items-center gap-2.5">
                    <div
                      className="size-3 shrink-0 rounded-full"
                      style={
                        shape === "ring"
                          ? { border: `2px solid ${color}` }
                          : {
                              backgroundColor: color,
                              boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.38)"
                            }
                      }
                    />
                    <span className="text-xs text-foreground whitespace-nowrap">
                      {t(labelKey)}
                    </span>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </CustomControl>
        {selectedAddress && (
          <CustomControl position="bottomright">
            <div className="w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl bg-background/95 text-sm shadow-lg ring-1 ring-foreground/10">
              <div className="flex items-center gap-2 border-b py-3 pl-4 pr-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">
                    {selectedAddress.name}
                  </p>
                  <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                    {selectedAddress.type}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => onOpenMap(selectedAddress.id)}
                >
                  {t("common.open", "Open")}
                  <ChevronRight />
                </Button>
              </div>
              {/* Publishers misread these for each other, so each count carries
                  the glyph and colour its status uses on the unit tiles. */}
              <div className="grid grid-cols-2 divide-x">
                <div className="flex flex-col items-center py-3">
                  <span className="flex items-center gap-1.5 text-2xl font-semibold tabular-nums text-status-notdone">
                    <Circle className="size-4 shrink-0" aria-hidden="true" />
                    {selectedAddress.aggregates.notDone}
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t("address.notDone", "Not Done")}
                  </span>
                </div>
                <div className="flex flex-col items-center py-3">
                  <span className="flex items-center gap-1.5 text-2xl font-semibold tabular-nums text-status-nothome">
                    <NotHomeIcon iconClassName="size-4 shrink-0" />
                    {selectedAddress.aggregates.notHome}
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t("address.notHome", "Not Home")}
                  </span>
                </div>
              </div>
              <ComponentAuthorizer
                requiredPermission={USER_ACCESS_LEVELS.CONDUCTOR.CODE}
                userPermission={policy.userRole}
              >
                <div className="flex flex-row justify-center border-t px-3 py-2">
                  <AssignmentButtonGroup
                    key={selectedAddress.id}
                    addressElement={selectedAddress}
                    policy={policy}
                    userId={getUser("id") as string}
                    territoryName={territoryName}
                  />
                </div>
              </ComponentAuthorizer>
            </div>
          </CustomControl>
        )}
      </MapContainer>
    </div>
  );
};

export default MapView;
