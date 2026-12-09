import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  floorDetails,
  territoryMultiProps,
  unitDetails
} from "../../utils/interface";
import { isEndgame, type Policy } from "../../utils/policies";
import AddressStatus, { PendingSyncDot, RemoteChangeTint } from "./address";
import {
  DEFAULT_AGGREGATES,
  DEFAULT_FLOOR_PADDING,
  USER_ACCESS_LEVELS
} from "../../utils/constants";
import { Trash2 } from "lucide-react";
import ZeroPad from "../../utils/helpers/zeropad";
import * as m from "motion/react-m";
import GenericButton from "../navigation/button";
import ComponentAuthorizer from "../navigation/authorizer";
import {
  diagonalCell,
  columnHeader,
  rowHeader,
  duration,
  PAGE_ENTER_DELAY
} from "@/lib/motion";
import useNextAvailable from "../../hooks/useNextAvailable";
import useCanScrollRight from "../../hooks/useCanScrollRight";
import NextAvailable from "./nextavailable";
import {
  countAddressFilters,
  matchesAddressFilter
} from "../../hooks/useAddressFilter";

interface FloorRowProps {
  item: floorDetails;
  rowIndex: number;
  moreThanOneFloor: boolean;
  endgame: boolean;
  policy: Policy;
  isFiltered: boolean;
  isMatch: (unit: unitDetails) => boolean;
  pendingAddressIds?: Set<string>;
  targetId?: string;
  handleUnitStatusUpdate: (event: React.MouseEvent<HTMLElement>) => void;
  handleFloorDelete?: (event: React.MouseEvent<HTMLElement>) => void;
}

// One floor per component so the React Compiler can bail out of rows whose
// floor object is unchanged (useFloorList keeps untouched floors referentially
// stable). A realtime event then re-renders one row instead of the whole grid.
const FloorRow = ({
  item,
  rowIndex,
  moreThanOneFloor,
  endgame,
  policy,
  isFiltered,
  isMatch,
  pendingAddressIds,
  targetId,
  handleUnitStatusUpdate,
  handleFloorDelete
}: FloorRowProps) => {
  const { t } = useTranslation();
  const availableCount = item.units.filter(
    (unit) => policy.isAvailable(unit) && isMatch(unit)
  ).length;
  // Same rule as the next-address button: before the endgame almost every
  // floor has something left, so a count on each one says nothing.
  const showTally =
    moreThanOneFloor && availableCount > 0 && (isFiltered || endgame);
  return (
    <tr className="h-16">
      <m.th
        className="sticky-left-cell text-center align-middle text-xs text-muted-foreground tracking-wide"
        scope="row"
        custom={{ index: rowIndex }}
        variants={rowHeader}
        initial="hidden"
        animate="show"
      >
        <div className="inline-flex items-center">
          {moreThanOneFloor && handleFloorDelete && (
            <ComponentAuthorizer
              requiredPermission={USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE}
              userPermission={policy?.userRole}
            >
              <GenericButton
                size="sm"
                variant="secondary"
                className="me-1"
                onClick={handleFloorDelete}
                dataAttributes={{ floor: item.floor.toString() }}
                aria-label={t("table.deleteFloor", "Delete floor")}
                label={<Trash2 />}
              />
            </ComponentAuthorizer>
          )}
          <span>{ZeroPad(item.floor.toString(), DEFAULT_FLOOR_PADDING)}</span>
          {showTally && (
            <Badge
              variant="outline"
              className="ms-1 px-1.5 tabular-nums"
              aria-label={t(
                "navigation.floorRemaining",
                "{{count}} still to call on this floor",
                { count: availableCount }
              )}
            >
              {availableCount}
            </Badge>
          )}
        </div>
      </m.th>
      {item.units.map((element, colIndex) => (
        <m.td
          key={`td-${item.floor}-${element.number}`}
          className={cn(
            "map-cell relative isolate",
            isFiltered
              ? isMatch(element) && "address-match"
              : policy?.getUnitColor(element, endgame),
            element.id === targetId && "map-target-ring",
            !isMatch(element) && "pointer-events-none"
          )}
          onClick={handleUnitStatusUpdate}
          data-id={element.id}
          data-floor={item.floor}
          data-unitno={element.number}
          custom={{ row: rowIndex, col: colIndex }}
          variants={diagonalCell}
          initial="hidden"
          animate="show"
        >
          {isMatch(element) && (
            <RemoteChangeTint
              status={element.status}
              updated={element.updated}
              byMe={!!policy?.isOwnChange(element)}
            />
          )}
          <div
            className={cn(
              "relative w-full h-full",
              !isMatch(element) && "address-dimmed"
            )}
          >
            {pendingAddressIds?.has(element.id) && <PendingSyncDot />}
            <AddressStatus
              key={`${element.status}-${element.nhcount}`}
              type={element.type}
              note={element.note}
              status={element.status}
              nhcount={element.nhcount}
              defaultOption={policy?.defaultType}
            />
          </div>
        </m.td>
      ))}
    </tr>
  );
};

