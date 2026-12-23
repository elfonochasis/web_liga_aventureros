export type Role = "admin" | "director" | "jugador";
export type HeroStatus = "activo" | "retirado" | "caido";
export type LeagueStatus = "borrador" | "inscripcion" | "en_curso" | "finalizada";
export type ReportStatus = "pendiente" | "validado" | "rechazado";
export type EntryStatus = "pendiente" | "aprobada" | "rechazada";
export type DirectorRequestStatus = "pendiente" | "aprobada" | "rechazada";
export type AdventureStatus = "borrador" | "publicada" | "archivada";
export type AssignmentStatus = "enviada" | "aceptada" | "jugada" | "reportada";
export type GameSystemId = "aventuras" | "cronicas";
export type InventoryKind = "weapon" | "armor" | "shield" | "gear" | "magic" | "custom";

export interface Profile {
  id: string;
  display_name: string;
  role: Role;
  avatar_url: string | null;
  bio: string | null;
  karma: number;
  created_at: string;
}

export type LeagueFormat = "temporada" | "oneshot";

export interface League {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  game_system: string | null;
  rules: string | null;
  hero_creation_guidelines: string | null;
  periodicity: string | null;
  prizes: string | null;
  max_level: number | null;
  starts_on: string | null;
  ends_on: string | null;
  status: LeagueStatus;
  banner_url: string | null;
  points_per_enemy: number;
  points_per_gold: number;
  points_per_xp: number;
  points_per_mission: number;
  death_penalty: number;
  format: LeagueFormat;
  max_groups: number | null;
  min_heroes_per_group: number | null;
  max_heroes_per_group: number | null;
  registration_closes_on: string | null;
  allow_late_join: boolean;
  require_validated_heroes: boolean;
  scoring_notes: string | null;
  shop_enabled: boolean;
  shop_buy_rate: number;
  shop_sell_rate: number;
  shop_buy_variance_pct: number;
  shop_sell_variance_pct: number;
  /** Nivel al forjar héroes para esta liga. */
  starting_level: number;
  /** Admitir héroes no forjados para esta liga / con historial externo. */
  allow_external_heroes: boolean;
  allowed_class_ids: string[] | null;
  allowed_species_ids: string[] | null;
  allowed_alignments: string[] | null;
  attr_methods: string[];
  equipment_mode: "free" | "packs";
  created_at: string;
}

export interface LeagueEquipmentPackItem {
  catalog_id?: string | null;
  name: string;
  kind: string;
  qty?: number;
  equipped?: boolean;
}

export interface LeagueEquipmentPack {
  id: string;
  league_id: string;
  name: string;
  description: string | null;
  gold: number;
  items: LeagueEquipmentPackItem[];
  class_ids: string[] | null;
  active: boolean;
  sort_index: number;
  created_at: string;
}

export interface LeagueShopListing {
  id: string;
  league_id: string;
  catalog_item_id: string | null;
  name: string;
  kind: string;
  base_price: number;
  stock: number | null;
  source: "admin" | "player_sale";
  sold_by_hero_id: string | null;
  stats: Record<string, unknown>;
  active: boolean;
  created_at: string;
}

/** Entrada del motor de recompensas de una variante. */
export type AdventureRewardKind = "gold" | "xp" | "item" | "other";

export interface AdventureReward {
  kind: AdventureRewardKind;
  amount?: number;
  catalog_id?: string | null;
  name?: string;
  qty?: number;
  notes?: string;
}

export interface Adventure {
  id: string;
  league_id: string;
  title: string;
  summary: string | null;
  description: string | null;
  /** Texto corto para jugadores despachados. */
  player_brief: string | null;
  briefing: string | null;
  pdf_path: string | null;
  pdf_url: string | null;
  status: AdventureStatus;
  difficulty: number;
  recommended_level: string | null;
  available_from: string | null;
  available_until: string | null;
  order_index: number;
  map_x: number | null;
  map_y: number | null;
  map_label: string | null;
  points_multiplier: number;
  estimated_sessions: number | null;
  director_notes: string | null;
  tags: string[];
}

export interface AdventureVariant {
  id: string;
  adventure_id: string;
  name: string;
  sort_index: number;
  briefing: string | null;
  rewards: AdventureReward[];
  rewards_notes: string | null;
  director_notes: string | null;
  pdf_path: string | null;
  pdf_url: string | null;
  active: boolean;
  created_at: string;
}

export interface AdventureAssignment {
  id: string;
  adventure_id: string;
  group_id: string;
  league_id: string;
  status: AssignmentStatus;
  assigned_at: string;
  assigned_by: string | null;
  notes: string | null;
  variant_id: string | null;
}

export interface Group {
  id: string;
  /** Identificador público URL (`/grupos/{slug}`). */
  slug: string;
  name: string;
  motto: string | null;
  description: string | null;
  emblem_url: string | null;
  director_id: string;
  region: string | null;
  province: string | null;
  city: string | null;
  is_online: boolean;
  created_at: string;
}

