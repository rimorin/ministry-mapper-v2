import { cleanupSession } from "./pocketbase";
import { turnOffPush } from "./push";

const PUSH_RELEASE_WAIT_MS = 3000;

// The device's notifications go first, so the next person on a shared phone
// does not get this account's maps; a slow backend does not hold sign-out up.
const signOut = async () => {
  await Promise.race([
    turnOffPush().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, PUSH_RELEASE_WAIT_MS))
  ]);
  cleanupSession();
};

export default signOut;
