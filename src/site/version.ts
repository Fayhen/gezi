import { GITHUB_URL } from '@/i18n/brand';

export const APP_VERSION = __GEZI_VERSION__;
export const BUILD_COMMIT = __GEZI_COMMIT__;
export const BUILD_ID = `${APP_VERSION}+${BUILD_COMMIT}`;
export const RELEASES_URL = `${GITHUB_URL}/releases`;
export const CURRENT_RELEASE_URL = `${RELEASES_URL}/tag/v${APP_VERSION}`;
