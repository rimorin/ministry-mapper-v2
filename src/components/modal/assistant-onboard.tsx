import { useTranslation } from "react-i18next";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type {
  AssistantProposal,
  ProposalState
} from "../../hooks/useAssistant";
import {
  onboardGroups,
  onboardPeople,
  onboardPick
} from "../../utils/assistantActions";
import { useValueLabel } from "./assistant-shared";

interface AssistantOnboardProps {
  proposal: AssistantProposal;
  state?: ProposalState;
  editable: boolean;
  onStatus: (patch: Partial<ProposalState>) => void;
}

// Someone picked gets the role, or joins the groups.
export const onboardReady = (
  proposal: AssistantProposal,
  state?: ProposalState
) => {
  const hasGroups = onboardGroups(proposal).length > 0;
  return onboardPeople(proposal).some((person, index) => {
    const pick = onboardPick(person, index, state?.choices);
    const account = person.candidates.find((c) => c.userId === pick);
    return !!account && (hasGroups || !account.role);
  });
};

const AssistantOnboard = ({
  proposal,
  state,
  editable,
  onStatus
}: AssistantOnboardProps) => {
  const { t } = useTranslation();
  const label = useValueLabel();
  const groups = onboardGroups(proposal);
  const groupNames = groups.map((group) => group.name).join(", ");
  // Only someone with no role here gets one, and so the email.
  const someoneGetsRole = onboardPeople(proposal).some((person, index) => {
    const pick = onboardPick(person, index, state?.choices);
    return person.candidates.some((c) => c.userId === pick && !c.role);
  });

  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground">
        {groups.length > 0
          ? t(
              "assistant.onboard.summaryGroups",
              "Gets the {{role}} role and joins {{groups}}.",
              { role: label(proposal.to), groups: groupNames }
            )
          : t("assistant.onboard.summary", "Gets the {{role}} role.", {
              role: label(proposal.to)
            })}
      </p>
      <ul className="flex flex-col divide-y">
        {onboardPeople(proposal).map((person, index) => {
          const pick = onboardPick(person, index, state?.choices);
          const account = person.candidates.find((c) => c.userId === pick);
          const note =
            person.outcome === "self"
              ? t("assistant.onboard.self", "That is you, so nothing changes.")
              : person.outcome === "disabled"
                ? t(
                    "assistant.onboard.disabled",
                    "Their account is disabled, so they cannot sign in and nothing changes for them."
                  )
                : person.outcome === "same_account"
                  ? t(
                      "assistant.onboard.sameAccount",
                      "The same account as a name above."
                    )
                  : !person.candidates.length
                    ? t(
                        "assistant.onboard.noAccount",
                        "No account found. They need to sign up in the app first."
                      )
                    : account?.role
                      ? groups.length > 0
                        ? t(
                            "assistant.onboard.alreadyGroups",
                            "Already {{role}} here, so they keep it and only join the groups.",
                            { role: label(account.role) }
                          )
                        : t(
                            "assistant.onboard.already",
                            "Already {{role}} here, so nothing changes for them.",
                            { role: label(account.role) }
                          )
                      : "";
          return (
            <li
              key={`person-${index}`}
              className="flex flex-col gap-1 py-2 first:pt-0"
            >
              <span className="font-medium break-words">{person.name}</span>
              {person.candidates.length > 0 &&
              (person.candidates.length > 1 || !person.picked) &&
              editable ? (
                <RadioGroup
                  value={pick}
                  onValueChange={(value) => {
                    if (!value) return;
                    onStatus({
                      choices: {
                        ...state?.choices,
                        [`person-${index}`]: [String(value)]
                      }
                    });
                  }}
                  className="flex flex-col gap-1.5"
                >
                  {person.candidates.map((candidate) => (
                    <label
                      key={candidate.userId}
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <RadioGroupItem value={candidate.userId} />
                      <span className="min-w-0 truncate">
                        {candidate.name}{" "}
                        <span className="text-muted-foreground">
                          {candidate.email}
                        </span>
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              ) : account ? (
                <span className="min-w-0 truncate text-muted-foreground">
                  {account.name} · {account.email}
                </span>
              ) : person.candidates.length > 0 ? (
                <span className="text-muted-foreground">
                  {t("assistant.onboard.notPicked", "No one picked.")}
                </span>
              ) : null}
              {note && <p className="text-muted-foreground">{note}</p>}
              {person.more && editable && (
                <p className="text-muted-foreground">
                  {t(
                    "assistant.onboard.more",
                    "More accounts match. Write more of the name, or their full email."
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {editable && someoneGetsRole && (
        <p className="text-muted-foreground">
          {t(
            "assistant.action.roleEmailHint",
            "Those given a role are emailed. Undo takes the role back, not the email."
          )}
        </p>
      )}
    </div>
  );
};

export default AssistantOnboard;
