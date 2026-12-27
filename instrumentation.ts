import { reportSettingProblems } from '@/system/settings';

/** Next.js calls this once when the server starts. */
export function register() {
  reportSettingProblems();
}
