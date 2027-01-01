import "../../css/admin.css";

import { useEffect, useRef, use, lazy, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFlags, useLDClient } from "launchdarkly-react-client-sdk";
import {
  adminProps,
  userDetails,
  valuesDetails,
  addressDetails,
  TerritoryPolygonCoordinate,
  HHOptionProps
} from "../../utils/interface";
import { LinkSession, Policy } from "../../utils/policies";
import { sortByCode } from "../../utils/helpers/sorthelpers";
import { resolveLocalized } from "../../utils/resolveLocalized";
import {
  USER_ACCESS_LEVELS,
  DEFAULT_CONGREGATION_MAX_TRIES,
  PB_FIELDS,
  DEFAULT_REPORT_ROLLING_DAYS,
  MESSAGE_TYPES
} from "../../utils/constants";
import useNotification from "../../hooks/useNotification";
import useConfirm from "../../hooks/useConfirm";
import useTerritoryManagement from "../../hooks/useTerritoryManagement";
import useMapManagement from "../../hooks/useMapManagement";
import { saveListFocus } from "../../hooks/useScrollPersistence";
import useUpdateOnScreenChange from "../../hooks/useUpdateOnScreenChange";
import useCongregationManagement from "../../hooks/useCongManagement";
import useUIState from "../../hooks/useUIManagement";
import useRealtimeSubscription from "../../hooks/useRealtime";
import usePublisherRoleEnabled from "../../hooks/usePublisherRoleEnabled";
import useMyLinks from "../../hooks/useMyLinks";
import useMessageInbox, { type InboxThread } from "../../hooks/useMessageInbox";
import { useModalManagement } from "../../hooks/useModalManagement";
import useAdminData, { type AccountKind } from "../../hooks/useAdminData";
import { ANALYTICS_EVENTS, trackEvent } from "../../utils/analytics";
import useLaunchDarklyContext from "../../hooks/useLaunchDarklyContext";
import {
  ANONYMOUS_CONTEXT,
  type CongregationAccess
} from "../../lib/launchdarkly";
import useAnalyticsIdentity from "../../hooks/useAnalyticsIdentity";

import TerritoryListing from "../../components/navigation/territorylist";
import UserListing from "../../components/navigation/userlist";
import MessageInbox from "../../components/navigation/messageinbox";
import Loader from "../../components/statics/loader";
import SuspenseComponent from "../../components/utils/suspense";
import CongListing from "../../components/navigation/conglist";
import { ReleaseNotifier } from "../../components/statics/releasenotifier";
import LanguageSelector from "../../i18n/LanguageSelector";
import { LanguageContext } from "../../i18n/LanguageContext";
import { getList, getUser, requestPasswordReset } from "../../utils/pocketbase";
import signOut from "../../utils/signOut";
import useOnSSEReconnect from "../../hooks/useOnSSEReconnect";
import useOnTabFocus from "../../hooks/useOnTabFocus";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import AdminNavbar from "./components/adminnavbar";
import { AppSidebar } from "./components/appsidebar";
import BackToTopButton from "../../components/navigation/backtotop";
import { useSmartSync, SmartSyncProvider } from "../../hooks/useSmartSync";
import { useIsMobile } from "../../hooks/use-mobile";
import type { AssistantView } from "../../hooks/useAssistant";
import type { CongregationSettings } from "../../utils/assistantActions";
import { AnimatePresence } from "motion/react";
// Small and shown at once, so not lazy; the chat inside it is.
import AssistantDock, {
  preloadAssistantChat
} from "../../components/common/assistant-dock";

const TerritoryContent = SuspenseComponent(
  lazy(() => import("./components/territorycontent"))
);

const UnauthorizedPage = SuspenseComponent(
  lazy(() => import("../../components/statics/unauth"))
);
const MyLinksPanel = SuspenseComponent(
  lazy(() => import("../../components/common/my-links-panel"))
);
const PublisherDashboard = SuspenseComponent(
  lazy(() => import("../publisher/index"))
);
const UpdateUser = lazy(() => import("../../components/modal/updateuser"));
const UpdateMapMessages = lazy(
  () => import("../../components/modal/mapmessages")
);
const AssistantModal = lazy(() => import("../../components/modal/assistant"));

const PUBLISHER_VIEW_KEY = "publisherView";

