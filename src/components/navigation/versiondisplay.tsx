import { FC } from "react";
import { useTranslation } from "react-i18next";

const VersionDisplay: FC = () => {
  const { t } = useTranslation();
  const { VITE_SYSTEM_ENVIRONMENT, VITE_APP_VERSION } = import.meta.env;

  if (!["staging", "production"].includes(VITE_SYSTEM_ENVIRONMENT)) {
    return null;
  }

  return (
    <div className="fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] right-[max(0.5rem,env(safe-area-inset-right))] text-muted-foreground opacity-25">
      {t("common.version", "v{{version}}", { version: VITE_APP_VERSION })}
    </div>
  );
};

export default VersionDisplay;
