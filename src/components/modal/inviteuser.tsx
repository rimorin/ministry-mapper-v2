import NiceModal from "@ebay/nice-modal-react";
import * as React from "react";
import { FormEvent, useState } from "react";
import {
  Combobox,
  ComboboxActions,
  ComboboxClear,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxStatus,
  ComboboxTrigger
} from "@/components/ui/combobox";
import { useTranslation } from "react-i18next";
import * as Sentry from "@sentry/react";
import { useBaseUiDialog } from "@/components/common/base-ui-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import SubmitButton from "../common/submit-button";
import { USER_ACCESS_LEVELS } from "../../utils/constants";
import useNotification from "../../hooks/useNotification";
import { UserModalProps } from "../../utils/interface";
import UserRoleField from "../form/role";
import GroupsField from "../form/groups";
import usePublisherRoleEnabled from "../../hooks/usePublisherRoleEnabled";
import useMemberInviteEnabled from "../../hooks/useMemberInviteEnabled";
import useSendInvite from "../../hooks/useSendInvite";
import { mapPbAuthError } from "../../utils/helpers/pbErrors";
import normalizeEmail from "../../utils/helpers/normalizeemail";
import {
  callFunction,
  createData,
  getFirstItemOfList,
  isAbortError,
  updateDataById
} from "../../utils/pocketbase";
import {
  getCongregationGroups,
  type CongregationGroup
} from "../../utils/helpers/getcongregationmembers";
import { ANALYTICS_EVENTS, trackEvent } from "../../utils/analytics";

// From /user/search: the email is masked unless they are a member already or
// it was typed in full.
interface FoundUser {
  id: string;
  name: string;
  email: string;
  member: boolean;
}

