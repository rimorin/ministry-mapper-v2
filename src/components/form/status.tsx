import { useTranslation } from "react-i18next";
import * as m from "motion/react-m";
import { springPop } from "@/lib/motion";
import type { FormProps } from "../../utils/interface";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import {
  STATUS_TILE_CLASS,
  STATUS_TILE_LABEL_CLASS,
  useStatusOptions
} from "./statusoptions";

interface HHStatusFieldProps extends FormProps {
  nhcount?: string;
}

const HHStatusField = ({
  handleGroupChange,
  changeValue,
  nhcount
}: HHStatusFieldProps) => {
  const { t } = useTranslation();
  const options = useStatusOptions(nhcount);

  return (
    <div className="flex flex-col gap-1.5">
      <ToggleGroup
        aria-label={t("address.status", "Status")}
        variant="outline"
        value={changeValue ? [changeValue] : []}
        onValueChange={(values) => {
          const value = values[values.length - 1];
          if (value) {
            handleGroupChange?.(value);
          }
        }}
        className="flex w-full items-stretch"
      >
        {options.map(({ value, label, icon, pressedClass }) => (
          <ToggleGroupItem
            key={value}
            value={value}
            aria-label={label}
            className={cn(STATUS_TILE_CLASS, "pt-3.5", pressedClass)}
          >
            <m.span
              className="inline-flex"
              animate={{ scale: changeValue === value ? 1.15 : 1 }}
              transition={springPop}
            >
              {icon}
            </m.span>
            <span className={STATUS_TILE_LABEL_CLASS}>{label}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
};

export default HHStatusField;
