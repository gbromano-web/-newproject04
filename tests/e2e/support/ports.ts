export const SITE_PORT = Number(process.env.AUTH_TEST_SITE_PORT || 3210);
export const AUTH_PORT = Number(process.env.AUTH_TEST_AUTH_PORT || 54329);
export const DB_PORT = Number(process.env.AUTH_TEST_DB_PORT || 54330);
export const CRM_PORT = Number(process.env.AUTH_TEST_CRM_PORT || 54331);
export const BASE_URL = `http://localhost:${SITE_PORT}`;
/** Shared by the site and the CRM (stand-in) for the one-click connection. */
export const PORTAL_SECRET = "only-for-tests-0123456789-0123456789";