const MIN_SEARCH_LENGTH = 3;
const FULL_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const InviteUser = NiceModal.create(({ congregation }: UserModalProps) => {
  const { t } = useTranslation();
  const { notifyError, notifySuccess, runAction } = useNotification();
  // Most invites are publishers where the role is on, and it gives the least.
  const isPublisherRoleEnabled = usePublisherRoleEnabled();
  const [userRole, setUserRole] = useState(
    isPublisherRoleEnabled
      ? USER_ACCESS_LEVELS.PUBLISHER.CODE
      : USER_ACCESS_LEVELS.READ_ONLY.CODE
  );
  const [groups, setGroups] = useState<CongregationGroup[]>([]);
  const [chosenGroups, setChosenGroups] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [query, setQuery] = useState("");
  const tooShort = query.trim().length < MIN_SEARCH_LENGTH;
  // The last search's outcome, kept on screen while the next one runs.
  const [answer, setAnswer] = useState<"none" | "found" | "failed">("none");
  // What the last answer was for: an address typed since has not been looked up.
  const [answeredQuery, setAnsweredQuery] = useState("");
  const [searchResults, setSearchResults] = React.useState<FoundUser[]>([]);
  const [selectedUser, setSelectedUser] = React.useState<FoundUser | null>(
    null
  );
  const userId = selectedUser?.id ?? "";
  const [personError, setPersonError] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const isInviteEnabled = useMemberInviteEnabled();
  const sendInvite = useSendInvite();
  const [inviteName, setInviteName] = useState("");
  // A full address the search found no account for: they can be invited.
  const inviteEmail =
    isInviteEnabled &&
    !selectedUser &&
    answer === "found" &&
    answeredQuery === query &&
    searchResults.length === 0 &&
    FULL_EMAIL.test(query.trim())
      ? normalizeEmail(query)
      : "";
  const [isSearching, setIsSearching] = React.useState(false);
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const searchDebounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const { modal, dialogProps, contentProps } = useBaseUiDialog();

  React.useEffect(() => {
    if (!isPublisherRoleEnabled || !congregation) return;
    getCongregationGroups(congregation, "invite")
      .then(setGroups)
      .catch(() => {});
  }, [isPublisherRoleEnabled, congregation]);

  React.useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (searchDebounceRef.current !== null) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, []);

  const comboboxItems = React.useMemo(() => {
    if (!selectedUser) return searchResults;
    const found = searchResults.some((r) => r.id === selectedUser.id);
    return found ? searchResults : [...searchResults, selectedUser];
  }, [searchResults, selectedUser]);

  const getRoleDisplayName = (roleCode: string): string => {
    if (roleCode === USER_ACCESS_LEVELS.PUBLISHER.CODE) {
      return t("user.roles.publisher", "Publisher");
    } else if (roleCode === USER_ACCESS_LEVELS.READ_ONLY.CODE) {
      return t("user.roles.readOnly", "Read Only");
    } else if (roleCode === USER_ACCESS_LEVELS.CONDUCTOR.CODE) {
      return t("user.roles.conductor", "Conductor");
    } else if (roleCode === USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE) {
      return t("user.roles.administrator", "Admin");
    }
    return "";
  };

  const handleInvite = () =>
    runAction(
      async () => {
        await sendInvite({
          congregation,
          email: inviteEmail,
          name: inviteName,
          role: userRole,
          groups: chosenGroups
        });
        modal.resolve(true);
        modal.hide();
      },
      {
        setLoading: setIsSaving,
        onError: (err) => notifyError(mapPbAuthError(err, t) ?? err)
      }
    );

  const handleUserDetails = async (event: FormEvent<HTMLElement>) => {
    event.preventDefault();
    if (inviteEmail) return handleInvite();
    await runAction(
      async () => {
        if (!selectedUser) {
          setPersonError(
            t("user.selectUserRequired", "Choose someone from the results.")
          );
          return;
        }
        if (
          await getFirstItemOfList(
            "roles",
            `user="${userId}" && congregation="${congregation}"`,
            {
              requestKey: `check-role-${userId}-${congregation}`,
              fields: "id"
            }
          )
        ) {
          setPersonError(
            t(
              "user.alreadyInCongregation",
              "They're already a member of this congregation."
            )
          );
          return;
        }

        await createData(
          "roles",
          {
            user: userId,
            congregation,
            role: userRole
          },
          {
            requestKey: `create-role-${userId}-${congregation}`
          }
        );
        trackEvent(ANALYTICS_EVENTS.USER_INVITED, { role: userRole });
        // They are a member by now, so a group that fails is only reported.
        await Promise.all(
          chosenGroups.map((group) =>
            updateDataById(
              "groups",
              group,
              { "members+": userId },
              { requestKey: `group-member-${group}` }
            )
          )
        ).catch(notifyError);

        notifySuccess(
          t("user.added", "{{name}} added as {{role}}. They'll get an email.", {
            name: selectedUser.name || selectedUser.email,
            role: getRoleDisplayName(userRole)
          })
        );
        modal.resolve(true);
        modal.hide();
      },
      { setLoading: setIsSaving }
    );
  };

  const searchUsers = async (inputValue: string) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsSearching(true);
    setAnswer((last) => (last === "failed" ? "none" : last));

    try {
      const { users } = await callFunction("/user/search", {
        method: "POST",
        body: { congregation, query: inputValue },
        // Stable key: a newer search auto-cancels the in-flight one. A
        // per-keystroke key would let every request run to completion.
        requestKey: "invite-user-search"
      });
      if (controller.signal.aborted) return;
      setSearchResults(users as FoundUser[]);
      setAnswer("found");
      setAnsweredQuery(inputValue);
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error)) return;
      // Cleared, so nothing from an earlier search can be picked as a match.
      setAnswer("failed");
      setSearchResults([]);
      Sentry.captureException(error);
    } finally {
      if (!controller.signal.aborted) setIsSearching(false);
    }
  };

  const handleInputChange = (
    inputValue: string,
    { reason, cancel }: { reason: string; cancel: () => void }
  ) => {
    if (reason === "item-press") return;
    // Closing the list with nobody picked empties the box, for both of these
    // reasons, and what was typed with it.
    if (
      !inputValue &&
      !selectedUser &&
      (reason === "input-clear" || reason === "none")
    ) {
      return cancel();
    }
    // Typing over a pick drops it.
    if (selectedUser && inputValue !== selectedUser.name) setSelectedUser(null);

    abortControllerRef.current?.abort();
    if (searchDebounceRef.current !== null) {
      clearTimeout(searchDebounceRef.current);
    }

    setQuery(inputValue);
    setPersonError("");
    // The minimum stops anyone listing everyone.
    if (inputValue.trim().length < MIN_SEARCH_LENGTH) {
      setSearchResults([]);
      setAnswer("none");
      setIsSearching(false);
      return;
    }

    // Debounce so typing fires one request, not one per keystroke.
    searchDebounceRef.current = setTimeout(() => {
      searchDebounceRef.current = null;
      void searchUsers(inputValue);
    }, 300);
  };

  return (
    <Dialog {...dialogProps}>
      <DialogContent {...contentProps}>
        <DialogHeader>
          <DialogTitle>{t("user.inviteUser", "Add member")}</DialogTitle>
          <DialogDescription>
            {isInviteEnabled
              ? t(
                  "user.inviteDescriptionInvite",
                  "Find someone by name, or type their full email to invite them. Then choose their access level."
                )
              : t(
                  "user.inviteDescription",
                  "Find someone who has signed in to Ministry Mapper, then choose their access level."
                )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleUserDetails} className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("user.person", "Person")}</Label>
            <Combobox
              filter={null}
              items={comboboxItems}
              itemToStringLabel={(item: FoundUser) => item.name}
              isItemEqualToValue={(a: FoundUser, b: FoundUser) => a.id === b.id}
              // With an address to invite, the form below says so, and the
              // list would cover its name field.
              open={listOpen && !inviteEmail}
              onOpenChange={setListOpen}
              onInputValueChange={handleInputChange}
              value={selectedUser}
              onValueChange={(item: FoundUser | null) => {
                setSelectedUser(item);
                setPersonError("");
              }}
              onOpenChangeComplete={(open: boolean) => {
                if (!open && selectedUser) setSearchResults([selectedUser]);
              }}
            >
              <ComboboxInputGroup>
                <ComboboxInput
                  placeholder={t(
                    "user.searchByNameOrEmail",
                    "Name, or their full email"
                  )}
                />
                <ComboboxActions>
                  {isSearching && (
                    <Spinner className="size-3.5" aria-hidden="true" />
                  )}
                  <ComboboxClear />
                  <ComboboxTrigger />
                </ComboboxActions>
              </ComboboxInputGroup>
              <ComboboxContent>
                <ComboboxStatus>
                  {tooShort
                    ? t("user.searchMinLength", "Type at least 3 characters.")
                    : answer === "failed"
                      ? t(
                          "user.searchFailed",
                          "The search did not work. Try again in a moment."
                        )
                      : answer === "none" &&
                        t("common.searching", "Searching...")}
                </ComboboxStatus>
                {/* Kept mounted for Base UI's announcement. */}
                <ComboboxEmpty className="empty:hidden">
                  {!tooShort &&
                    answer === "found" &&
                    (isInviteEnabled
                      ? t(
                          "user.noAccountFoundInvite",
                          "No one found. Check the spelling, or type their full email to invite them."
                        )
                      : t(
                          "user.noAccountFound",
                          "No one found. Check the spelling or type their full email. They need to have signed in to Ministry Mapper once."
                        ))}
                </ComboboxEmpty>
                <ComboboxList>
                  {(item: FoundUser) => (
                    <ComboboxItem
                      key={item.id}
                      value={item}
                      disabled={item.member}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {item.name}
                        <span className="text-muted-foreground">
                          {" · "}
                          {item.email}
                        </span>
                      </span>
                      {item.member && (
                        <Badge variant="outline" className="shrink-0">
                          {t("user.alreadyMember", "Already a member")}
                        </Badge>
                      )}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
            {selectedUser && (
              <p className="text-xs text-muted-foreground">
                {selectedUser.email}
              </p>
            )}
            {personError && !inviteEmail && (
              <p role="alert" className="text-xs text-destructive">
                {personError}
              </p>
            )}
          </div>
          {inviteEmail && (
            <div className="space-y-1.5">
              <Label htmlFor="invite-name">
                {t("user.inviteName", "Their name")}
              </Label>
              <Input
                id="invite-name"
                value={inviteName}
                required
                autoComplete="off"
                onChange={(event) => setInviteName(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t(
                  "user.inviteHint",
                  "We'll email {{email}} an invitation. They sign in with Google, Apple or a code by email, with no password to set.",
                  { email: inviteEmail }
                )}
              </p>
            </div>
          )}
          <div className="space-y-1.5">
            <Label>{t("user.accessLevel", "Access level")}</Label>
            <UserRoleField
              role={userRole}
              handleRoleChange={(value) => setUserRole(value)}
            />
          </div>
          {groups.length > 0 && (
            <GroupsField
              groups={groups}
              value={chosenGroups}
              onValueChange={setChosenGroups}
            />
          )}
          <DialogFooter className="grid grid-cols-2 sm:flex">
            <Button variant="outline" type="button" onClick={modal.hide}>
              {t("common.cancel", "Cancel")}
            </Button>
            <SubmitButton pending={isSaving}>
              {inviteEmail
                ? t("user.sendInvite", "Invite")
                : t("user.invite", "Add")}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
});

export default InviteUser;
