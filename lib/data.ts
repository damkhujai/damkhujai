import type { CategoryId, Seller } from "@/lib/sellers";

/**
 * Everything on the site is plain data that the admin portal edits. It is all local, fake data:
 * the data lives in the browser (localStorage) and can be exported to data/site.json to publish it for everyone.
 */
export type Shop = Omit<Seller, "rating" | "reviewCount"> & {
  createdAt: number;
  hidden?: boolean;
  /** Fake/typed-in rating. Leave empty to use the average of the shop's reviews. */
  ratingOverride?: number | null;
  /** Fake/typed-in review count. Leave empty to use the number of reviews. */
  countOverride?: number | null;
  ownerId?: string;
  fake?: boolean;
};

export type Review = { id: string; shopId: string; author: string; rating: number; comment?: string; createdAt: number; fake?: boolean };
export type Member = { id: string; name: string; area?: string; /** portrait shown on the leaderboard (lib/profiles.ts) */ avatar?: string; /** custom title shown instead of the automatic one */ title?: string; fake?: boolean };
export type ContribKind = "shop" | "review" | "rating" | "bonus";
export type Contribution = { id: string; memberId: string; kind: ContribKind; shopId?: string; count: number; pts: number; ts: number; note?: string; fake?: boolean };
export type Page = { id: string; slug: string; title: string; body: string; showInNav: boolean; published: boolean; updatedAt: number };
export type Settings = {
  tagline: string;
  /** vendor-type ids shown directly in the map's Filter drawer; the rest sit behind "See more" */
  visibleSubtypes: string[];
  /** Google place filters shown in the drawer */
  visibleGoogle: string[];
  /** show the "See more" button for the vendor types that are not selected */
  showSeeMore: boolean;
  /** extra line shown on the leaderboard (optional) */
  leaderboardNote: string;
};

/** The sponsored banner under the map. Only the leaderboard's weekly #1 (the "hero") can use it, for the week after they win. */
export type Ad = { enabled: boolean; ownerId: string; brand: string; headline: string; text: string; cta: string; link: string; emoji: string; accent: string };

export type SiteData = {
  rev: number;
  ad: Ad;
  settings: Settings;
  shops: Shop[];
  reviews: Review[];
  members: Member[];
  contributions: Contribution[];
  pages: Page[];
};

export type { CategoryId };
