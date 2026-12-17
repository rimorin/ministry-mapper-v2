import React, { lazy, useState, useEffect, useRef } from "react";
import { Spinner } from "@/components/ui/spinner";
import {
  USER_ACCESS_LEVELS,
  TERRITORY_TYPES,
  DEFAULT_AGGREGATES
} from "../../utils/constants";
import AssignmentButtonGroup from "./assignmentbtn";
import MessageButtonGroup from "./messagebtn";
import MainTable from "../table/map";
import { NextAddressSlotContext } from "../table/nextavailable";
import AddressFilterPopover from "./addressfilter";
import useAddressFilter, {
  countAddressFilters
} from "../../hooks/useAddressFilter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getUser } from "../../utils/pocketbase";
import {
  addressDetails,
  DropDirection,
  DropDirections,
  latlongInterface,
  MapListingProps,
  MapRowProps
} from "../../utils/interface";

import { useTranslation } from "react-i18next";
import { useModalManagement } from "../../hooks/useModalManagement";
import useConfirm from "../../hooks/useConfirm";
import AggregationBadge from "./aggrbadge";
import GenericButton from "./button";
import { formatDistance } from "../../utils/helpers/maphelpers";
import {
  GenericDropdownButton,
  GenericDropdownItem,
  GenericDropdownSeparator
} from "./dropdownbutton";
import {
  DropdownMenuGroup,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem
} from "@/components/ui/dropdown-menu";
import {
  Navigation2,
  MapPin,
  FolderInput,
  ArrowUpDown,
  Pencil,
  Plus,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Trash2,
  ListFilter,
  LocateFixed,
  Check,
  Ellipsis,
  LayoutGrid,
  Map as MapIcon
} from "lucide-react";
import useCanScrollRight from "../../hooks/useCanScrollRight";
import { cn } from "@/lib/utils";
import { List, type RowComponentProps } from "react-window";
import useScrollPersistence from "../../hooks/useScrollPersistence";
import { ANALYTICS_EVENTS, trackEvent } from "../../utils/analytics";

import "../../css/virtualmaps.css";
const GetMapGeolocation = lazy(() => import("../modal/getlocation"));
const ChangeMapGeoLocation = lazy(() => import("../modal/changegeolocation"));

const ChangeAddressName = lazy(() => import("../modal/changeaddname"));
const NewUnit = lazy(() => import("../modal/newunit"));
const ChangeMapSequence = lazy(() => import("../modal/sequenceupdate"));

