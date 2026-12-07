import { connection } from "next/server";
import { getDb, queryAll, queryOne } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";

export interface PricingPlanRow {
  id: string;
  slug: string;
  name: string;
  target_customer: string;
  monthly_price: number;
  annual_price: number;
  self_hosted_price: number;
  setup_fee: number;
  student_limit: number;
  staff_limit: number;
  storage_gb: number;
  support_sla: string;
  included_modules_json: string;
  features_json: string;
  is_featured: number;
  is_active: number;
  sort_order: number;
}

export interface CmsBlockRow {
  block_key: string;
  section: string;
  title: string;
  subtitle: string;
  payload_json: string;
}

export async function getMarketingCatalog() {
  await connection();
  await ensureSeeded();
  const db = getDb();
  const hero = queryOne<CmsBlockRow>(db, `SELECT block_key, section, title, subtitle, payload_json FROM cms_blocks WHERE block_key = 'homepage_hero'`);
  const plans = queryAll<PricingPlanRow>(db, `SELECT * FROM pricing_plans WHERE is_active = 1 ORDER BY sort_order ASC`);
  const posts = queryAll<{
    id: string; slug: string; title: string; category: string; summary: string; content: string; reading_minutes: number; created_at: string;
  }>(db, `SELECT * FROM blog_posts WHERE published = 1 ORDER BY created_at DESC`);
  const caseStudies = queryAll<{
    id: string; slug: string; institution_name: string; institution_type: string; is_illustrative: number; summary: string; before_json: string; after_json: string; time_saved_label: string;
  }>(db, `SELECT * FROM case_studies WHERE published = 1`);
  const helpArticles = queryAll<{
    id: string; slug: string; role_audience: string; category: string; title: string; content: string; sort_order: number;
  }>(db, `SELECT * FROM help_articles ORDER BY sort_order ASC`);
  const roadmap = queryAll<{
    id: string; title: string; category: string; description: string; status: string; votes_count: number;
  }>(db, `SELECT * FROM roadmap_items ORDER BY votes_count DESC`);

  return { hero, plans, posts, caseStudies, helpArticles, roadmap };
}
