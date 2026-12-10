import { db } from "~/db";
import { getLandingPage, type Db } from "./lib/landing-page";

export type {
  FeaturedCourse,
  LandingPage,
  LandingStats,
  Topic,
} from "./lib/landing-page";

/**
 * What the landing page at `/` shows, bound to a database. The app uses
 * `landingPage`; tests build their own against a test database.
 */
export function createLandingPage(database: Db) {
  return {
    /**
     * The newest published courses, the six busiest topics with a published
     * course, and the catalogue totals across every topic. Drafts and
     * archived courses never count.
     */
    get() {
      return getLandingPage(database);
    },
  };
}

export const landingPage = /* @__PURE__ */ createLandingPage(db);