function MapRow({
  index,
  style,
  sortedAddressList,
  mapViews,
  processingMap,
  policy,
  userAccessLevel,
  dropDirections,
  territoryId,
  territoryName,
  handlers,
  t
}: RowComponentProps<MapRowProps>) {
  const addressElement = sortedAddressList[index];
  const {
    handleDropdownDirection,
    handleToggleMapView,
    handleShowGetLocation,
    handleShowChangeLocation,
    handleChangeTerritory,
    handleShowChangeName,
    handleShowAddUnit,
    handleAddHigherFloor,
    handleAddLowerFloor,
    handleResetMap,
    handleDeleteMap,
    handleSequenceUpdate
  } = handlers;

  const { id: mapId, name: mapName, type: mapType } = addressElement;
  const completeValue =
    addressElement.aggregates?.value || DEFAULT_AGGREGATES.value;
  const notDoneCount = addressElement.aggregates?.notDone ?? 0;
  const notHomeCount = addressElement.aggregates?.notHome ?? 0;
  const [addressFilter, setAddressFilter] = useAddressFilter(mapId);
  const activeFilterCount = countAddressFilters(addressFilter);
  const [nextSlot, setNextSlot] = useState<HTMLElement | null>(null);
  const [isRemovingLayout, setIsRemovingLayout] = useState(false);
  const canEditMap =
    userAccessLevel === USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE;
  const isMapView = !!mapViews.get(mapId);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const canScrollToolbar = useCanScrollRight(toolbarRef);
  // Done is narrower than the menu it replaces, so the toolbar is pinned to
  // its end to keep Done clear of the edge fade.
  useEffect(() => {
    const toolbar = toolbarRef.current;
    if (isRemovingLayout && toolbar)
      toolbar.scrollTo({ left: toolbar.scrollWidth });
  }, [isRemovingLayout]);

  return (
    <div className="map-item border-0" style={style}>
      <div className="map-header" style={{ cursor: "default" }}>
        <button className="map-toggle-button" type="button" disabled>
          <span
            className="fluid-text tracking-tight text-foreground"
            style={{
              flex: 1,
              minWidth: 0,
              fontWeight: 600,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis"
            }}
          >
            {mapName}
          </span>
          {addressElement.distanceMeters != null && (
            <span className="ml-3 shrink-0 whitespace-nowrap text-xs text-muted-foreground">
              {formatDistance(addressElement.distanceMeters)}
            </span>
          )}
          {(notDoneCount > 0 || notHomeCount > 0) && (
            <span className="ml-3 grid shrink-0 grid-cols-[auto_auto] gap-x-2 whitespace-nowrap text-xs leading-tight text-muted-foreground">
              {notDoneCount > 0 && (
                <>
                  <span className="text-left">
                    {t("address.notDone", "Not Done")}
                  </span>
                  <span className="text-right tabular-nums">
                    {notDoneCount}
                  </span>
                </>
              )}
              {notHomeCount > 0 && (
                <>
                  <span className="text-left">
                    {t("address.notHome", "Not Home")}
                  </span>
                  <span className="text-right tabular-nums">
                    {notHomeCount}
                  </span>
                </>
              )}
            </span>
          )}
          <AggregationBadge
            aggregate={completeValue}
            size="lg"
            className="ml-2 shrink-0"
          />
        </button>
      </div>

      <div className="map-content">
        <div className="map-content-body p-0">
          <div className="relative">
            <div
              ref={toolbarRef}
              className="relative flex flex-nowrap items-center justify-start gap-1 overflow-x-auto px-2 py-2 scrollbar-none"
            >
              {mapType === TERRITORY_TYPES.SINGLE_STORY && (
                <GenericButton
                  size="sm"
                  variant="outline"
                  className="hidden sm:inline-flex"
                  onClick={() => handleToggleMapView(mapId)}
                  label={
                    <span className="flex items-center gap-1.5">
                      {isMapView ? (
                        <LayoutGrid className="size-3.5" />
                      ) : (
                        <MapIcon className="size-3.5" />
                      )}
                      {isMapView
                        ? t("navigation.listView", "List View")
                        : t("navigation.mapView", "Map View")}
                    </span>
                  }
                />
              )}

              <AssignmentButtonGroup
                key={`assignment-btn-${mapId}`}
                addressElement={addressElement}
                policy={policy}
                userId={getUser("id") as string}
                territoryName={territoryName}
              />
              <GenericButton
                size="sm"
                variant="outline"
                className="hidden sm:inline-flex"
                onClick={() => handleShowGetLocation(addressElement)}
                label={
                  <span className="flex items-center gap-1.5">
                    <Navigation2 className="size-3.5" />
                    {t("navigation.direction", "Direction")}
                  </span>
                }
              />
              <MessageButtonGroup
                key={`message-btn-${mapId}`}
                addressElement={addressElement}
                policy={policy}
              />
              <AddressFilterPopover
                filter={addressFilter}
                onChange={setAddressFilter}
                options={policy.options}
                surface="admin"
                trigger={
                  <Button size="sm" variant="outline">
                    <ListFilter className="size-3.5" />
                    <span className="sr-only sm:not-sr-only">
                      {t("address.filter", "Filter")}
                    </span>
                    {activeFilterCount > 0 && (
                      <Badge className="tabular-nums">
                        {activeFilterCount}
                      </Badge>
                    )}
                  </Button>
                }
              />
              {/* Done takes the menu's place, so it appears where the menu
                  was opened instead of off-screen at the toolbar's start. */}
              {isRemovingLayout ? (
                <Button
                  size="sm"
                  autoFocus
                  onClick={() => setIsRemovingLayout(false)}
                >
                  <Check className="size-3.5" />
                  {t("common.done", "Done")}
                </Button>
              ) : (
                // On a phone the view switch and Direction live here instead
                // of in the toolbar, so the menu is offered to every role.
                <GenericDropdownButton
                  align="end"
                  variant="outline"
                  size="sm"
                  className={cn("m-1", !canEditMap && "sm:hidden")}
                  aria-label={t("map.actions", "Map actions")}
                  label={
                    processingMap.isProcessing &&
                    processingMap.mapId === mapId ? (
                      <Spinner aria-hidden="true" />
                    ) : (
                      <Ellipsis />
                    )
                  }
                  drop={dropDirections[mapId]}
                  onClick={(e) => handleDropdownDirection(e, mapId)}
                >
                  {mapType === TERRITORY_TYPES.SINGLE_STORY && (
                    <DropdownMenuRadioGroup
                      className="sm:hidden"
                      value={isMapView ? "map" : "list"}
                      // Base UI reports a tap on the ticked view as well.
                      onValueChange={(view) => {
                        if ((view === "map") !== isMapView)
                          handleToggleMapView(mapId);
                      }}
                    >
                      <DropdownMenuRadioItem value="list" closeOnClick>
                        <LayoutGrid className="text-muted-foreground" />
                        {t("navigation.listView", "List View")}
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="map" closeOnClick>
                        <MapIcon className="text-muted-foreground" />
                        {t("navigation.mapView", "Map View")}
                      </DropdownMenuRadioItem>
                      <GenericDropdownSeparator />
                    </DropdownMenuRadioGroup>
                  )}
                  <DropdownMenuGroup className="sm:hidden">
                    <GenericDropdownItem
                      icon={<Navigation2 className="size-4" />}
                      onClick={() => handleShowGetLocation(addressElement)}
                    >
                      {t("navigation.direction", "Direction")}
                    </GenericDropdownItem>
                    {canEditMap && <GenericDropdownSeparator />}
                  </DropdownMenuGroup>
                  {canEditMap && (
                    <>
                      <GenericDropdownItem
                        icon={<MapPin className="size-4" />}
                        onClick={() =>
                          handleShowChangeLocation(
                            mapId,
                            mapName,
                            addressElement.coordinates
                          )
                        }
                      >
                        {t("address.changeLocation", "Change Location")}
                      </GenericDropdownItem>

                      <GenericDropdownItem
                        icon={<FolderInput className="size-4" />}
                        onClick={() => handleChangeTerritory(mapId, mapName)}
                      >
                        {t("address.changeTerritory", "Change Territory")}
                      </GenericDropdownItem>
                      <GenericDropdownItem
                        icon={<ArrowUpDown className="size-4" />}
                        onClick={() => handleSequenceUpdate(mapId)}
                      >
                        {t("address.changeSequence", "Change Sequence")}
                      </GenericDropdownItem>
                      <GenericDropdownItem
                        icon={<Pencil className="size-4" />}
                        onClick={() => handleShowChangeName(mapId, mapName)}
                      >
                        {t("address.changeName", "Rename")}
                      </GenericDropdownItem>
                      <GenericDropdownItem
                        icon={<Plus className="size-4" />}
                        onClick={() => handleShowAddUnit(mapId, addressElement)}
                      >
                        {mapType === TERRITORY_TYPES.SINGLE_STORY
                          ? t("address.addProperty", "Add Property Nos.")
                          : t("address.addUnit", "Add Unit Nos.")}
                      </GenericDropdownItem>
                      {(!mapType ||
                        mapType === TERRITORY_TYPES.MULTIPLE_STORIES) && (
                        <>
                          <GenericDropdownItem
                            icon={<ChevronUp className="size-4" />}
                            onClick={() => handleAddHigherFloor(mapId)}
                          >
                            {t("address.addHigherFloor", "Add Higher Floor")}
                          </GenericDropdownItem>
                          <GenericDropdownItem
                            icon={<ChevronDown className="size-4" />}
                            onClick={() => handleAddLowerFloor(mapId)}
                          >
                            {t("address.addLowerFloor", "Add Lower Floor")}
                          </GenericDropdownItem>
                          <GenericDropdownItem
                            icon={<Trash2 className="size-4" />}
                            onClick={() => setIsRemovingLayout(true)}
                          >
                            {t(
                              "address.removeFloorsUnits",
                              "Remove Floors or Units"
                            )}
                          </GenericDropdownItem>
                        </>
                      )}
                      <GenericDropdownSeparator />
                      <GenericDropdownItem
                        icon={<RotateCcw className="size-4" />}
                        onClick={() => handleResetMap(mapId, mapName)}
                      >
                        {t("address.resetStatus", "Reset Status")}
                      </GenericDropdownItem>
                      <GenericDropdownItem
                        icon={<Trash2 className="size-4" />}
                        variant="destructive"
                        onClick={() => handleDeleteMap(mapId, mapName)}
                      >
                        {t("address.delete", "Delete")}
                      </GenericDropdownItem>
                    </>
                  )}
                </GenericDropdownButton>
              )}
              <span ref={setNextSlot} className="contents" />
            </div>
            <div
              className={cn(
                "pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-background to-transparent transition-opacity duration-150",
                canScrollToolbar ? "opacity-100" : "opacity-0"
              )}
            />
          </div>
          <NextAddressSlotContext.Provider
            value={{
              target: nextSlot,
              surface: "admin",
              renderButton: (onClick) => (
                <GenericButton
                  size="sm"
                  variant="outline"
                  className="ml-auto"
                  onClick={onClick}
                  aria-label={t("navigation.nextAddress", "Next address")}
                  label={
                    <span className="flex items-center gap-1.5">
                      <LocateFixed className="size-3.5" />
                      {t("navigation.next", "Next")}
                    </span>
                  }
                />
              )
            }}
          >
            <MainTable
              mapView={isMapView}
              showLayoutControls={isRemovingLayout}
              filter={addressFilter}
              key={`table-${mapId}`}
              policy={policy}
              addressDetails={addressElement}
              territoryId={territoryId}
            />
          </NextAddressSlotContext.Provider>
        </div>
      </div>
    </div>
  );
}

