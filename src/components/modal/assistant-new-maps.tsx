import { lazy, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type {
  AssistantProposal,
  ProposalState,
  SharedLocation
} from "../../hooks/useAssistant";
import { useModalManagement } from "../../hooks/useModalManagement";
import { geocodeAddress, type GeocodeMatch } from "../../utils/geocode";
import { mapPlans, type MapPlan } from "../../utils/assistantActions";
import { STEADY_HOVER } from "./assistant-shared";

const ChangeMapGeolocation = lazy(() => import("./changegeolocation"));

// Units shown before "Show all".
const UNIT_PREVIEW = 12;
const MANY_MAPS = 10;
// Keeps a card of many maps within the address service's rate limit.
const LOOKUPS_AT_ONCE = 3;

// Every new map needs a location before the card can be confirmed.
export const allMapsPlaced = (
  proposal: AssistantProposal,
  state?: ProposalState
) =>
  mapPlans(proposal).every((_, index) => !!state?.locations?.[String(index)]);

interface MapPlace {
  name: string;
  address: string;
  lat?: number;
  lng?: number;
  summary?: string;
  units?: string[];
}

interface PlaceRowProps {
  place: MapPlace;
  location?: SharedLocation;
  // undefined while looking, null when nothing was found.
  match?: GeocodeMatch | null;
  editable: boolean;
  compact: boolean;
  origin?: string;
  onLocation: (location: SharedLocation) => void;
}

const PlaceRow = ({
  place,
  location,
  match,
  editable,
  compact,
  origin,
  onLocation
}: PlaceRowProps) => {
  const { t } = useTranslation();
  const { showModal } = useModalManagement();
  const [showAll, setShowAll] = useState(false);
  const [showUnits, setShowUnits] = useState(false);

  const pickOnMap = async () => {
    const picked = (await showModal(ChangeMapGeolocation, {
      name: place.name,
      coordinates:
        location ?? (match ? { lat: match.lat, lng: match.lng } : undefined),
      origin,
      isSelectOnly: true
    })) as SharedLocation | undefined;
    if (picked) onLocation({ lat: picked.lat, lng: picked.lng });
  };

  const allUnits = place.units ?? [];
  const units = showAll ? allUnits : allUnits.slice(0, UNIT_PREVIEW);

  return (
    <div className="flex flex-col gap-1 rounded-md border p-2">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-medium">{place.name}</span>
        {place.summary && (
          <span className="text-muted-foreground">{place.summary}</span>
        )}
        {compact && allUnits.length > 0 && (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto px-0 py-0"
            aria-expanded={showUnits}
            onClick={() => setShowUnits(!showUnits)}
          >
            {showUnits
              ? t("assistant.action.hideUnits", "Hide units")
              : t("assistant.action.showUnits", "Show units")}
          </Button>
        )}
      </div>
      {allUnits.length > 0 && (!compact || showUnits) && (
        <p className="break-words text-muted-foreground">
          {units.join(", ")}
          {allUnits.length > UNIT_PREVIEW && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto px-1 py-0"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll
                ? t("assistant.action.showFewer", "Show fewer")
                : t("assistant.action.showAllUnits", "Show all {{count}}", {
                    count: allUnits.length
                  })}
            </Button>
          )}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {location ? (
          <span className="flex min-w-0 flex-wrap items-center gap-x-1">
            <span className="flex items-center gap-1 text-success">
              <Check className="size-3.5" />
              {t("assistant.action.locationSet", "Location set")}
            </span>
            {match &&
              match.lat === location.lat &&
              match.lng === location.lng && (
                <span className="break-words text-muted-foreground">
                  · {match.formatted}
                </span>
              )}
          </span>
        ) : match === undefined && editable ? (
          <span className="flex items-center gap-2 text-muted-foreground">
            <Spinner />
            {t("assistant.action.lookingUp", "Looking up {{address}}…", {
              address: place.address
            })}
          </span>
        ) : match ? (
          <span className="min-w-0 break-words">
            {t("assistant.action.found", "Found: {{place}}", {
              place: match.formatted
            })}
          </span>
        ) : editable ? (
          <span className="text-muted-foreground">
            {t(
              "assistant.action.notFound",
              "{{address}} was not found; pick it on the map.",
              { address: place.address }
            )}
          </span>
        ) : null}
        {editable && (
          <div className="ml-auto flex gap-2">
            {match && !location && (
              <Button
                type="button"
                size="sm"
                className={STEADY_HOVER}
                onClick={() => onLocation({ lat: match.lat, lng: match.lng })}
              >
                {t("assistant.action.useThis", "Use this")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={STEADY_HOVER}
              onClick={() => void pickOnMap()}
            >
              <MapPin />
              {location
                ? t("assistant.action.change", "Change")
                : t("assistant.action.pickOnMap", "Pick on map")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

interface AssistantMapPlacesProps {
  cardId: string;
  places: MapPlace[];
  state?: ProposalState;
  editable: boolean;
  origin?: string;
  onStatus: (patch: Partial<ProposalState>) => void;
}

export const AssistantMapPlaces = ({
  cardId,
  places,
  state,
  editable,
  origin,
  onStatus
}: AssistantMapPlacesProps) => {
  const { t } = useTranslation();
  // A map whose file gave its coordinates starts found there.
  const [matches, setMatches] = useState<Record<number, GeocodeMatch | null>>(
    () =>
      Object.fromEntries(
        places.flatMap((place, index) =>
          typeof place.lat === "number" && typeof place.lng === "number"
            ? [
                [
                  index,
                  {
                    lat: place.lat,
                    lng: place.lng,
                    formatted: t(
                      "assistant.action.fromFile",
                      "{{latitude}}, {{longitude}} from the file",
                      { latitude: place.lat, longitude: place.lng }
                    )
                  }
                ]
              ]
            : []
        )
      )
  );
  const [onlyUnplaced, setOnlyUnplaced] = useState(false);
  const locations = state?.locations ?? {};

  useEffect(() => {
    if (!editable) return;
    const controller = new AbortController();
    const waiting = places.flatMap((_, index) =>
      locations[String(index)] || index in matches ? [] : [index]
    );
    const lookUpNext = async (): Promise<void> => {
      const index = waiting.shift();
      if (index === undefined || controller.signal.aborted) return;
      const found = await geocodeAddress(
        places[index].address,
        origin,
        controller.signal
      ).catch(() => null);
      if (controller.signal.aborted) return;
      setMatches((previous) => ({ ...previous, [index]: found }));
      return lookUpNext();
    };
    for (let i = 0; i < LOOKUPS_AT_ONCE; i++) void lookUpNext();
    return () => controller.abort();
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- looked up once per card
  }, [cardId, editable]);

  const setLocations = (more: Record<string, SharedLocation>) =>
    onStatus({ locations: { ...locations, ...more } });
  const placed = places.filter((_, index) => locations[String(index)]).length;
  const found = places.flatMap((_, index) => {
    const match = matches[index];
    return match && !locations[String(index)]
      ? [[String(index), { lat: match.lat, lng: match.lng }] as const]
      : [];
  });
  const many = places.length > MANY_MAPS;
  const filtering = many && onlyUnplaced && placed < places.length;

  return (
    <div className="flex flex-col gap-2">
      {places.length > 1 && editable && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">
            {t(
              "assistant.action.placedCount",
              "{{placed}} of {{count}} maps have a location",
              { placed, count: places.length }
            )}
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            {many && placed < places.length && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={STEADY_HOVER}
                aria-pressed={filtering}
                onClick={() => setOnlyUnplaced(!filtering)}
              >
                {filtering
                  ? t("assistant.action.showAllMaps", "Show all maps")
                  : t("assistant.action.onlyUnplaced", "Only maps to place")}
              </Button>
            )}
            {found.length > 1 && (
              <Button
                type="button"
                size="sm"
                className={STEADY_HOVER}
                onClick={() => setLocations(Object.fromEntries(found))}
              >
                {t("assistant.action.useAllFound", "Use all {{count}} found", {
                  count: found.length
                })}
              </Button>
            )}
          </div>
        </div>
      )}
      {places.map((place, index) =>
        filtering && locations[String(index)] ? null : (
          <PlaceRow
            key={`${index}-${place.name}`}
            place={place}
            location={locations[String(index)]}
            match={matches[index]}
            editable={editable}
            compact={many}
            origin={origin}
            onLocation={(location) =>
              setLocations({ [String(index)]: location })
            }
          />
        )
      )}
    </div>
  );
};

interface AssistantNewMapsProps {
  proposal: AssistantProposal;
  state?: ProposalState;
  editable: boolean;
  origin?: string;
  onStatus: (patch: Partial<ProposalState>) => void;
}

// The new maps on a create card, each with its units and where it is.
const AssistantNewMaps = ({
  proposal,
  state,
  editable,
  origin,
  onStatus
}: AssistantNewMapsProps) => {
  const { t } = useTranslation();
  const plans = mapPlans(proposal);
  if (!plans.length) {
    return (
      <p className="text-muted-foreground">
        {t(
          "assistant.action.noMapsYet",
          "No maps yet; ask to add them once the territory exists."
        )}
      </p>
    );
  }
  const shapeOf = (plan: MapPlan) => {
    const floors = {
      lowest: plan.lowest_floor,
      top: plan.top_floor,
      units: plan.units.length
    };
    return plan.type !== "multi"
      ? t("assistant.action.newMapHouses", "Houses")
      : plan.skip_floors?.length
        ? t(
            "assistant.action.newMapBuildingSkips",
            "Building, floors {{lowest}} to {{top}} without {{skipped}}, {{units}} units a floor",
            { ...floors, skipped: plan.skip_floors.join(", ") }
          )
        : t(
            "assistant.action.newMapBuilding",
            "Building, floors {{lowest}} to {{top}}, {{units}} units a floor",
            floors
          );
  };
  return (
    <div className="flex flex-col gap-2">
      <AssistantMapPlaces
        cardId={proposal.id}
        places={plans.map((plan) => ({
          ...plan,
          summary: `${shapeOf(plan)} · ${t("assistant.action.homes", "{{count}} homes", { count: plan.homes })}`
        }))}
        state={state}
        editable={editable}
        origin={origin}
        onStatus={onStatus}
      />
      <p className="text-muted-foreground">
        {t("assistant.action.homesInAll", "{{count}} homes in all", {
          count: Number(proposal.data?.homes ?? 0)
        })}
      </p>
    </div>
  );
};

export default AssistantNewMaps;
