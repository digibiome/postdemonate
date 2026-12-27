/**
 * Runs once per page load, on every page. It tells the server that this browser's profile, if it
 * has one, is still in use, and renews its session. It never creates a profile.
 */
void fetch('/api/auth/get-session').catch(() => {
  // Offline, or the page was left. The next visit counts instead.
});