const MapListing: React.FC<MapListingProps> = ({
  sortedAddressList,
  mapViews,
  setMapViews,
  processingMap,
  policy,
  userAccessLevel,
  setValues,
  toggleAddressTerritoryListing,
  addFloorToMap,
  resetMap,
  deleteMap,
  values,
  accordionKeys,
  setAccordionKeys,
  isReadonly,
  territoryId,
  territoryName,
  onMapInView
}) => {
  const { t } = useTranslation();
  const { showModal } = useModalManagement();
  const { confirm } = useConfirm();
  const [dropDirections, setDropDirections] = useState<DropDirections>({});
  const [screenSize, setScreenSize] = useState<"xs" | "sm" | "md" | "lg">("lg");
  const { listRef, onScroll: handleScroll } = useScrollPersistence(
    territoryId,
    (mapId) => sortedAddressList.findIndex((map) => map.id === mapId)
  );
  useEffect(() => {
    const updateScreenSize = () => {
      const width = window.innerWidth;
      if (width <= 430) {
        setScreenSize("xs");
      } else if (width <= 480) {
        setScreenSize("sm");
      } else if (width <= 768) {
        setScreenSize("md");
      } else {
        setScreenSize("lg");
      }
    };

    updateScreenSize();
    window.addEventListener("resize", updateScreenSize);
    window.addEventListener("orientationchange", updateScreenSize);

    return () => {
      window.removeEventListener("resize", updateScreenSize);
      window.removeEventListener("orientationchange", updateScreenSize);
    };
  }, []);

  const getHeaderHeight = (): number => {
    switch (screenSize) {
      case "xs":
      case "sm":
        return 48;
      case "md":
        return 52;
      default:
        return 58;
    }
  };

  const getAdminTableMaxHeight = (): number => {
    // Must match .map-body-admin height breakpoints in admin.css
    switch (screenSize) {
      case "xs":
        return 360;
      case "sm":
        return 400;
      case "md":
        return 450;
      default:
        return 490;
    }
  };

  const getRowHeight = (_: number): number => {
    const actionBarHeight = 52; // single-row nowrap: py-2 (16px) + btn height (32px) + 4px buffer
    const contentPadding = 8;

    const tableHeight = policy.isFromAdmin()
      ? getAdminTableMaxHeight()
      : (() => {
          switch (screenSize) {
            case "xs":
              return 390;
            case "sm":
              return 420;
            case "md":
              return 450;
            default:
              return 500;
          }
        })();

    return getHeaderHeight() + actionBarHeight + tableHeight + contentPadding;
  };

  const handleDropdownDirection = (
    event: React.MouseEvent<HTMLElement, globalThis.MouseEvent>,
    dropdownId: string
  ) => {
    const button = event.currentTarget;
    const buttonRect = button.getBoundingClientRect();
    const dropdownHeight = 350;

    const spaceBelow = window.innerHeight - buttonRect.bottom;
    const spaceAbove = buttonRect.top;

    const dropdownDirection: DropDirection =
      spaceBelow < dropdownHeight && spaceAbove > spaceBelow ? "up" : "down";

    setDropDirections((prev) => ({
      ...prev,
      [dropdownId]: dropdownDirection
    }));
  };

  const handleToggleMapView = (mapId: string) => {
    const isCurrentlyMap = !!mapViews.get(mapId);
    trackEvent(ANALYTICS_EVENTS.ADDRESS_VIEW_TOGGLED, {
      view: isCurrentlyMap ? "list" : "map"
    });
    setMapViews((prev) => {
      const updatedMapViews = new Map(prev);
      updatedMapViews.set(mapId, !isCurrentlyMap);
      return updatedMapViews;
    });
  };

  const handleShowGetLocation = (addressElement: addressDetails) => {
    trackEvent(ANALYTICS_EVENTS.ADDRESS_DIRECTIONS_OPENED);
    showModal(GetMapGeolocation, {
      coordinates: addressElement.coordinates,
      name: addressElement.name,
      origin: policy.origin
    });
  };

  const handleShowChangeLocation = (
    mapId: string,
    currentMapName: string,
    coordinates: latlongInterface
  ) => {
    showModal(ChangeMapGeoLocation, {
      footerSaveAcl: userAccessLevel,
      mapId,
      coordinates,
      origin: policy.origin,
      name: currentMapName
    });
  };

  const handleChangeTerritory = (mapId: string, mapName: string) => {
    setValues({
      ...values,
      map: mapId,
      name: mapName
    });
    toggleAddressTerritoryListing();
  };

  const handleShowChangeName = (mapId: string, mapName: string) => {
    showModal(ChangeAddressName, {
      footerSaveAcl: userAccessLevel,
      mapId,
      name: mapName
    });
  };

  const handleShowAddUnit = (mapId: string, addressElement: addressDetails) => {
    showModal(NewUnit, {
      footerSaveAcl: userAccessLevel,
      mapId,
      addressData: addressElement
    });
  };

  const handleAddHigherFloor = (mapId: string) => {
    addFloorToMap(mapId, true);
  };

  const handleAddLowerFloor = (mapId: string) => {
    addFloorToMap(mapId);
  };

  const handleResetMap = async (mapId: string, mapName: string) => {
    const confirmReset = await confirm({
      title: t("common.confirmReset", "Confirm Reset"),
      message: t(
        "address.resetWarning",
        'All property statuses in "{{name}}" will be reset to their default state.\nYou cannot undo this.',
        { name: mapName }
      ),
      confirmText: t("common.reset", "Reset"),
      variant: "warning"
    });

    if (confirmReset) {
      resetMap(mapId);
    }
  };

  const handleDeleteMap = async (mapId: string, mapName: string) => {
    const confirmDelete = await confirm({
      title: t("common.confirmDelete", "Confirm Delete"),
      message: t(
        "address.deleteWarning",
        'Map "{{name}}" will be permanently deleted.\nYou cannot undo this.',
        { name: mapName }
      ),
      confirmText: t("common.delete", "Delete"),
      variant: "danger"
    });

    if (confirmDelete) {
      deleteMap(mapId, mapName, true);
    }
  };

  const handleToggleMapExpansion = (mapId: string) => {
    setAccordionKeys((prevKeys) => {
      if (prevKeys.includes(mapId)) {
        return prevKeys.filter((key) => key !== mapId);
      } else {
        return [...prevKeys, mapId];
      }
    });
  };

  const handleSequenceUpdate = (mapId: string) => {
    showModal(ChangeMapSequence, {
      footerSaveAcl: userAccessLevel,
      mapId
    });
  };

  const rowProps = {
    sortedAddressList,
    mapViews,
    processingMap,
    policy,
    userAccessLevel,
    accordionKeys,
    isReadonly,
    dropDirections,
    territoryId,
    territoryName,
    handlers: {
      handleDropdownDirection,
      handleToggleMapView,
      handleShowGetLocation,
      handleShowChangeLocation,
      handleChangeTerritory,
      handleShowChangeName,
      handleShowAddUnit,
      handleAddHigherFloor,
      handleAddLowerFloor,
      handleResetMap,
      handleDeleteMap,
      handleToggleMapExpansion,
      handleSequenceUpdate
    },
    t
  };

  return (
    <List
      className="virtual-map-container map-container-flush min-h-0 flex-1 pb-[env(safe-area-inset-bottom)]"
      listRef={listRef}
      onScroll={handleScroll}
      onRowsRendered={(visible) => {
        const top = sortedAddressList[visible.startIndex];
        if (top) onMapInView?.(top.id);
      }}
      rowCount={sortedAddressList.length}
      rowHeight={getRowHeight}
      rowComponent={MapRow}
      rowProps={rowProps}
      overscanCount={1}
    />
  );
};

export default MapListing;
