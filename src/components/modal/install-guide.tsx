import { useEffect, useState } from "react";
import NiceModal from "@ebay/nice-modal-react";
import { Trans, useTranslation } from "react-i18next";
import { ChevronDown, Menu, Share, SquarePlus } from "lucide-react";
import { useBaseUiDialog } from "@/components/common/base-ui-dialog";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle
} from "@/components/common/responsive-dialog";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi
} from "@/components/ui/carousel";
import menuShot from "@/assets/install/1-menu.webp";
import shareShot from "@/assets/install/2-share.webp";
import moreShot from "@/assets/install/3-more.webp";
import addHomeShot from "@/assets/install/4-add-home.webp";
import addShot from "@/assets/install/5-add.webp";
import doneShot from "@/assets/install/6-done.webp";

// Safari's own buttons, drawn inside the sentence that names them.
const glyphClass = "mx-0.5 inline size-4 -translate-y-px text-info";
const parts = {
  menu: <Menu className={glyphClass} aria-hidden="true" />,
  share: <Share className={glyphClass} aria-hidden="true" />,
  more: <ChevronDown className={glyphClass} aria-hidden="true" />,
  add: <SquarePlus className={glyphClass} aria-hidden="true" />,
  b: <strong className="font-medium" />
};

// Screenshots of Safari on iOS 27, each ringed where to tap.
const steps = [
  {
    key: "menu",
    text: "Tap <menu/> next to the web address",
    shot: menuShot,
    height: 393
  },
  {
    key: "share",
    text: "Tap <share/> <b>Share</b>",
    shot: shareShot,
    height: 254
  },
  {
    key: "more",
    text: "Tap <more/> <b>View More</b>",
    shot: moreShot,
    height: 638
  },
  {
    key: "add",
    text: "Tap <add/> <b>Add to Home Screen</b>",
    shot: addHomeShot,
    height: 345
  },
  {
    key: "confirm",
    text: "Keep <b>Open as Web App</b> on, then tap <b>Add</b>",
    shot: addShot,
    height: 504
  },
  {
    key: "done",
    text: "Then open Ministry Mapper from your Home Screen",
    shot: doneShot,
    height: 339
  }
];

const InstallGuide = NiceModal.create(() => {
  const { t } = useTranslation();
  const { dialogProps, contentProps, hide } = useBaseUiDialog();
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setCurrent(api.selectedScrollSnap());
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  const isLast = current === steps.length - 1;
  const goTo = (index: number) => {
    setCurrent(index);
    api?.scrollTo(index);
  };

  return (
    <ResponsiveDialog {...dialogProps}>
      <ResponsiveDialogContent {...contentProps}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {t("install.add", "Add to Home Screen")}
          </ResponsiveDialogTitle>
          <p className="text-sm text-muted-foreground tabular-nums">
            {t("install.guide.progress", "Step {{step}} of {{total}}", {
              step: current + 1,
              total: steps.length
            })}
          </p>
        </ResponsiveDialogHeader>
        <Carousel setApi={setApi}>
          <CarouselContent>
            {steps.map(({ key, text, shot, height }) => (
              <CarouselItem key={key} className="space-y-3">
                <p className="text-base">
                  <Trans
                    t={t}
                    i18nKey={`install.guide.${key}`}
                    defaults={text}
                    components={parts}
                  />
                </p>
                <img
                  src={shot}
                  alt=""
                  width={640}
                  height={height}
                  className="w-full rounded-lg border"
                />
                {key === "menu" && (
                  <p className="text-sm text-muted-foreground">
                    <Trans
                      t={t}
                      i18nKey="install.guide.older"
                      defaults="Older iPhone? Tap <share/> <b>Share</b> or ⋯ at the bottom, then <b>Add to Home Screen</b>."
                      components={parts}
                    />
                  </p>
                )}
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
        <ResponsiveDialogFooter>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={current === 0}
              onClick={() => goTo(current - 1)}
            >
              {t("install.guide.back", "Back")}
            </Button>
            <Button
              type="button"
              size="lg"
              onClick={() => (isLast ? hide() : goTo(current + 1))}
            >
              {isLast
                ? t("common.done", "Done")
                : t("install.guide.next", "Next")}
            </Button>
          </div>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
});

export default InstallGuide;
