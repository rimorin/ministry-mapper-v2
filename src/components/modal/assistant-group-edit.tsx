import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import MemberPicker from "@/components/common/member-picker";
import { Button } from "@/components/ui/button";
import type {
  AssistantProposal,
  ProposalState
} from "../../hooks/useAssistant";
import {
  groupChoice,
  groupEdits,
  type GroupEditPlan
} from "../../utils/assistantActions";
import {
  namesOf,
  type CongregationMember
} from "../../utils/helpers/getcongregationmembers";
import { STEADY_HOVER } from "./assistant-shared";

interface AssistantGroupEditProps {
  proposal: AssistantProposal;
  state?: ProposalState;
  members: CongregationMember[];
  editable: boolean;
  onStatus: (patch: Partial<ProposalState>) => void;
}

const AssistantGroupEdit = ({
  proposal,
  state,
  members,
  editable,
  onStatus
}: AssistantGroupEditProps) => {
  const { t } = useTranslation();
  const memberOf = (id: string) => members.find((member) => member.id === id);

  const side = (
    edit: GroupEditPlan,
    index: number,
    which: "add" | "remove"
  ) => {
    const chosen = groupChoice(edit, index, state?.choices)[which];
    const chosenMembers = chosen.flatMap((id) => memberOf(id) ?? []);
    const setChosen = (ids: string[]) =>
      onStatus({ choices: { ...state?.choices, [`${which}-${index}`]: ids } });
    const label =
      which === "add"
        ? t("assistant.group.puttingIn", "Putting in")
        : t("assistant.group.takingOut", "Taking out");
    const unpicked = ((which === "add" ? edit.add : edit.remove) ?? []).filter(
      (person) => !person.picked
    );
    const offers = unpicked
      .map((person) => ({
        name: person.name,
        members: (person.suggested ?? []).flatMap((id) =>
          chosen.includes(id) ? [] : (memberOf(id) ?? [])
        )
      }))
      .filter((offer) => offer.members.length > 0);
    const notFound = unpicked
      .filter((person) => !person.suggested?.length)
      .map((person) => person.name);
    if (!editable) {
      return chosen.length > 0 ? (
        <p>
          <span className="text-muted-foreground">{label}: </span>
          {namesOf(chosenMembers) ||
            t("groups.people", "{{count}} people", {
              count: chosen.length
            })}
        </p>
      ) : null;
    }
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-muted-foreground">{label}</span>
        <MemberPicker
          members={
            which === "remove"
              ? members.filter((member) => edit.members.includes(member.id))
              : members
          }
          value={chosenMembers}
          onValueChange={(picked) => setChosen(picked.map(({ id }) => id))}
          autoFocus={false}
        />
        {offers.map((offer) => (
          <div key={offer.name} className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground">
              {t("assistant.action.accountFor", "{{name}} may be", {
                name: offer.name
              })}
            </span>
            {offer.members.map((member) => (
              <Button
                key={member.id}
                type="button"
                variant="outline"
                size="xs"
                className={STEADY_HOVER}
                onClick={() => setChosen([...chosen, member.id])}
              >
                <Plus />
                {member.name}
              </Button>
            ))}
          </div>
        ))}
        {notFound.length > 0 && (
          <p className="text-muted-foreground">
            {which === "add"
              ? t(
                  "assistant.group.noAccount",
                  "No member found for {{names}}, so they are left out.",
                  { names: notFound.join(", ") }
                )
              : t(
                  "assistant.group.notInGroup",
                  "{{names}} is not in this group, so nothing changes for them.",
                  { names: notFound.join(", ") }
                )}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {groupEdits(proposal).map((edit, index) => (
        <div
          key={`${edit.group}-${edit.name}`}
          className="flex flex-col gap-2 border-l-2 pl-3"
        >
          <p className="font-medium break-words">
            {edit.rename
              ? t("assistant.group.renamed", "{{from}} → {{to}}", {
                  from: edit.name,
                  to: edit.rename
                })
              : edit.name}
            {edit.create && (
              <span className="text-muted-foreground">
                {" · "}
                {t("assistant.group.new", "new group")}
              </span>
            )}
          </p>
          {edit.delete ? (
            <p className="text-muted-foreground">
              {t(
                "assistant.group.deleteBody",
                "The group is deleted. Its {{count}} members stay in the congregation.",
                { count: edit.members.length }
              )}
            </p>
          ) : (
            <>
              {(edit.create || !!edit.add?.length || !!edit.addIds?.length) &&
                side(edit, index, "add")}
              {(!!edit.remove?.length || !!edit.removeIds?.length) &&
                side(edit, index, "remove")}
            </>
          )}
        </div>
      ))}
    </div>
  );
};

export default AssistantGroupEdit;