const UpdateCongregationSettings = lazy(
  () => import("../../components/modal/congsettings")
);
const UpdateCongregationOptions = lazy(
  () => import("../../components/modal/congoptions")
);
const NewTerritoryCode = lazy(
  () => import("../../components/modal/newterritorycd")
);
const NewMap = lazy(() => import("../../components/modal/newmap"));
const InviteUser = lazy(() => import("../../components/modal/inviteuser"));
const GetProfile = lazy(() => import("../../components/modal/profile"));
const GetAssignments = lazy(() => import("../../components/modal/assignments"));
const ChangeTerritoryDetails = lazy(
  () => import("../../components/modal/changeterritorydetails")
);
const QuickLinkModal = lazy(
  () => import("../../components/modal/getquicklink")
);
const ChangeTerritoryMapSequence = lazy(
  () => import("../../components/modal/territorymapsequence")
);
const ConfigureTerritoryCoordinates = lazy(
  () => import("../../components/modal/changeterritorycoordinates")
);

function Admin({ user }: adminProps) {
  const { t, i18n } = useTranslation();
  const { notifyError, notifyWarning } = useNotification();
  const { confirm } = useConfirm();
  const userId = user?.id as string;
  const userName = user?.name as string;
  const userEmail = user?.email as string;

  const {
    processingMap,
    setSortedAddressList,
    displayAddressList,
    sortMode,
    handleSortModeChange,
    isLoadingLocation,
    accordionKeys,
    setAccordionKeys,
    mapViews,
    setMapViews,
    isMapView,
    setIsMapView,
    deleteMap,
    addFloorToMap,
    resetMap,
    processMapRecord,
    setupMaps,
    handleAddressTerritorySelect: mapHandleAddressTerritorySelect
  } = useMapManagement();

  const {
    congregationName,
    setCongregationName,
    congregationUsers,
    setCongregationUsers,
    showCongregationListing,
    showUserListing,
    isShowingUserListing,
    toggleCongregationListing,
    toggleUserListing,
    getUsers,
    reloadUsers,
    userAccessLevel,
    setUserAccessLevel,
    defaultExpiryHours,
    setDefaultExpiryHours,
    policy,
    setPolicy,
    userCongregationAccesses,
    setUserCongregationAccesses,
    congregationCode,
    setCongregationCode,
    congregationCodeCache,
    setCongregationCodeCache,
    congregationAccess,
    handleCongregationSelect,
    generateReport
  } = useCongregationManagement({ userId });

  const [memberships, setMemberships] = useState<CongregationAccess[]>([]);
  const ldClient = useLDClient();
  // Targeted per congregation; without the LaunchDarkly provider useFlags()
  // returns {} and the assistant stays hidden.
  const { enableAdminAssistant } = useFlags();
  const isPublisherRoleEnabled = usePublisherRoleEnabled();
  const isMobile = useIsMobile();
  // Docked beside the page on desktop; a drawer on phones.
  const [assistantOpen, setAssistantOpen] = useState(false);
  // The map at the top of the list, so the assistant knows what is open.
  // Kept in a ref while the dock is closed, so scrolling does not re-render
  // the page for nothing.
  const mapInViewRef = useRef("");
  const [mapInView, setMapInView] = useState("");
  useAnalyticsIdentity(userCongregationAccesses, congregationCode);
  // Fetched here once: the sidebar counts them and the panel lists them.
  const myLinks = useMyLinks();
  useLaunchDarklyContext(memberships, congregationCode, myLinks.groups);
  const inbox = useMessageInbox(
    congregationCode,
    userAccessLevel === USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE
  );
  const [showInbox, setShowInbox] = useState(false);
  const [account, setAccount] = useState<AccountKind>("loading");
  // A staff account looking at the links given to it, in place of a territory.
  // Kept for the tab so coming back from a map lands on the links again, and
  // under the account's id so the next account to sign in here starts afresh.
  const [showPublisherView, setShowPublisherView] = useState(
    () => sessionStorage.getItem(PUBLISHER_VIEW_KEY) === getUser("id")
  );
  const togglePublisherView = (show: boolean) => {
    if (show)
      sessionStorage.setItem(PUBLISHER_VIEW_KEY, getUser("id") as string);
    else sessionStorage.removeItem(PUBLISHER_VIEW_KEY);
    setShowPublisherView(show);
  };

  const {
    selectedTerritory,
    setSelectedTerritoryId,
    territories,
    setTerritories,
    showTerritoryListing,
    toggleTerritoryListing,
    handleTerritorySelect,
    deleteTerritory,
    resetTerritory,
    processCongregationTerritories,
    congregationTerritoryList,
    isProcessingTerritory,
    territoryCodeCache,
    setTerritoryCodeCache,
    clearTerritorySelection,
    updateTerritoryCode,
    updateTerritoryName
  } = useTerritoryManagement();

  // The admin shell stays on one address, so its own views count as screens.
  // Each is kept in storage, so a reload reopens the view chosen.
  useUpdateOnScreenChange(
    `${showPublisherView}|${territoryCodeCache}|${isMapView}`
  );

  const {
    showBkTopButton,
    setShowBkTopButton,
    showChangeAddressTerritory,
    showLanguageSelector,
    values,
    setValues,
    isAssignmentLoading,
    setIsAssignmentLoading,
    toggleAddressTerritoryListing,
    toggleLanguageSelector
  } = useUIState();

  const { showModal } = useModalManagement();
  const { currentLanguage, changeLanguage, languageOptions } =
    use(LanguageContext);

  const {
    fetchData,
    loadAllCongregationData,
    checkForMaps,
    isLoading,
    hasAnyMaps,
    setHasAnyMaps
  } = useAdminData({
    userId,
    setAccount,
    congregationCodeCache,
    congregationAccessRef: congregationAccess,
    setUserCongregationAccesses,
    setMemberships,
    setCongregationCode,
    setCongregationCodeCache,
    setCongregationName,
    setDefaultExpiryHours,
    setPolicy,
    setTerritories,
    setSelectedTerritoryId,
    setTerritoryCodeCache,
    setUserAccessLevel,
    notifyError,
    notifyWarning,
    processCongregationTerritories,
    territoryCodeCache,
    userEmail,
    t
  });

  const logoutUser = async () => {
    sessionStorage.removeItem(PUBLISHER_VIEW_KEY);
    await signOut();
    // So the next account on this device doesn't inherit these flags.
    void ldClient?.identify(ANONYMOUS_CONTEXT);
  };

  // Tracks which territory ID had setupMaps fired directly in the event handler,
  // so the subsequent useEffect can skip the duplicate call and avoid re-fetching.
  const setupMapsFiredForRef = useRef<string>("");
  const isScrollingToTopRef = useRef(false);

  // Calls setupMaps immediately inside the user-gesture event handler so Safari
  // doesn't defer the fetch until after the sheet-close CSS animation finishes.
  const selectTerritory = (id: string) => {
    setupMapsFiredForRef.current = id;
    void setupMaps(id);
    handleTerritorySelect(id);
  };

  const handleTerritorySelectWithSetup = (
    id: string | null,
    _: React.SyntheticEvent<unknown>
  ) => {
    if (!id) return;
    togglePublisherView(false);
    selectTerritory(id);
  };

  // What the admin has open, for the assistant: the territory, and the map
  // at the top of the list (not in map view, which shows no list).
  const viewOf = (mapId: string): AssistantView | undefined => {
    if (!selectedTerritory.id || !selectedTerritory.code) return undefined;
    const topMap = isMapView
      ? undefined
      : displayAddressList.find((map) => map.id === mapId);
    return {
      territoryId: selectedTerritory.id,
      territoryCode: selectedTerritory.code,
      territoryName: selectedTerritory.name,
      mapId: topMap?.id,
      mapName: topMap?.name
    };
  };

  const handleMapInView = (mapId: string) => {
    mapInViewRef.current = mapId;
    if (assistantOpen) setMapInView(mapId);
  };

  // The docked panel opens and closes, about the map in view right then.
  const toggleAssistantDock = () => {
    setMapInView(mapInViewRef.current);
    setAssistantOpen((open) => !open);
  };

  const handleOpenAssistant = () => {
    if (!isMobile) {
      toggleAssistantDock();
      return;
    }
    showModal(AssistantModal, {
      congregation: congregationCode,
      role: userAccessLevel,
      origin: policy.origin,
      view: viewOf(mapInViewRef.current),
      onSelectTerritory: selectTerritory,
      onSettingsChange: handleAssistantSettings
    });
  };

  // With the docked panel: the chat loads while the page is idle, so the panel
  // opens straight onto it, and Ctrl or Cmd + Shift + U opens and closes it.
  useEffect(() => {
    if (enableAdminAssistant !== true || isMobile) return;
    const preload = window.setTimeout(preloadAssistantChat, 2000);
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === "u"
      ) {
        event.preventDefault();
        toggleAssistantDock();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(preload);
      window.removeEventListener("keydown", onKey);
    };
  }, [enableAdminAssistant, isMobile]);

  const handleUserSelect = async (userKey: string | null) => {
    if (!userKey) return;
    const details = congregationUsers.get(userKey);
    if (!details) return;
    const updatedRole = await showModal(UpdateUser, {
      uid: userKey,
      congregation: congregationCode,
      footerSaveAcl: userAccessLevel,
      name: details.name,
      role: details.role,
      userId: details.userId,
      email: details.email,
      pending: details.pending
    });
    // An invitation sent again has new days left.
    if (details.pending) void reloadUsers();

    setCongregationUsers((existingUsers) => {
      if (updatedRole === USER_ACCESS_LEVELS.NO_ACCESS.CODE) {
        existingUsers.delete(userKey);
        return new Map<string, userDetails>(existingUsers);
      }
      return new Map<string, userDetails>(
        existingUsers.set(userKey, { ...details, role: updatedRole as string })
      );
    });
  };

  const handleLanguageSelect = (lang: string) => {
    changeLanguage(lang);
    trackEvent(ANALYTICS_EVENTS.LANGUAGE_CHANGED, { language: lang });
    toggleLanguageSelector();
  };

  const getAssignments = async (code: string, uid: string) => {
    setIsAssignmentLoading(true);
    try {
      const assignments = await getList("assignments", {
        filter: `user="${uid}"`,
        sort: "created",
        expand: "map,assignees",
        fields: PB_FIELDS.ASSIGNMENTS,
        requestKey: `get-usr-assignments-${uid}`
      });

      if (assignments.length === 0) {
        notifyWarning(
          t("assignments.noAssignmentsFound", "No assignments found.")
        );
        return;
      }

      const linkListing = new Array<LinkSession>();
      assignments.forEach((link) => {
        linkListing.push(new LinkSession(link, link.id));
      });
      showModal(GetAssignments, {
        assignments: linkListing,
        congregation: code
      });
    } finally {
      setIsAssignmentLoading(false);
    }
  };

  const handleGenerateTerritoryMap = () => {
    showModal(QuickLinkModal, { territoryId: selectedTerritory.id });
  };

  const handleAddressTerritorySelect = async (
    newTerritoryId: string | null
  ) => {
    await mapHandleAddressTerritorySelect(
      newTerritoryId,
      values as valuesDetails,
      selectedTerritory.id,
      territories,
      toggleAddressTerritoryListing
    );
  };

  const toggleCongregation = (selectedCode: string | null) => {
    togglePublisherView(false);
    handleCongregationSelect(selectedCode);
    clearTerritorySelection();
    loadAllCongregationData(selectedCode);
  };

  const handleShowCongregationSettings = async () => {
    const result = await showModal(UpdateCongregationSettings, {
      currentName: congregationName,
      currentCongregation: congregationCode,
      currentMaxTries: policy?.maxTries || DEFAULT_CONGREGATION_MAX_TRIES,
      currentDefaultExpiryHrs: defaultExpiryHours
    });
    if (result) {
      const { name, maxTries, defaultExpiryHrs } = result as {
        name: string;
        maxTries: number;
        defaultExpiryHrs: number;
      };
      setCongregationName(name);
      document.title = name;
      setDefaultExpiryHours(defaultExpiryHrs);
      setPolicy(
        new Policy(
          userName,
          policy.options,
          maxTries,
          policy.origin,
          userAccessLevel ?? "",
          defaultExpiryHrs,
          congregationCode
        )
      );
    }
  };

  // Settings changed or put back on an assistant card, so the page uses them
  // without a reload.
  const handleAssistantSettings = ({
    max_tries,
    expiry_hours
  }: CongregationSettings) => {
    setDefaultExpiryHours(expiry_hours);
    setPolicy(
      (current) =>
        new Policy(
          current.userName,
          current.options,
          max_tries,
          current.origin,
          current.userRole,
          expiry_hours,
          current.congregation
        )
    );
  };

  const handleShowCongregationOptions = async () => {
    const updatedOptions = await showModal(UpdateCongregationOptions, {
      currentCongregation: congregationCode
    });
    if (updatedOptions && Array.isArray(updatedOptions)) {
      setPolicy(
        new Policy(
          userName,
          updatedOptions as HHOptionProps[],
          policy.maxTries,
          policy.origin,
          userAccessLevel ?? "",
          policy.defaultExpiryHours,
          congregationCode
        )
      );
    }
  };

  const handleManageUsers = async () => {
    await getUsers();
  };

  const handleInviteUser = async () => {
    const invited = await showModal(InviteUser, {
      uid: userId,
      congregation: congregationCode,
      footerSaveAcl: userAccessLevel
    });
    // Invited from People, the newcomer joins the list behind the dialog.
    if (invited && showUserListing) void reloadUsers();
  };

  const handleGenerateReport = async () => {
    const confirmed = await confirm({
      title: t("congregation.generateReport", "Generate Report"),
      message: t(
        "congregation.generateReportConfirm",
        "An activity report for the past {{days}} days will be generated and sent to you via email.",
        { days: DEFAULT_REPORT_ROLLING_DAYS }
      ),
      confirmText: t("common.proceed", "Proceed"),
      variant: "primary",
      focusConfirm: true
    });
    if (confirmed) await generateReport();
  };

  const handleShowProfile = () => {
    showModal(GetProfile, {
      user: getUser(),
      notifications: isPublisherRoleEnabled || myLinks.links.length > 0
    });
  };

  const handleShowMyLinks = () => togglePublisherView(!showPublisherView);

  const handleShowInbox = () => {
    setShowInbox(true);
    void inbox.refresh();
  };

  const handleOpenThread = (thread: InboxThread) => {
    trackEvent(ANALYTICS_EVENTS.MESSAGES_OPENED, { role: MESSAGE_TYPES.ADMIN });
    showModal(UpdateMapMessages, {
      name: resolveLocalized(thread.map_name, i18n.language),
      mapId: thread.map,
      policy,
      messageType: MESSAGE_TYPES.ADMIN
    });
  };

  const handleShowAssignments = () => {
    getAssignments(congregationCode, getUser("id") as string);
  };

  const handlePasswordReset = async () => {
    await requestPasswordReset();
    notifyWarning(
      t("auth.passwordResetConfirmation", "Password reset email sent.")
    );
  };

  const boundariesExcept = (territoryId?: string) =>
    [...territories.values()]
      .filter(
        (territory) =>
          territory.id !== territoryId &&
          (territory.coordinates?.length ?? 0) >= 3
      )
      .map((territory) => territory.coordinates ?? []);

  const handleCreateTerritory = () => {
    showModal(NewTerritoryCode, {
      footerSaveAcl: userAccessLevel,
      congregation: congregationCode,
      origin: policy.origin,
      neighbours: boundariesExcept()
    });
  };

  const handleChangeDetails = async () => {
    const result = await showModal(ChangeTerritoryDetails, {
      footerSaveAcl: userAccessLevel,
      congregation: congregationCode,
      territoryCode: selectedTerritory.code,
      territoryId: selectedTerritory.id,
      name: selectedTerritory.name,
      onDelete: handleDeleteTerritory
    });
    if (result) {
      const { code, name } = result as { code: string; name: string };
      updateTerritoryCode(selectedTerritory.id, code);
      updateTerritoryName(selectedTerritory.id, name);
    }
  };

  const handleChangeSequence = () => {
    showModal(ChangeTerritoryMapSequence, {
      footerSaveAcl: userAccessLevel,
      territoryId: selectedTerritory.id
    });
  };

  const handleChangeLocation = async () => {
    const selectedTerritoryData = territories.get(selectedTerritory.id);
    const result = await showModal(ConfigureTerritoryCoordinates, {
      territoryId: selectedTerritory.id,
      territoryName: selectedTerritory.name,
      coordinates: selectedTerritoryData?.coordinates || [],
      neighbours: boundariesExcept(selectedTerritory.id),
      origin: policy.origin,
      footerSaveAcl: userAccessLevel
    });

    // Only refresh if coordinates were actually saved (not cancelled)
    if (result !== undefined) {
      setTerritories((prev) => {
        const updated = new Map(prev);
        const territory = updated.get(selectedTerritory.id);
        if (territory) {
          updated.set(selectedTerritory.id, {
            ...territory,
            coordinates: result as TerritoryPolygonCoordinate
          });
        }
        return updated;
      });
    }
  };

  const handleDeleteTerritory = async () => {
    const confirmDelete = await confirm({
      title: t("common.confirmDelete", "Confirm Delete"),
      message: t(
        "territory.deleteWarning",
        'Territory "{{code}}" and all its maps and assignments will be permanently deleted.\nYou cannot undo this.',
        { code: selectedTerritory.code }
      ),
      confirmText: t("common.delete", "Delete"),
      variant: "danger"
    });

    if (confirmDelete) {
      deleteTerritory();
    }
    return confirmDelete;
  };

  const handleResetTerritory = async () => {
    const confirmReset = await confirm({
      title: t("common.confirmReset", "Confirm Reset"),
      message: t(
        "territory.resetWarning",
        'All address statuses in territory "{{code}}" will be reset to their default state.\nYou cannot undo this.',
        { code: selectedTerritory.code }
      ),
      confirmText: t("common.reset", "Reset"),
      variant: "warning"
    });

    if (confirmReset) {
      resetTerritory();
    }
  };

  const handleCreateMap = () => {
    showModal(NewMap, {
      footerSaveAcl: userAccessLevel,
      congregation: congregationCode,
      territoryCode: selectedTerritory.id,
      defaultType: policy.defaultType,
      origin: policy.origin
    });
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- intentionally run on mount only
  }, []);

  const BACK_TO_TOP_THRESHOLD = 300;

  useEffect(() => {
    isScrollingToTopRef.current = false;
    setShowBkTopButton(false);
    if (!selectedTerritory.id) return;

    let container: Element | null = null;
    let mutObs: MutationObserver | undefined;

    const handleContainerScroll = () => {
      if (!container) return;
      const scrollTop = container.scrollTop;
      if (isScrollingToTopRef.current) {
        if (scrollTop <= BACK_TO_TOP_THRESHOLD)
          isScrollingToTopRef.current = false;
        return;
      }
      setShowBkTopButton(scrollTop > BACK_TO_TOP_THRESHOLD);
    };

    const attachScroll = (nextContainer: Element) => {
      container = nextContainer;
      container.addEventListener("scroll", handleContainerScroll, {
        passive: true
      });
    };

    // Container may already exist (cached lazy chunk / territory re-select)
    const existing = document.querySelector(".virtual-map-container");
    if (existing) {
      attachScroll(existing);
    } else {
      // Container not yet in DOM (lazy chunk loading) — observe until it appears
      mutObs = new MutationObserver(() => {
        const nextContainer = document.querySelector(".virtual-map-container");
        if (!nextContainer) return;
        mutObs?.disconnect();
        attachScroll(nextContainer);
      });
      mutObs.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      mutObs?.disconnect();
      container?.removeEventListener("scroll", handleContainerScroll);
    };
    // The list remounts when the view switches to the map or to My Maps and
    // back, so the listener has to move to the new one.
  }, [selectedTerritory.id, isMapView, showPublisherView, setShowBkTopButton]);

  const checkMapsOnRealtimeUpdate = () => {
    checkForMaps(congregationCode);
  };

  // The publisher page follows nothing that would show a role being given.
  useOnTabFocus(() => {
    if (account === "publisher") fetchData();
  });

  useOnSSEReconnect(() => {
    if (selectedTerritory.id) {
      void setupMaps(selectedTerritory.id);
    } else {
      fetchData();
    }
  });

  useRealtimeSubscription(
    "territories",
    (data) => {
      const territoryData = data.record;
      setTerritories((prev) => {
        if (data.action === "delete") {
          if (!prev.has(territoryData.id)) return prev; // bail out — already gone
          const updated = new Map(prev);
          updated.delete(territoryData.id);
          return updated;
        }
        const updated = new Map(prev);
        updated.set(territoryData.id, {
          id: territoryData.id,
          code: territoryData.code,
          name: territoryData.description,
          aggregates: territoryData.progress,
          coordinates: territoryData.coordinates
        });
        return new Map(
          sortByCode(Array.from(updated.values())).map((v) => [v.id, v])
        );
      });
    },
    {
      filter: `congregation="${congregationCode}"`,
      fields: PB_FIELDS.TERRITORIES
    },
    [congregationCode],
    !!congregationCode
  );

  useEffect(() => {
    if (!selectedTerritory.id) return;
    // Skip if setupMaps was already fired in the gesture handler for this ID
    if (setupMapsFiredForRef.current === selectedTerritory.id) {
      setupMapsFiredForRef.current = "";
    } else {
      setupMaps(selectedTerritory.id);
    }
    return () => {
      setSortedAddressList([]);
    };
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- runs only when the selected territory changes
  }, [selectedTerritory.id]);

  useRealtimeSubscription(
    "maps",
    (data) => {
      const mapId = data.record.id;
      const dataAction = data.action;
      setSortedAddressList((prevList) => {
        let updatedList: addressDetails[];
        if (dataAction === "update") {
          updatedList = prevList.map((map) =>
            map.id === mapId ? processMapRecord(data.record) : map
          );
        } else if (dataAction === "create") {
          updatedList = [...prevList, processMapRecord(data.record)];
        } else if (dataAction === "delete") {
          updatedList = prevList.filter((address) => address.id !== mapId);
        } else {
          return prevList;
        }
        return [...updatedList].sort((a, b) => a.sequence - b.sequence);
      });
      if (dataAction === "create") {
        setAccordionKeys((prev) => [...prev, mapId]);
        setHasAnyMaps(true); // map was just created, no need to query
      } else if (dataAction === "delete") {
        checkMapsOnRealtimeUpdate(); // recheck — may have deleted the last map
      }
    },
    {
      filter: `territory="${selectedTerritory.id}"`,
      fields: PB_FIELDS.MAPS
    },
    [selectedTerritory.id],
    !!selectedTerritory.id
  );

  const smartSync = useSmartSync(
    policy.congregation ? { congregationId: policy.congregation } : undefined
  );
  const { displayPendingCount } = smartSync;

  if (account === "unauthorised") {
    return <UnauthorizedPage handleClick={logoutUser} />;
  }
  if (account === "publisher") {
    return (
      <PublisherDashboard
        userName={userName}
        onLogout={logoutUser}
        myLinks={myLinks}
      />
    );
  }
  if (account === "loading") {
    return <Loader />;
  }
  const isReadonly = userAccessLevel === USER_ACCESS_LEVELS.READ_ONLY.CODE;

  return (
    <SidebarProvider>
      <ReleaseNotifier />
      <TerritoryListing
        showListing={showTerritoryListing}
        territories={congregationTerritoryList}
        selectedTerritory={selectedTerritory.code}
        selectedTerritoryId={selectedTerritory.id}
        hideFunction={toggleTerritoryListing}
        handleSelect={handleTerritorySelectWithSetup}
        congregationCode={congregationCode}
      />
      <TerritoryListing
        showListing={showChangeAddressTerritory}
        territories={congregationTerritoryList}
        selectedTerritory={selectedTerritory.code}
        selectedTerritoryId={selectedTerritory.id}
        hideFunction={toggleAddressTerritoryListing}
        handleSelect={handleAddressTerritorySelect}
        hideSelectedTerritory={true}
        congregationCode={congregationCode}
      />
      <UserListing
        showListing={showUserListing}
        users={Array.from(congregationUsers.values())}
        hideFunction={toggleUserListing}
        handleSelect={handleUserSelect}
        people={
          isPublisherRoleEnabled
            ? { congregation: congregationCode, onInvite: handleInviteUser }
            : undefined
        }
      />
      <MessageInbox
        open={showInbox}
        onClose={() => setShowInbox(false)}
        threads={inbox.threads}
        onOpenThread={handleOpenThread}
      />
      <CongListing
        showListing={showCongregationListing}
        congregations={userCongregationAccesses}
        currentCongCode={congregationCode}
        hideFunction={toggleCongregationListing}
        handleSelect={toggleCongregation}
      />
      <LanguageSelector
        showListing={showLanguageSelector}
        hideFunction={toggleLanguageSelector}
        handleSelect={handleLanguageSelect}
        currentLanguage={currentLanguage}
        languageOptions={languageOptions}
      />
      <AppSidebar
        congregationName={congregationName}
        userName={userName}
        userEmail={userEmail}
        userCongregationAccesses={userCongregationAccesses}
        congregationTerritoryList={congregationTerritoryList}
        selectedTerritory={selectedTerritory}
        territories={territories}
        policy={policy}
        userAccessLevel={userAccessLevel}
        isProcessingTerritory={isProcessingTerritory}
        isShowingUserListing={isShowingUserListing}
        pendingCount={displayPendingCount}
        onToggleCongregationListing={toggleCongregationListing}
        onToggleTerritoryListing={
          // From the links, the territory row goes back to its territory.
          showPublisherView && selectedTerritory.code
            ? () => togglePublisherView(false)
            : toggleTerritoryListing
        }
        onToggleLanguageSelector={toggleLanguageSelector}
        onCreateTerritory={handleCreateTerritory}
        onTerritoryActions={{
          onCreateNew: handleCreateTerritory,
          onChangeDetails: handleChangeDetails,
          onChangeLocation: handleChangeLocation,
          onChangeSequence: handleChangeSequence,
          onReset: handleResetTerritory
        }}
        peopleMenu={isPublisherRoleEnabled}
        onCongregationActions={{
          onShowSettings: handleShowCongregationSettings,
          onShowOptions: handleShowCongregationOptions,
          onManageUsers: handleManageUsers,
          onInviteUser: handleInviteUser,
          onGenerateReport: handleGenerateReport
        }}
        onAccountActions={{
          onShowProfile: handleShowProfile,
          onShowMyLinks: handleShowMyLinks,
          onShowAssignments: handleShowAssignments,
          onPasswordReset: handlePasswordReset,
          onLogout: logoutUser
        }}
        assistantOpen={assistantOpen && !isMobile}
        showMyLinks={isPublisherRoleEnabled || myLinks.links.length > 0}
        isShowingMyLinks={showPublisherView}
        myLinksCount={myLinks.links.length}
        onShowMessages={handleShowInbox}
        messagesCount={inbox.threads.length}
        onOpenAssistant={
          enableAdminAssistant === true ? handleOpenAssistant : undefined
        }
      />
      <SidebarInset className="h-dvh min-w-0">
        {isLoading ? (
          <Loader />
        ) : showPublisherView ? (
          <>
            <AdminNavbar
              congregationName={congregationName}
              title={t("myLinks.title", "My Maps")}
              pendingCount={displayPendingCount}
              hasLinks={myLinks.links.length > 0}
            />
            <MyLinksPanel myLinks={myLinks} />
          </>
        ) : (
          <>
            <AdminNavbar
              congregationName={congregationName}
              territoryName={selectedTerritory.name}
              onSwitchTerritory={toggleTerritoryListing}
              pendingCount={displayPendingCount}
              hasLinks={myLinks.links.length > 0}
            />
            <SmartSyncProvider value={smartSync}>
              <TerritoryContent
                selectedTerritory={selectedTerritory}
                userName={userName}
                isMapView={isMapView}
                isAssignmentLoading={isAssignmentLoading}
                onToggleMapView={() => setIsMapView(!isMapView)}
                onOpenMap={(mapId) => {
                  saveListFocus(selectedTerritory.id, mapId);
                  setIsMapView(false);
                }}
                onGenerateLink={handleGenerateTerritoryMap}
                sortedAddressList={displayAddressList}
                sortMode={sortMode}
                onSortModeChange={handleSortModeChange}
                isLoadingLocation={isLoadingLocation}
                accordionKeys={accordionKeys}
                setAccordionKeys={setAccordionKeys}
                mapViews={mapViews}
                setMapViews={setMapViews}
                policy={policy}
                values={values}
                setValues={setValues}
                userAccessLevel={userAccessLevel}
                isReadonly={isReadonly}
                deleteMap={deleteMap}
                addFloorToMap={addFloorToMap}
                resetMap={resetMap}
                processingMap={processingMap}
                toggleAddressTerritoryListing={toggleAddressTerritoryListing}
                congregationOptions={policy.options}
                territories={territories}
                onCreateOptions={handleShowCongregationOptions}
                onCreateTerritory={handleCreateTerritory}
                hasAnyMaps={hasAnyMaps}
                onCreateMap={handleCreateMap}
                onMapInView={handleMapInView}
              />
              <BackToTopButton
                showButton={showBkTopButton && !isMapView}
                onScrollToTop={() => {
                  isScrollingToTopRef.current = true;
                  setShowBkTopButton(false);
                  document
                    .querySelector(".virtual-map-container")
                    ?.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </SmartSyncProvider>
          </>
        )}
      </SidebarInset>
      <AnimatePresence>
        {assistantOpen && !isMobile && enableAdminAssistant === true && (
          <AssistantDock
            key={congregationCode}
            congregation={congregationCode}
            role={userAccessLevel}
            origin={policy.origin}
            view={viewOf(mapInView)}
            onSelectTerritory={selectTerritory}
            onSettingsChange={handleAssistantSettings}
            onClose={() => setAssistantOpen(false)}
          />
        )}
      </AnimatePresence>
    </SidebarProvider>
  );
}

export default Admin;
