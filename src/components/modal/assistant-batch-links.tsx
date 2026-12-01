import { useTranslation } from "react-i18next";
import { Plus, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  AssistantProposal,
  ProposalState
} from "../../hooks/useAssistant";
import useNotification from "../../hooks/useNotification";
import useShareLink from "../../hooks/useShareLink";
import assignmentMessage from "../../utils/helpers/assignmentmsg";
import { resolveLocalized } from "../../utils/resolveLocalized";
import {
  batchAccounts,
  batchMade,
  batchNames,
  batchRows
} from "../../utils/assistantActions";
import type { CongregationMember } from "../../utils/helpers/getcongregationmembers";
import { STEADY_HOVER } from "./assistant-shared";

interface AssistantBatchLinksProps {
  proposal: AssistantProposal;
  state?: ProposalState;
  members: CongregationMember[];
  editable: boolean;
  onStatus: (patch: Partial<ProposalState>) => void;
}

const AssistantBatchLinks = ({
  proposal,
  state,
  members,
  editable,
  onStatus
}: AssistantBatchLinksProps) => {
  const { t, i18n } = useTranslation();
  const { notifyError } = useNotification();
  const { shareLink, isSharing, shareButtonLabel } = useShareLink();
  const rows = batchRows(proposal);
  const made = batchMade(state);
  const memberOf = (id: string) => members.find((member) => member.id === id);

  // assignees: every account on the card, for the pairings reported when done.
  const setRow = (row: number, ids: string[]) => {
    const choices = { ...state?.choices, [`row-${row}`]: ids };
    const assignees = rows.flatMap((_, other) =>
      batchAccounts(proposal, other, choices)
    );
    onStatus({ choices, assignees });
  };

  const share = async (link: string, map: string, names: string) => {
    try {
      await shareLink({
        linkId: link,
        message: assignmentMessage(resolveLocalized(map, i18n.language), names)
      });
    } catch (error) {
      notifyError(error);
    }
  };

  return (
    <ul className="flex flex-col divide-y">
      {rows.map((places, row) => {
        const names = batchNames(proposal, row);
        const chosen = batchAccounts(proposal, row, state?.choices);
        const result = made.find((link) => link.row === row);
        const offers = places.flatMap((place) => {
          const person = proposal.people?.[place];
          if (!person || person.picked) return [];
          return (person.suggested ?? []).flatMap((id) =>
            chosen.includes(id) ? [] : (memberOf(id) ?? [])
          );
        });
        return (
          <li key={row} className="flex flex-col gap-1.5 py-2 first:pt-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium break-words">{names}</span>
              {result && (
                <span className="text-muted-foreground">
                  {resolveLocalized(result.map, i18n.language)}
                </span>
              )}
              {result && chosen.length === 0 && (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  className={cn(STEADY_HOVER, "ml-auto")}
                  disabled={isSharing}
                  onClick={() => void share(result.link, result.map, names)}
                >
                  <Share2 />
                  {shareButtonLabel}
                </Button>
              )}
            </div>
            {members.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {chosen.flatMap((id) => {
                  const member = memberOf(id);
                  if (!member) return [];
                  return editable ? (
                    <Button
                      key={id}
                      type="button"
                      size="xs"
                      variant="secondary"
                      className={STEADY_HOVER}
                      aria-label={t(
                        "assistant.batch.takeOff",
                        "Take {{name}} off",
                        { name: member.name }
                      )}
                      onClick={() =>
                        setRow(
                          row,
                          chosen.filter((other) => other !== id)
                        )
                      }
                    >
                      {member.name}
                      <X />
                    </Button>
                  ) : (
                    <span key={id} className="text-muted-foreground">
                      {member.name}
                    </span>
                  );
                })}
                {editable &&
                  offers.map((member) => (
                    <Button
                      key={member.id}
                      type="button"
                      size="xs"
                      variant="outline"
                      className={STEADY_HOVER}
                      onClick={() => setRow(row, [...chosen, member.id])}
                    >
                      <Plus />
                      {member.name}
                    </Button>
                  ))}
                {chosen.length === 0 && !result && (
                  <span className="text-xs text-muted-foreground">
                    {t(
                      "assistant.batch.noAccount",
                      "No account: share this link yourself."
                    )}
                  </span>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default AssistantBatchLinks;
