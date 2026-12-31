/** The only file here that knows which app it is in. Fill it in first. */
export const APP = {
  name: "App name",
  /** Under the icon on the home screen, at most 12 characters. */
  shortName: "App",
  /** Language of the texts in this folder when nothing else is chosen. */
  language: "sv" as "sv" | "en",
  timeZone: "Europe/Stockholm",
  /** The page signed-out visitors start on, and the sign-in page. */
  home: "/",
  signIn: "/auth",
};

/** The app's own logo, or its name until there is one. Shown in the header and on the legal pages. */
export function Logo() {
  return <span className="fd-logo">{APP.name}</span>;
}
