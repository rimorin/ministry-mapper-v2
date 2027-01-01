import { useFlags } from "launchdarkly-react-client-sdk";

/**
 * Whether an administrator of the active congregation may add someone by
 * their email address before they have an account. Without the LaunchDarkly
 * provider useFlags() returns {} and it stays off.
 */
export default function useMemberInviteEnabled() {
  const { enableMemberInvite } = useFlags();
  return enableMemberInvite === true;
}
