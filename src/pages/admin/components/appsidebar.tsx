import * as React from "react";
import * as m from "motion/react-m";
import { stagger, useAnimate } from "motion/react";
import { duration, fadeSlideDown, staggerContainer } from "@/lib/motion";
import {
  ArrowUpDown,
  BarChart3,
  ChevronDown,
  ClipboardList,
  Link2,
  FilePlus,
  Home,
  KeyRound,
  LogOut,
  Map,
  MapPin,
  MessageSquare,
  Pentagon,
  Plus,
  RotateCcw,
  Settings,
  SquarePen,
  SquarePlus,
  Trash2,
  User,
  UserPlus,
  Users
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar
} from "@/components/ui/sidebar";
import { AssistantIcon } from "@/components/common/assistant-icon";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import NavBarBranding from "../../../components/navigation/branding";
import AggregationBadge from "../../../components/navigation/aggrbadge";
import ComponentAuthorizer from "../../../components/navigation/authorizer";
import ThemeToggle from "../../../components/navigation/themetoggle";
import ReleaseHistoryBtn from "../../../components/navigation/releasehistorybtn";
import LanguageBtn from "../../../components/navigation/languagebtn";
import PendingBadge from "../../../components/navigation/pendingbadge";
import { USER_ACCESS_LEVELS } from "../../../utils/constants";
import { territoryDetails } from "../../../utils/interface";
import { Policy } from "../../../utils/policies";
import useInstall from "../../../hooks/useInstall";

// How the assistant's shortcut reads on this keyboard.
const ASSISTANT_SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent)
  ? "⌘⇧U"
  : "Ctrl+Shift+U";

function runSectionStagger(
  open: boolean,
  scope: ReturnType<typeof useAnimate>[0],
  animate: ReturnType<typeof useAnimate>[1],
  axis: "x" | "y"
) {
  if (!open || !scope.current) return;
  const from = axis === "x" ? { x: [-4, 0] } : { y: [8, 0] };
  void animate(
    "li",
    { opacity: [0, 1], ...from },
    { delay: stagger(0.04), duration: duration.fast, ease: "easeOut" }
  );
}

// How long the sidebar follows a section that is unfolding: the height
// animation (--motion-base, 250ms) with room to spare.
const REVEAL_MS = 450;

// Open/close + persisted state + entrance stagger for a sidebar Collapsible section.
// persistKey stores/reads its own open state in localStorage; omit it for
// sections (like Account) that shouldn't remember their state across reloads.
function useCollapsibleSection(
  axis: "x" | "y",
  options: { persistKey?: string; defaultOpen?: boolean } = {}
) {
  const { persistKey, defaultOpen = false } = options;
  const [open, setOpenState] = React.useState(() => {
    if (!persistKey) return defaultOpen;
    try {
      const stored = localStorage.getItem(persistKey);
      return stored === null ? defaultOpen : stored === "true";
    } catch {
      return defaultOpen;
    }
  });
  const [scope, animate] = useAnimate();

  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (persistKey) {
      try {
        localStorage.setItem(persistKey, String(next));
      } catch {}
    }
  };

  React.useEffect(() => {
    runSectionStagger(open, scope, animate, axis);
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- only re-run when section opens
  }, [open]);

  // A section that opens near the bottom grows below what the sidebar shows,
  // so the sidebar follows it down while it unfolds. The panel is looked up on
  // every frame because it may not be on the page yet when this starts, and
  // its height is still growing. Only when opened by hand: a section
  // remembered as open must not move the sidebar on first paint.
  const wasOpen = React.useRef(open);
  React.useEffect(() => {
    const opened = open && !wasOpen.current;
    wasOpen.current = open;
    if (!opened) return;
    const until = performance.now() + REVEAL_MS;
    let frame = 0;
    const follow = () => {
      (scope.current as HTMLElement | null)
        ?.closest('[data-slot="collapsible-content"]')
        ?.scrollIntoView({ block: "nearest" });
      if (performance.now() < until) frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- only re-run when section opens
  }, [open]);

  return { open, setOpen, scope };
}

