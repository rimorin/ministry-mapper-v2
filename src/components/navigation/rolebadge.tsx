import { Badge } from "@/components/ui/badge";
import { USER_ACCESS_LEVELS } from "../../utils/constants";
import { UserRoleBadgeProps } from "../../utils/interface";
import { useTranslation } from "react-i18next";

const UserRoleBadge = ({ role }: UserRoleBadgeProps) => {
  const { t } = useTranslation();

  if (!role) return <Badge variant="secondary">?</Badge>;

  switch (role) {
    // Only Admin is filled with the brand colour; the others step down, and none
    // borrows a feedback colour such as success, which means "it worked".
    case USER_ACCESS_LEVELS.PUBLISHER.CODE:
      return <Badge variant="outline">{t("user.roles.publisher")}</Badge>;
    case USER_ACCESS_LEVELS.READ_ONLY.CODE:
      return (
        <Badge variant="outline" className="text-muted-foreground">
          {t("user.roles.readOnly")}
        </Badge>
      );
    case USER_ACCESS_LEVELS.CONDUCTOR.CODE:
      return <Badge variant="secondary">{t("user.roles.conductor")}</Badge>;
    case USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE:
      return <Badge>{t("user.roles.administrator")}</Badge>;
    default:
      return <Badge variant="secondary">?</Badge>;
  }
};

export default UserRoleBadge;
