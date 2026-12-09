import { use, type FC, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageContext } from "../../i18n/LanguageContext";
import useUIState from "../../hooks/useUIManagement";
import LanguageSelector from "../../i18n/LanguageSelector";
import ThemeToggle from "./themetoggle";
import ReleaseHistoryBtn from "./releasehistorybtn";
import LanguageBtn from "./languagebtn";
import AppLogo from "../common/app-logo";
import { USER_GUIDE_URL } from "../../utils/constants";
import * as m from "motion/react-m";
import { duration, enterAfter, fadeSlideUp, fadeZoom } from "@/lib/motion";

interface AuthLayoutProps {
  children: ReactNode;
}

const AuthLayout: FC<AuthLayoutProps> = ({ children }) => {
  const { t } = useTranslation();
  const { currentLanguage, changeLanguage, languageOptions } =
    use(LanguageContext);
  const { showLanguageSelector, toggleLanguageSelector } = useUIState();

  const handleLanguageSelect = (language: string) => {
    changeLanguage(language);
    toggleLanguageSelector();
  };

  return (
    <div className="h-dvh overflow-y-auto flex flex-col items-center bg-background px-6 pb-[env(safe-area-inset-bottom)] md:px-10">
      <LanguageSelector
        showListing={showLanguageSelector}
        hideFunction={toggleLanguageSelector}
        handleSelect={handleLanguageSelect}
        currentLanguage={currentLanguage}
        languageOptions={languageOptions}
      />

      <div className="my-auto w-full max-w-sm flex flex-col gap-6 py-8">
        <m.a
          className="flex items-center gap-2 self-center font-medium"
          variants={fadeSlideUp}
          initial="hidden"
          animate="show"
        >
          <AppLogo
            className="size-7"
            label={t("branding.logo", "Ministry Mapper logo")}
          />
          <span>{t("branding.name", "Ministry Mapper")}</span>
        </m.a>

        <m.div
          variants={fadeZoom}
          initial="hidden"
          animate="show"
          transition={enterAfter(0.1)}
        >
          {children}
        </m.div>
      </div>

      <m.div
        className="w-full max-w-sm flex items-center justify-center gap-2 pb-6 text-muted-foreground"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: duration.slow, delay: 0.2 }}
      >
        <span className="flex flex-col items-center gap-0.5">
          <Button
            variant="outline"
            size="icon"
            onClick={() => window.open(USER_GUIDE_URL)}
          >
            <Info className="size-4" />
          </Button>
          <span className="text-[10px]">{t("navigation.about", "About")}</span>
        </span>
        <span className="flex flex-col items-center gap-0.5">
          <ReleaseHistoryBtn />
          <span className="text-[10px]">
            {t("releaseNotes.historyShort", "Updates")}
          </span>
        </span>
        <span className="flex flex-col items-center gap-0.5">
          <ThemeToggle />
          <span className="text-[10px]">
            {t("theme.settingsShort", "Theme")}
          </span>
        </span>
        <span className="flex flex-col items-center gap-0.5">
          <LanguageBtn onClick={toggleLanguageSelector} />
          <span className="text-[10px]">
            {t("common.language", "Language")}
          </span>
        </span>
      </m.div>
    </div>
  );
};

export default AuthLayout;
