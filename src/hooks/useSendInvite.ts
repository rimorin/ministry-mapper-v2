import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast-manager";
import useNotification from "./useNotification";
import { UserModalProps } from "../utils/interface";
import { callFunction } from "../utils/pocketbase";

type Invite = Pick<
  UserModalProps,
  "congregation" | "email" | "name" | "role"
> & { groups?: string[] };

/**
 * Invites someone by email, or again if they have not signed in yet, and says
 * how it went. The invitation stands even when its email could not be sent.
 */
export default function useSendInvite() {
  const { t } = useTranslation();
  const { notifyError, notifySuccess } = useNotification();

  return async (invite: Invite) => {
    const { email } = invite;
    // An earlier failure stays on screen until closed; this try answers it.
    toast.close("app-error");
    const { emailed } = await callFunction("/user/invite", {
      method: "POST",
      body: invite,
      requestKey: `invite-user-${email}`
    });
    if (emailed) {
      notifySuccess(
        t(
          "user.invited",
          "Invitation sent to {{email}}. It ends in 14 days if they don't sign in.",
          { email }
        )
      );
    } else {
      notifyError(
        t(
          "user.inviteEmailFailed",
          "The invitation email to {{email}} could not be sent. They are on the member list: open them there and tap “Send invitation again”.",
          { email }
        )
      );
    }
  };
}