const PublicTerritoryTable = ({
  floors,
  filter,
  addressDetails,
  policy,
  maxUnitLength,
  pendingAddressIds,
  handleUnitStatusUpdate,
  handleFloorDelete,
  handleUnitDelete
}: territoryMultiProps) => {
  const { t } = useTranslation();
  const moreThanOneFloor = floors.length > 1;
  const floorDetails = floors[0];
  const moreThanOneUnit =
    new Set(floors.flatMap((floor) => floor.units.map((unit) => unit.number)))
      .size > 1;
  const aggregatesValue =
    addressDetails.aggregates?.value || DEFAULT_AGGREGATES.value;
  const endgame = isEndgame(aggregatesValue);
  const isFiltered = countAddressFilters(filter) > 0;
  const isMatch = (unit: unitDetails) => matchesAddressFilter(unit, filter);
  const { containerRef, remaining, targetId, goToNext } = useNextAvailable(
    floors.flatMap((floor) => floor.units),
    policy,
    isMatch
  );
  const canScrollRight = useCanScrollRight(containerRef);
  return (
    <>
      <div className={cn("relative", !policy.isFromAdmin() && "h-full")}>
        <div
          ref={containerRef}
          className={cn(
            policy.isFromAdmin() ? "map-body-admin" : "h-full map-body"
          )}
        >
          <table className="sticky-table w-full text-sm">
            <thead>
              <tr className="h-16">
                <m.th
                  scope="col"
                  className="sticky-top-cell sticky-left-cell sticky-corner"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{
                    duration: duration.base,
                    ease: "linear",
                    delay: PAGE_ENTER_DELAY
                  }}
                />
                {floorDetails?.units.map((item, index) => (
                  <m.th
                    key={`th-${item.number}`}
                    scope="col"
                    className="sticky-top-cell text-center align-middle text-xs text-muted-foreground tracking-wide uppercase"
                    custom={{ index }}
                    variants={columnHeader}
                    initial="hidden"
                    animate="show"
                  >
                    <div className="inline-flex items-center">
                      {moreThanOneUnit && handleUnitDelete && (
                        <ComponentAuthorizer
                          requiredPermission={
                            USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE
                          }
                          userPermission={policy?.userRole}
                        >
                          <GenericButton
                            size="sm"
                            variant="secondary"
                            className="me-1"
                            onClick={handleUnitDelete}
                            dataAttributes={{ unitno: item.number }}
                            aria-label={t("table.deleteUnit", "Delete unit")}
                            label={<Trash2 />}
                          />
                        </ComponentAuthorizer>
                      )}
                      <span>{ZeroPad(item.number, maxUnitLength)}</span>
                    </div>
                  </m.th>
                ))}
              </tr>
            </thead>
            <tbody>
              {floors.map((item, rowIndex) => (
                <FloorRow
                  key={`row-${item.floor}`}
                  item={item}
                  rowIndex={rowIndex}
                  moreThanOneFloor={moreThanOneFloor}
                  endgame={endgame}
                  policy={policy}
                  isFiltered={isFiltered}
                  isMatch={isMatch}
                  pendingAddressIds={pendingAddressIds}
                  targetId={targetId}
                  handleUnitStatusUpdate={handleUnitStatusUpdate}
                  handleFloorDelete={handleFloorDelete}
                />
              ))}
            </tbody>
          </table>
        </div>
        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-background to-transparent transition-opacity duration-150",
            canScrollRight ? "opacity-100" : "opacity-0"
          )}
        />
      </div>
      <NextAvailable
        remaining={remaining}
        progress={aggregatesValue}
        isFiltered={isFiltered}
        onClick={goToNext}
      />
    </>
  );
};

export default PublicTerritoryTable;