export interface MissionFeedback {
  id: string;
  report_id: string;
  group_id: string;
  league_id: string;
  adventure_id: string;
  author_id: string;
  role: "director" | "player";
  rating: number;
  difficulty_felt: number | null;
  duration_hours: number | null;
  body: string | null;
  created_at: string;
}

export interface LeagueFeedback {
  id: string;
  league_id: string;
  author_id: string;
  role: "director" | "player";
  rating: number;
  body: string | null;
  created_at: string;
}

export interface Hero {
  id: string;
  /** Identificador público URL (`/heroes/{slug}`). */
  slug: string;
  owner_id: string;
  group_id: string | null;
  name: string;
  ancestry: string | null;
  class: string | null;
  level: number;
  alignment: string | null;
  portrait_url: string | null;
  backstory: string | null;
  status: HeroStatus;
  validated: boolean;
  validated_at: string | null;
  retired_at: string | null;
  died_at: string | null;
  death_cause: string | null;
  epitaph: string | null;
  created_at: string;
  game_system: GameSystemId;
  attr_str: number;
  attr_dex: number;
  attr_con: number;
  attr_int: number;
  attr_wis: number;
  attr_cha: number;
  hp: number;
  hp_max: number;
  ac: number | null;
  xp: number;
  gold: number;
  deity: string | null;
  appearance: string | null;
  sheet: Record<string, unknown>;
}

export interface HeroInventoryItem {
  id: string;
  hero_id: string;
  catalog_id: string | null;
  name: string;
  kind: InventoryKind;
  qty: number;
  equipped: boolean;
  /** Hueco de la hoja clásica; nulo si está en la mochila o aún no se guardó. */
  equip_slot?: string | null;
  notes: string | null;
  stats: Record<string, unknown>;
}

export interface HeroSpellRow {
  id: string;
  hero_id: string;
  catalog_id: string;
  prepared: boolean;
  notes: string | null;
}

export interface MissionReport {
  id: string;
  /** Identificador público URL (`/gestas/{slug}`). */
  slug: string;
  league_id: string;
  adventure_id: string;
  group_id: string;
  played_on: string;
  summary: string | null;
  status: ReportStatus;
  validated_at: string | null;
  review_notes: string | null;
  created_at: string;
}

export interface ReportResult {
  id: string;
  report_id: string;
  hero_id: string;
  enemies_defeated: number;
  treasure_gold: number;
  xp_gained: number;
  level_after: number | null;
  /** Nivel del héroe justo antes de validar este informe (para revertir al anular). */
  level_before: number | null;
  died: boolean;
  death_cause: string | null;
  notable_deed: string | null;
}

/** Solicitud de rango Director de Juego, decidida por el Gran Maestre. */
export interface DirectorRequest {
  id: string;
  user_id: string;
  motivation: string | null;
  status: DirectorRequestStatus;
  created_at: string;
  decided_at: string | null;
  decided_by: string | null;
  decision_note: string | null;
}

export interface Chronicle {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  cover_url: string | null;
  league_id: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
}

export interface HeroStats {
  league_id: string;
  hero_id: string;
  hero_slug: string;
  hero_name: string;
  class: string | null;
  ancestry: string | null;
  level: number;
  status: HeroStatus;
  portrait_url: string | null;
  group_id: string;
  group_slug: string;
  group_name: string;
  missions: number;
  enemies_defeated: number;
  treasure_gold: number;
  xp_gained: number;
  died: boolean;
  points: number;
}

export interface GroupStats {
  league_id: string;
  group_id: string;
  group_slug: string;
  group_name: string;
  motto: string | null;
  emblem_url: string | null;
  missions: number;
  enemies_defeated: number;
  treasure_gold: number;
  xp_gained: number;
  fallen: number;
  points: number;
}

export type RecruitmentKind = "company_seeking_players" | "player_seeking_table";
export type RecruitmentModality = "online" | "presencial" | "ambas";
export type RecruitmentStatus = "abierto" | "cerrado";

export interface RecruitmentPost {
  id: string;
  author_id: string;
  kind: RecruitmentKind;
  group_id: string | null;
  modality: RecruitmentModality;
  region: string | null;
  province: string | null;
  city: string | null;
  title: string;
  body: string | null;
  slots_needed: number | null;
  contact_note: string | null;
  status: RecruitmentStatus;
  expires_on: string | null;
  created_at: string;
}

export interface FallenHero {
  id: string;
  slug: string;
  name: string;
  class: string | null;
  ancestry: string | null;
  level: number;
  portrait_url: string | null;
  died_at: string | null;
  death_cause: string | null;
  epitaph: string | null;
  created_at: string;
  player_name: string;
  group_id: string | null;
  group_slug: string | null;
  group_name: string | null;
  adventure_title: string | null;
  league_name: string | null;
  league_slug: string | null;
}
