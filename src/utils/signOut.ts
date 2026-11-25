import { cleanupSession } from "./pocketbase";
import { releasePush } from "./push";

const signOut = async () => {
  await releasePush();
  cleanupSession();
};

export default signOut;
