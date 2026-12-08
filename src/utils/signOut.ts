import { MY_LINKS_KEY, PUBLISHER_ACCOUNT_KEY } from "./constants";
import { cleanupSession } from "./pocketbase";
import { turnOffPush } from "./push";
import { safeStorage } from "./safeStorage";

// The device's notifications go first, so the next person on a shared phone
// does not get this account's maps; a slow backend does not hold sign-out up.
const signOut = async () => {
  await Promise.race([
    turnOffPush().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 3000))
  ]);
  safeStorage.remove(MY_LINKS_KEY);
  safeStorage.remove(PUBLISHER_ACCOUNT_KEY);
  cleanupSession();
};

export default signOut;
