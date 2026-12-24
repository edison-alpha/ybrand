/** Cookie for a year: this browser has finished the welcome screens, so signing in skips the setup. */
export const WELCOMED = "ybrand-welcomed";
/** Cookie until the browser closes: past the welcome screens on this visit. Read by the home page on the server. */
export const INSIDE = "ybrand-inside";
/** The welcome screens for someone who asks for them, signed in or not: the logo leads here, and so does signing out. */
export const SHOW_WELCOME = "/welcome?show";

export function enterApp() {
  document.cookie = `${WELCOMED}=1; path=/; max-age=31536000; samesite=lax`;
  document.cookie = `${INSIDE}=1; path=/; samesite=lax`;
}

export function leaveApp() {
  document.cookie = `${INSIDE}=; path=/; max-age=0; samesite=lax`;
}
