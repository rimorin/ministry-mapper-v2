import { useEffect, useState, use, lazy } from "react";
import { useTranslation } from "react-i18next";
import {
  MessageSquare,
  MessageSquareDot,
  Navigation,
  Languages,
  Palette,
  LayoutGrid,
  ListFilter,
  LocateFixed,
  Ellipsis,
  Map as MapIcon,
  Pin
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { duration, tapFeedback, enterTransition } from "@/lib/motion";
import useAnimatedCounter from "../hooks/useAnimatedCounter";
import { configureHeader, clearHeader, getUser } from "../utils/pocketbase";
import { ReleaseNotifier } from "../components/statics/releasenotifier";
import { cn } from "@/lib/utils";
import { resolveLocalized } from "../utils/resolveLocalized";
import InvalidPage from "../components/statics/invalidpage";
import MainTable from "../components/table/map";
import { NextAddressSlotContext } from "../components/table/nextavailable";
import MapPlaceholder from "../components/statics/placeholder";
import TopNavbar from "../components/navigation/topnavbar";
import { mapAddressResponse } from "../utils/interface";
import {
  TERRITORY_TYPES,
  MESSAGE_TYPES,
  PB_SECURITY_HEADER_KEY,
  PB_FIELDS
} from "../utils/constants";
import { isEndgame } from "../utils/policies";
import useLocalStorage from "../hooks/useLocalStorage";
import { useParams } from "wouter";
import { LanguageContext } from "../i18n/LanguageContext";
import LanguageSelector from "../i18n/LanguageSelector";
import { useModalManagement } from "../hooks/useModalManagement";
import useRealtimeSubscription from "../hooks/useRealtime";
import useMapLink from "../hooks/useMapLink";
import useMapMessages, { isInstruction } from "../hooks/useMapMessages";
import useMyLinks from "../hooks/useMyLinks";
import { ANALYTICS_EVENTS, trackEvent } from "../utils/analytics";
import { useSmartSync, SmartSyncProvider } from "../hooks/useSmartSync";
import { Progress } from "@/components/ui/progress";
import AddressFilterPopover from "../components/navigation/addressfilter";
import useAddressFilter, {
  countAddressFilters
} from "../hooks/useAddressFilter";
const GetMapGeolocation = lazy(() => import("../components/modal/getlocation"));
const UpdateMapMessages = lazy(() => import("../components/modal/mapmessages"));
const ThemeSettingsModal = lazy(
  () => import("../components/modal/themesettings")
);

const Map = () => {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { currentLanguage, changeLanguage, languageOptions } =
    use(LanguageContext);
  const [mapView, setMapView] = useState(false);
  const [messagesSeen, setMessagesSeen] = useLocalStorage(
    `${id}-messagesSeen`,
    ""
  );
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [mapId, setMapId] = useState<string | undefined>();
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [nextSlot, setNextSlot] = useState<HTMLElement | null>(null);
  const [addressFilter, setAddressFilter] = useAddressFilter(id ?? "");

  const { showModal } = useModalManagement();
  // Only for its announcement: a signed-in account hears of another map here.
  useMyLinks();
  const {
    isLinkExpired,
    linkEnd,
    tokenEndTime,
    isLoading,
    coordinates,
    policy,
    mapDetails,
    setMapDetails,
    territoryId,
    getMapData,
    markLinkExpired
  } = useMapLink();

  // Instructions sit above the addresses; the dot says staff wrote since the
  // messages were last opened.
  const messages = useMapMessages(
    isLinkExpired ? "" : (mapId ?? ""),
    false,
    id
  );
  const instructions = messages.filter(isInstruction);
  const shownInstructions = instructions.slice(-2);
  const lastStaffMessage =
    messages
      .filter((msg) => msg.type !== MESSAGE_TYPES.PUBLISHER)
      .at(-1)
      ?.created.toISOString() ?? "";

  // What staff write while the messages are open is read there.
  useEffect(() => {
    if (messagesOpen) setMessagesSeen(lastStaffMessage);
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- React Compiler memoizes setMessagesSeen
  }, [messagesOpen, lastStaffMessage]);

  const toggleLanguageSelector = () => {
    setShowLanguageSelector(
      (prevShowLanguageSelector) => !prevShowLanguageSelector
    );
  };

  const handleMessageClick = async () => {
    trackEvent(ANALYTICS_EVENTS.MESSAGES_OPENED, {
      role: MESSAGE_TYPES.PUBLISHER
    });
    setMessagesOpen(true);
    await showModal(UpdateMapMessages, {
      name: mapDetails?.name,
      mapId: mapDetails?.id,
      policy,
      messageType: MESSAGE_TYPES.PUBLISHER,
      assignmentId: id
    });
    setMessagesOpen(false);
  };

  const toggleMapView = () => {
    setMapView((prevMapView) => {
      trackEvent(ANALYTICS_EVENTS.MAP_VIEW_TOGGLED, {
        view: prevMapView ? "list" : "map"
      });
      return !prevMapView;
    });
  };

  const showLocationModal = () => {
    trackEvent(ANALYTICS_EVENTS.ADDRESS_DIRECTIONS_OPENED);
    showModal(GetMapGeolocation, {
      coordinates,
      name: mapDetails?.name,
      origin: policy.origin
    });
  };

  const handleLanguageSelect = (language: string) => {
    changeLanguage(language);
    trackEvent(ANALYTICS_EVENTS.LANGUAGE_CHANGED, { language });
    toggleLanguageSelector();
  };

  const handleOpenThemeSettings = () => {
    showModal(ThemeSettingsModal, {});
  };

  const [preloadedAddresses, setPreloadedAddresses] = useState<
    mapAddressResponse[] | undefined
  >();
  const smartSync = useSmartSync(mapId ? { mapId } : undefined);
  const { isOnline, displayPendingCount } = smartSync;

  useEffect(() => {
    if (!id) return;
    const init = async (linkId: string) => {
      configureHeader(linkId);
      setPreloadedAddresses(undefined);
      const result = await getMapData(linkId, setPreloadedAddresses);
      if (result) {
        setMapId(result.mapId);
        // Absent for a saved copy, whose live addresses may already be in.
        if (result.preloadedAddresses) {
          setPreloadedAddresses(result.preloadedAddresses);
        }
      }
    };
    init(id);
    return () => clearHeader();
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- React Compiler memoizes getMapData
  }, [id]);

  useRealtimeSubscription(
    "maps",
    (data) => {
      const mapData = data.record;
      setMapDetails((prevDetails) => {
        if (!prevDetails) return prevDetails;
        return {
          ...prevDetails,
          aggregates: {
            display: mapData.progress + "%",
            value: mapData.progress,
            notDone: mapData.aggregates?.notDone,
            notHome: mapData.aggregates?.notHome
          },
          name: resolveLocalized(mapData.description, i18n.language),
          coordinates: mapData.coordinates
        };
      });
    },
    {
      fields: PB_FIELDS.MAPS,
      headers: {
        [PB_SECURITY_HEADER_KEY]: id as string
      }
    },
    [id],
    !!mapId && !!id,
    0,
    mapId
  );
  // A link taken back while it is open closes, as one that runs out does.
  useRealtimeSubscription(
    "assignments",
    ({ action }) => {
      if (action === "delete") markLinkExpired("taken-back");
    },
    {
      fields: "id",
      headers: {
        [PB_SECURITY_HEADER_KEY]: id as string
      }
    },
    [id],
    !!mapId && !!id && !isLinkExpired,
    0,
    id
  );
  useEffect(() => {
    if (isLinkExpired) document.title = "Ministry Mapper";
  }, [isLinkExpired]);

  const animatedProgress = useAnimatedCounter(
    mapDetails?.aggregates.value ?? 0
  );

  if (linkEnd) {
    return <InvalidPage reason={linkEnd} />;
  }
  if (isLoading) {
    return (
      <>
        <TopNavbar title={t("common.loading", "Loading...")} />
        <MapPlaceholder policy={policy} />
      </>
    );
  }

  const navItemBaseClass =
    "flex min-w-0 flex-1 cursor-pointer select-none flex-col items-center gap-1.5 px-1 py-3 text-center text-xs whitespace-nowrap transition-[background-color,box-shadow,border-radius] duration-150 ease-in motion-reduce:transition-none hover:rounded-[5px] hover:bg-primary/10 hover:ring-[5px] hover:ring-primary/10 focus-visible:rounded-[5px]";
  // For the buttons that need the server. Filter and theme work on the phone.
  const navItemClass = cn(
    navItemBaseClass,
    !isOnline && "pointer-events-none opacity-50"
  );

  const isSingleStory = mapDetails?.type === TERRITORY_TYPES.SINGLE_STORY;

  const notDoneCount = mapDetails?.aggregates.notDone ?? 0;
  const notHomeCount = mapDetails?.aggregates.notHome ?? 0;
  // Surface the breakdown once the map enters its endgame, the same point the
  // cells start highlighting.
  const showBreakdown = isEndgame(mapDetails?.aggregates.value ?? 0);

  const activeFilterCount = countAddressFilters(addressFilter);

  const currentLanguageLabel =
    languageOptions.find((opt) => currentLanguage.startsWith(opt.value))
      ?.label ?? t("common.language", "Language");

  return (
    <>
      <ReleaseNotifier />
      <LanguageSelector
        showListing={showLanguageSelector}
        hideFunction={toggleLanguageSelector}
        handleSelect={handleLanguageSelect}
        currentLanguage={currentLanguage}
        languageOptions={languageOptions}
      />
      {/* Less the p-2 that MainMiddleware wraps every page in, so the bottom
          bar ends at the screen's edge instead of 8px below it. */}
      <div className="map-content flex h-[calc(100dvh-1rem)] flex-col">
        <TopNavbar
          title={mapDetails?.name || ""}
          tokenEndTime={tokenEndTime}
          pendingCount={displayPendingCount}
          onTokenExpired={() => markLinkExpired("expired")}
          showMyLinks={!!getUser("id")}
        />
        {instructions.length > 0 && (
          <Alert variant="info" className="mx-auto my-2 max-w-2xl shrink-0">
            <Pin aria-hidden="true" />
            <AlertTitle>
              {t("messages.instructions", "Instructions")}
            </AlertTitle>
            <AlertDescription>
              <ul className="space-y-1 text-foreground">
                {shownInstructions.map((msg) => (
                  <li
                    key={msg.id}
                    className={cn(
                      "wrap-break-word",
                      instructions.length > 1 ? "line-clamp-1" : "line-clamp-2"
                    )}
                  >
                    {msg.message}
                  </li>
                ))}
              </ul>
              {instructions.length > shownInstructions.length &&
                t("messages.moreInstructions", "+{{count}} more", {
                  count: instructions.length - shownInstructions.length
                })}
            </AlertDescription>
            <button
              type="button"
              aria-label={t("common.messages", "Messages")}
              disabled={!isOnline}
              className="absolute inset-0 cursor-pointer rounded-lg outline-none hover:bg-info/5 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none"
              onClick={handleMessageClick}
            />
          </Alert>
        )}
        <div className="flex-1 overflow-hidden relative">
          {mapDetails && (
            <SmartSyncProvider value={smartSync}>
              <NextAddressSlotContext.Provider
                value={{
                  target: nextSlot,
                  surface: "publisher",
                  renderButton: (onClick) => (
                    <m.button
                      type="button"
                      className={navItemBaseClass}
                      onClick={onClick}
                      aria-label={t("navigation.nextAddress", "Next address")}
                      whileTap={tapFeedback}
                    >
                      <LocateFixed className="size-5" />
                      <span className="text-xs leading-none">
                        {t("navigation.next", "Next")}
                      </span>
                    </m.button>
                  )
                }}
              >
                <MainTable
                  key={`link-map-${id}`}
                  mapView={mapView}
                  filter={addressFilter}
                  policy={policy}
                  addressDetails={mapDetails}
                  assignmentId={id}
                  territoryId={territoryId}
                  preloadedAddresses={preloadedAddresses}
                />
              </NextAddressSlotContext.Provider>
            </SmartSyncProvider>
          )}
        </div>
        <m.nav
          className="shrink-0 border-t bg-background"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          aria-label="Map actions"
          initial={{ y: 32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={enterTransition}
        >
          {/* Capped so the controls stay together on tablets and desktops instead
              of spreading across the screen. */}
          <div className="mx-auto w-full max-w-2xl">
            {mapDetails && (
              <div className="flex flex-col gap-1.5 px-4 pt-2.5 pb-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {t("navigation.progress", "Progress")}
                  </span>
                  <span className="text-xs font-semibold tabular-nums">
                    {`${animatedProgress}%`}
                  </span>
                </div>
                <Progress
                  value={mapDetails.aggregates.value}
                  className="h-1.5"
                />
                {showBreakdown && (notDoneCount > 0 || notHomeCount > 0) && (
                  <span className="text-xs text-muted-foreground">
                    {[
                      notDoneCount > 0 &&
                        t("navigation.countNotDone", "{{count}} not done", {
                          count: notDoneCount
                        }),
                      notHomeCount > 0 &&
                        t("navigation.countNotHome", "{{count}} not home", {
                          count: notHomeCount
                        })
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
              </div>
            )}
            <div className="flex items-stretch justify-between px-2">
              <m.button
                type="button"
                className={navItemClass}
                onClick={handleMessageClick}
                aria-label={t("common.messages", "Messages")}
                whileTap={tapFeedback}
              >
                {lastStaffMessage > messagesSeen ? (
                  <MessageSquareDot className="size-5 [&>circle]:fill-(--mm-warning) [&>circle]:stroke-(--mm-warning)" />
                ) : (
                  <MessageSquare className="size-5" />
                )}
                <span className="text-xs leading-none">
                  {t("common.messages", "Messages")}
                </span>
              </m.button>
              {isSingleStory && (
                <m.button
                  type="button"
                  className={navItemClass}
                  onClick={toggleMapView}
                  aria-label={
                    mapView
                      ? t("navigation.listView", "List View")
                      : t("navigation.mapView", "Map View")
                  }
                  whileTap={tapFeedback}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {mapView ? (
                      <m.span
                        key="grid"
                        className="flex flex-col items-center gap-1.5"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: duration.fast }}
                      >
                        <LayoutGrid className="size-5" />
                        <span className="text-xs leading-none">
                          {t("navigation.listView", "List View")}
                        </span>
                      </m.span>
                    ) : (
                      <m.span
                        key="map"
                        className="flex flex-col items-center gap-1.5"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: duration.fast }}
                      >
                        <MapIcon className="size-5" />
                        <span className="text-xs leading-none">
                          {t("navigation.mapView", "Map View")}
                        </span>
                      </m.span>
                    )}
                  </AnimatePresence>
                </m.button>
              )}
              <AddressFilterPopover
                filter={addressFilter}
                onChange={setAddressFilter}
                options={policy.options}
                surface="publisher"
                side="top"
                trigger={
                  <m.button
                    type="button"
                    className={navItemBaseClass}
                    whileTap={tapFeedback}
                  >
                    <ListFilter
                      className={cn(
                        "size-5",
                        activeFilterCount > 0 && "text-primary"
                      )}
                    />
                    <span className="text-xs leading-none">
                      {activeFilterCount > 0
                        ? t("address.filterCount", "Filter · {{count}}", {
                            count: activeFilterCount
                          })
                        : t("address.filter", "Filter")}
                    </span>
                  </m.button>
                }
              />
              <span ref={setNextSlot} className="contents" />
              <m.button
                type="button"
                className={navItemClass}
                onClick={showLocationModal}
                aria-label={t("common.directions", "Directions")}
                whileTap={tapFeedback}
              >
                <Navigation className="size-5" />
                <span className="text-xs leading-none">
                  {t("common.directions", "Directions")}
                </span>
              </m.button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <m.button
                      type="button"
                      className={navItemBaseClass}
                      whileTap={tapFeedback}
                    />
                  }
                >
                  <Ellipsis className="size-5" />
                  <span className="text-xs leading-none">
                    {t("navigation.more", "More")}
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="top"
                  align="end"
                  className="min-w-48"
                >
                  {/* A language not used before downloads its words first. */}
                  <DropdownMenuItem
                    onClick={toggleLanguageSelector}
                    disabled={!isOnline}
                  >
                    <Languages />
                    {t("common.language", "Language")}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {currentLanguageLabel}
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleOpenThemeSettings}>
                    <Palette />
                    {t("theme.theme", "Theme")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </m.nav>
      </div>
    </>
  );
};

export default Map;
