// The backend stores emails in lowercase, and PocketBase looks them up letter
// for letter: a capital sends a reset or verification email to no one.
const normalizeEmail = (email: string) => email.trim().toLowerCase();

export default normalizeEmail;