interface AppSidebarProps {
  congregationName: string;
  userName?: string;
  userEmail?: string;
  userCongregationAccesses: Array<{
    code: string;
    access: string;
    name: string;
  }>;
  congregationTerritoryList: Array<{ code: string; name: string }>;
  selectedTerritory: {
    id: string;
    code: string | undefined;
    name: string | undefined;
  };
  territories: Map<string, territoryDetails>;
  policy: Policy;
  userAccessLevel: string | undefined;
  isProcessingTerritory: boolean;
  isShowingUserListing: boolean;
  onToggleCongregationListing: () => void;
  onToggleTerritoryListing: () => void;
  onToggleLanguageSelector: () => void;
  onCreateTerritory: () => void;
  onTerritoryActions: {
    onCreateNew: () => void;
    onChangeDetails: () => Promise<void>;
    onChangeLocation: () => void;
    onChangeSequence: () => void;
    onDelete: () => void;
    onReset: () => void;
  };
  onCongregationActions: {
    onShowSettings: () => void;
    onShowOptions: () => void;
    onManageUsers: () => void;
    onInviteUser: () => void;
    onGenerateReport: () => void;
  };
  onAccountActions: {
    onShowProfile: () => void;
    onShowMyLinks: () => void;
    onShowAssignments: () => void;
    onPasswordReset: () => void;
    onLogout: () => void;
  };
  pendingCount?: number;
  // Where the publisher role is switched on, Manage Members and Invite Member are
  // one People item; inviting is done from its list.
  peopleMenu?: boolean;
  // Off where the publisher role is switched off and the account holds no links.
  showMyLinks?: boolean;
  isShowingMyLinks: boolean;
  myLinksCount: number;
  // Administrators only: maps with messages nobody has read yet.
  onShowMessages: () => void;
  messagesCount: number;
  // Present only when the assistant is enabled for the congregation.
  onOpenAssistant?: () => void;
  // The docked assistant is open, so its button shows as pressed.
  assistantOpen?: boolean;
}

