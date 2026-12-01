import { useTranslation } from "react-i18next";
import type {
  AssistantProposal,
  ProposalState
} from "../../hooks/useAssistant";
import {
  editChange,
  editTargets,
  hasPoint,
  type MapEditTarget
} from "../../utils/assistantActions";
import { AssistantMapPlaces } from "./assistant-new-maps";

const UNIT_PREVIEW = 8;

export const someMapsPlaced = (
  proposal: AssistantProposal,
  state?: ProposalState
) =>
  editChange(proposal) !== "location" ||
  editTargets(proposal).some((_, index) => !!state?.locations?.[String(index)]);

interface AssistantMapsEditProps {
  proposal: AssistantProposal;
  state?: ProposalState;
  editable: boolean;
  origin?: string;
  onStatus: (patch: Partial<ProposalState>) => void;
}

const AssistantMapsEdit = ({
  proposal,
  state,
  editable,
  origin,
  onStatus
}: AssistantMapsEditProps) => {
  const { t } = useTranslation();
  const change = editChange(proposal);
  const targets = editTargets(proposal);

  if (change === "location") {
    return (
      <AssistantMapPlaces
        cardId={proposal.id}
        places={targets.map((target) => ({
          name: target.name,
          address: target.address ?? target.name,
          lat: target.lat,
          lng: target.lng,
          summary: hasPoint(target.previous)
            ? t("assistant.action.hasLocation", "Has a location now")
            : undefined
        }))}
        state={state}
        editable={editable}
        origin={origin}
        onStatus={onStatus}
      />
    );
  }

  const unitList = (units: string[] = []) =>
    units.length > UNIT_PREVIEW
      ? t("assistant.action.unitsAndMore", "{{units}} and {{count}} more", {
          units: units.slice(0, UNIT_PREVIEW).join(", "),
          count: units.length - UNIT_PREVIEW
        })
      : units.join(", ");
  const what = (target: MapEditTarget) => {
    switch (change) {
      case "floor_add":
        return t(
          "assistant.action.editFloorAdd",
          "Floors {{floors}}, with units {{units}}",
          {
            floors: (target.new_floors ?? []).join(", "),
            units: unitList(target.units)
          }
        );
      case "unit_add":
        return (target.floors ?? 1) > 1
          ? t(
              "assistant.action.editUnitAdd",
              "{{units}}, on each of the {{count}} floors",
              { units: unitList(target.units), count: target.floors }
            )
          : unitList(target.units);
      case "move":
        return t("assistant.action.editMoveFrom", "From {{code}}", {
          code: target.from
        });
      case "rename":
        return `→ ${target.to}`;
      default:
        return "";
    }
  };

  return (
    <ul className="flex flex-col divide-y rounded-md border">
      {targets.map((target) => (
        <li
          key={target.id}
          className="flex flex-wrap items-baseline gap-x-2 px-2 py-1.5"
        >
          <span className="font-medium">{target.name}</span>
          <span className="break-words text-muted-foreground">
            {what(target)}
          </span>
        </li>
      ))}
    </ul>
  );
};

export default AssistantMapsEdit;