export function AppSidebar({
  congregationName,
  userName,
  userEmail,
  userCongregationAccesses,
  congregationTerritoryList,
  selectedTerritory,
  territories,
  policy,
  userAccessLevel,
  isProcessingTerritory,
  isShowingUserListing,
  pendingCount = 0,
  onToggleCongregationListing,
  onToggleTerritoryListing,
  onToggleLanguageSelector,
  onCreateTerritory,
  onTerritoryActions,
  onCongregationActions,
  peopleMenu = false,
  showMyLinks = true,
  isShowingMyLinks,
  myLinksCount,
  onShowMessages,
  messagesCount,
  onAccountActions,
  onOpenAssistant,
  assistantOpen = false
}: AppSidebarProps) {
  const { t } = useTranslation();
  const { way: installWay, install } = useInstall();
  const { isMobile, setOpenMobile } = useSidebar();
  const manage = useCollapsibleSection("x", {
    persistKey: "sidebar-manage-open",
    defaultOpen: true
  });
  const congregationSection = useCollapsibleSection("x", {
    persistKey: "sidebar-congregation-open"
  });
  const account = useCollapsibleSection("y");

  const userInitials = userName
    ? userName
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "?";

  const closeSidebar = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleAction = (action: () => unknown) => () => {
    closeSidebar();
    void action();
  };

  return (
    <Sidebar>
      <m.div
        className="contents"
        variants={staggerContainer(0.07, 0.1)}
        initial="hidden"
        animate="show"
      >
        <m.div variants={fadeSlideDown}>
          <SidebarHeader className="gap-2 border-b border-sidebar-border px-4 py-3">
            {congregationName ? (
              userCongregationAccesses.length > 1 ? (
                <button
                  type="button"
                  className="flex w-full min-w-0 cursor-pointer items-center gap-1 rounded-md px-1 transition-colors hover:bg-sidebar-accent"
                  onClick={onToggleCongregationListing}
                >
                  <NavBarBranding naming={congregationName} />
                  <ChevronDown className="ml-auto size-3.5 shrink-0 text-muted-foreground" />
                </button>
              ) : (
                <NavBarBranding naming={congregationName} />
              )
            ) : (
              <div
                aria-hidden="true"
                className="loading-delay flex items-center gap-2"
              >
                <Skeleton className="size-8 rounded-lg bg-sidebar-foreground/10" />
                <Skeleton className="h-4 w-32 bg-sidebar-foreground/10" />
              </div>
            )}
            {pendingCount > 0 && (
              <PendingBadge count={pendingCount} className="w-fit" />
            )}
          </SidebarHeader>
        </m.div>

        <SidebarContent>
          <m.div variants={fadeSlideDown}>
            <SidebarGroup>
              <SidebarGroupLabel>
                {t("common.workspace", "Workspace")}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {congregationTerritoryList.length > 0 && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        isActive={!!selectedTerritory.code && !isShowingMyLinks}
                        onClick={handleAction(onToggleTerritoryListing)}
                        className="gap-2"
                      >
                        <MapPin className="size-4 shrink-0 text-muted-foreground" />
                        {selectedTerritory.code ? (
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <AggregationBadge
                              aggregate={
                                territories.get(selectedTerritory.id as string)
                                  ?.aggregates || 0
                              }
                              size="sm"
                            />
                            <span className="font-medium">
                              {selectedTerritory.code}
                            </span>
                          </div>
                        ) : (
                          t("territory.selectTerritory", "Select Territory")
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}

                  {showMyLinks && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        onClick={handleAction(onAccountActions.onShowMyLinks)}
                        isActive={isShowingMyLinks}
                        aria-pressed={isShowingMyLinks}
                        className="gap-2"
                      >
                        <Link2 className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">
                          {t("myLinks.title", "My Maps")}
                        </span>
                        {myLinksCount > 0 && (
                          <span className="rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground tabular-nums">
                            {myLinksCount}
                          </span>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}

                  <ComponentAuthorizer
                    requiredPermission={
                      USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE
                    }
                    userPermission={userAccessLevel}
                  >
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        onClick={handleAction(onShowMessages)}
                        className="gap-2"
                      >
                        <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">
                          {t("messages.messages", "Messages")}
                        </span>
                        {messagesCount > 0 && (
                          <span className="rounded-full bg-(--mm-warning) px-1.5 text-xs font-medium text-black tabular-nums">
                            {messagesCount}
                          </span>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </ComponentAuthorizer>

                  {onOpenAssistant && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        onClick={handleAction(onOpenAssistant)}
                        isActive={assistantOpen}
                        aria-pressed={assistantOpen}
                        aria-keyshortcuts="Control+Shift+U Meta+Shift+U"
                        className="gap-2"
                      >
                        <AssistantIcon className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">
                          {t("assistant.title", "Mapper Assistant")}
                        </span>
                        {/* The shortcut works on desktop only (admin page). */}
                        <kbd
                          aria-hidden="true"
                          className="hidden font-sans text-xs text-muted-foreground md:inline"
                        >
                          {ASSISTANT_SHORTCUT}
                        </kbd>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}

                  {!selectedTerritory.code && policy.hasOptions() && (
                    <ComponentAuthorizer
                      requiredPermission={
                        USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE
                      }
                      userPermission={userAccessLevel}
                    >
                      <SidebarMenuItem>
                        <SidebarMenuButton
                          onClick={handleAction(onCreateTerritory)}
                          className="gap-2"
                        >
                          <Plus className="size-4 shrink-0 text-muted-foreground" />
                          {t("territory.createTerritory", "Create Territory")}
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    </ComponentAuthorizer>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </m.div>

          {/* Territory actions act on the territory on screen, so they go while
            the links are showing instead. */}
          {selectedTerritory.code &&
            policy.hasOptions() &&
            !isShowingMyLinks && (
              <ComponentAuthorizer
                requiredPermission={USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE}
                userPermission={userAccessLevel}
              >
                <m.div variants={fadeSlideDown}>
                  <SidebarGroup>
                    <SidebarGroupContent>
                      <SidebarMenu>
                        <SidebarMenuItem>
                          <Collapsible
                            className="group/collapsible"
                            open={manage.open}
                            onOpenChange={manage.setOpen}
                          >
                            <CollapsibleTrigger
                              render={
                                <SidebarMenuButton className="justify-between gap-2" />
                              }
                            >
                              <span className="flex items-center gap-2">
                                <Map className="size-4 shrink-0 text-muted-foreground" />
                                {isProcessingTerritory && (
                                  <Spinner
                                    data-icon="inline-start"
                                    aria-hidden="true"
                                  />
                                )}
                                {t("territory.territory", "Territory")}
                              </span>
                              <ChevronDown className="size-4 shrink-0 transition-transform group-data-open/collapsible:rotate-180" />
                            </CollapsibleTrigger>
                            <CollapsibleContent>
                              <div ref={manage.scope}>
                                <SidebarMenuSub>
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton
                                      render={
                                        <button
                                          type="button"
                                          onClick={handleAction(
                                            onTerritoryActions.onCreateNew
                                          )}
                                        />
                                      }
                                    >
                                      <FilePlus className="size-3.5 shrink-0 text-muted-foreground" />
                                      {t("territory.createNew", "Create New")}
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton
                                      render={
                                        <button
                                          type="button"
                                          onClick={handleAction(
                                            onTerritoryActions.onChangeDetails
                                          )}
                                        />
                                      }
                                    >
                                      <SquarePen className="size-3.5 shrink-0 text-muted-foreground" />
                                      {t(
                                        "territory.changeDetails",
                                        "Change Details"
                                      )}
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton
                                      render={
                                        <button
                                          type="button"
                                          onClick={handleAction(
                                            onTerritoryActions.onChangeLocation
                                          )}
                                        />
                                      }
                                    >
                                      <Pentagon className="size-3.5 shrink-0 text-muted-foreground" />
                                      {t(
                                        "territory.changeBoundary",
                                        "Change Boundary"
                                      )}
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton
                                      render={
                                        <button
                                          type="button"
                                          onClick={handleAction(
                                            onTerritoryActions.onChangeSequence
                                          )}
                                        />
                                      }
                                    >
                                      <ArrowUpDown className="size-3.5 shrink-0 text-muted-foreground" />
                                      {t(
                                        "territory.changeSequence",
                                        "Change Sequence"
                                      )}
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                  <Separator className="my-1" />
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton
                                      render={
                                        <button
                                          type="button"
                                          onClick={handleAction(
                                            onTerritoryActions.onReset
                                          )}
                                        />
                                      }
                                    >
                                      <RotateCcw className="size-3.5 shrink-0 text-muted-foreground" />
                                      {t(
                                        "territory.resetStatus",
                                        "Reset Status"
                                      )}
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton
                                      className="text-destructive hover:text-destructive"
                                      render={
                                        <button
                                          type="button"
                                          onClick={handleAction(
                                            onTerritoryActions.onDelete
                                          )}
                                        />
                                      }
                                    >
                                      <Trash2 className="size-3.5 shrink-0" />
                                      {t(
                                        "territory.deleteCurrent",
                                        "Delete Current"
                                      )}
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                </SidebarMenuSub>
                              </div>
                            </CollapsibleContent>
                          </Collapsible>
                        </SidebarMenuItem>
                      </SidebarMenu>
                    </SidebarGroupContent>
                  </SidebarGroup>
                </m.div>
              </ComponentAuthorizer>
            )}

          <ComponentAuthorizer
            requiredPermission={USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE}
            userPermission={userAccessLevel}
          >
            <m.div variants={fadeSlideDown}>
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <Collapsible
                        className="group/collapsible"
                        open={congregationSection.open}
                        onOpenChange={congregationSection.setOpen}
                      >
                        <CollapsibleTrigger
                          render={
                            <SidebarMenuButton className="justify-between gap-2" />
                          }
                        >
                          <span className="flex items-center gap-2">
                            <Users className="size-4 shrink-0 text-muted-foreground" />
                            {isShowingUserListing && (
                              <Spinner
                                data-icon="inline-start"
                                aria-hidden="true"
                              />
                            )}
                            {t("congregation.congregation", "Congregation")}
                          </span>
                          <ChevronDown className="size-4 shrink-0 transition-transform group-data-open/collapsible:rotate-180" />
                        </CollapsibleTrigger>
                        {pendingCount > 0 && (
                          <SidebarMenuBadge>{pendingCount}</SidebarMenuBadge>
                        )}
                        <CollapsibleContent>
                          <div ref={congregationSection.scope}>
                            <SidebarMenuSub>
                              <SidebarMenuSubItem>
                                <SidebarMenuSubButton
                                  render={
                                    <button
                                      type="button"
                                      onClick={handleAction(
                                        onCongregationActions.onShowSettings
                                      )}
                                    />
                                  }
                                >
                                  <Settings className="size-3.5 shrink-0 text-muted-foreground" />
                                  {t("congregation.settings", "Settings")}
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                              <SidebarMenuSubItem>
                                <SidebarMenuSubButton
                                  render={
                                    <button
                                      type="button"
                                      onClick={handleAction(
                                        onCongregationActions.onShowOptions
                                      )}
                                    />
                                  }
                                >
                                  <Home className="size-3.5 shrink-0 text-muted-foreground" />
                                  {t(
                                    "congregation.householdOptions",
                                    "Household Options"
                                  )}
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                              <SidebarMenuSubItem>
                                <SidebarMenuSubButton
                                  render={
                                    <button
                                      type="button"
                                      onClick={handleAction(
                                        onCongregationActions.onManageUsers
                                      )}
                                    />
                                  }
                                >
                                  <Users className="size-3.5 shrink-0 text-muted-foreground" />
                                  {peopleMenu
                                    ? t("user.people", "People")
                                    : t("user.manageUsers", "Manage Members")}
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                              {!peopleMenu && (
                                <SidebarMenuSubItem>
                                  <SidebarMenuSubButton
                                    render={
                                      <button
                                        type="button"
                                        onClick={handleAction(
                                          onCongregationActions.onInviteUser
                                        )}
                                      />
                                    }
                                  >
                                    <UserPlus className="size-3.5 shrink-0 text-muted-foreground" />
                                    {t("user.inviteUser", "Add member")}
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              )}
                              <SidebarMenuSubItem>
                                <SidebarMenuSubButton
                                  render={
                                    <button
                                      type="button"
                                      onClick={handleAction(
                                        onCongregationActions.onGenerateReport
                                      )}
                                    />
                                  }
                                >
                                  <BarChart3 className="size-3.5 shrink-0 text-muted-foreground" />
                                  {t(
                                    "congregation.generateReport",
                                    "Generate Report"
                                  )}
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            </SidebarMenuSub>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </m.div>
          </ComponentAuthorizer>

          <div className="flex-1" />

          <m.div variants={fadeSlideDown}>
            <SidebarGroup>
              <SidebarGroupLabel>
                {t("user.account", "Account")}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <Collapsible
                      className="group/collapsible"
                      open={account.open}
                      onOpenChange={account.setOpen}
                    >
                      <CollapsibleTrigger
                        render={
                          <SidebarMenuButton className="justify-between gap-2 h-auto py-2" />
                        }
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Avatar className="size-6 shrink-0">
                            <AvatarFallback className="text-[10px] font-semibold bg-primary/10 text-primary">
                              {userInitials}
                            </AvatarFallback>
                          </Avatar>
                          <span className="flex flex-col items-start min-w-0">
                            <span className="text-sm font-medium leading-tight truncate max-w-35">
                              {userName || t("user.account", "Account")}
                            </span>
                            {userEmail && (
                              <span className="text-xs text-muted-foreground truncate max-w-35">
                                {userEmail}
                              </span>
                            )}
                          </span>
                        </span>
                        <ChevronDown className="size-4 shrink-0 transition-transform group-data-open/collapsible:rotate-180" />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div ref={account.scope}>
                          <SidebarMenuSub>
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton
                                render={
                                  <button
                                    type="button"
                                    onClick={handleAction(
                                      onAccountActions.onShowProfile
                                    )}
                                  />
                                }
                              >
                                <User className="size-3.5 shrink-0 text-muted-foreground" />
                                {t("user.profile", "Profile")}
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                            {installWay && (
                              <SidebarMenuSubItem>
                                <SidebarMenuSubButton
                                  render={
                                    <button
                                      type="button"
                                      onClick={handleAction(install)}
                                    />
                                  }
                                >
                                  <SquarePlus className="size-3.5 shrink-0 text-muted-foreground" />
                                  {t("install.add", "Add to Home Screen")}
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            )}
                            <ComponentAuthorizer
                              requiredPermission={
                                USER_ACCESS_LEVELS.CONDUCTOR.CODE
                              }
                              userPermission={userAccessLevel}
                            >
                              <SidebarMenuSubItem>
                                <SidebarMenuSubButton
                                  render={
                                    <button
                                      type="button"
                                      onClick={handleAction(
                                        onAccountActions.onShowAssignments
                                      )}
                                    />
                                  }
                                >
                                  <ClipboardList className="size-3.5 shrink-0 text-muted-foreground" />
                                  {t("assignments.assignments", "Assignments")}
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            </ComponentAuthorizer>
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton
                                render={
                                  <button
                                    type="button"
                                    onClick={handleAction(
                                      onAccountActions.onPasswordReset
                                    )}
                                  />
                                }
                              >
                                <KeyRound className="size-3.5 shrink-0 text-muted-foreground" />
                                {t("auth.changePassword", "Change Password")}
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton
                                className="text-destructive hover:text-destructive"
                                render={
                                  <button
                                    type="button"
                                    onClick={handleAction(
                                      onAccountActions.onLogout
                                    )}
                                  />
                                }
                              >
                                <LogOut className="size-3.5 shrink-0" />
                                {t("auth.logout", "Logout")}
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          </SidebarMenuSub>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </m.div>
        </SidebarContent>

        <m.div variants={fadeSlideDown}>
          <SidebarFooter className="p-0">
            <SidebarSeparator className="data-horizontal:w-auto" />
            <TooltipProvider>
              <div className="flex gap-2 p-3">
                <Tooltip>
                  <TooltipTrigger render={<span className="flex-1" />}>
                    <div className="flex flex-col items-center gap-0.5">
                      <ReleaseHistoryBtn className="w-full" />
                      <span className="text-[10px] text-muted-foreground">
                        {t("releaseNotes.historyShort", "Updates")}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {t("releaseNotes.history", "Release History")}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger render={<span className="flex-1" />}>
                    <div className="flex flex-col items-center gap-0.5">
                      <ThemeToggle className="w-full" />
                      <span className="text-[10px] text-muted-foreground">
                        {t("theme.settingsShort", "Theme")}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {t("theme.settings", "Theme Settings")}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={<span className="flex-1" onClick={closeSidebar} />}
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <LanguageBtn
                        onClick={onToggleLanguageSelector}
                        className="w-full"
                      />
                      <span className="text-[10px] text-muted-foreground">
                        {t("common.language", "Language")}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {t("common.language", "Language")}
                  </TooltipContent>
                </Tooltip>
              </div>
            </TooltipProvider>
          </SidebarFooter>
        </m.div>
      </m.div>
      <SidebarRail />
    </Sidebar>
  );
}
