import { relations } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { generateRedeemCode } from "../utils/redeem-code.js";

export const USER_ROLE_VALUES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLE_VALUES)[number];

export const AUTH_PROVIDER_VALUES = ["credentials", "google"] as const;
export type AuthProvider = (typeof AUTH_PROVIDER_VALUES)[number];

export const ORDER_STATUS_VALUES = [
  "waiting_payment",
  "waiting_verification",
  "accepted",
  "ready_for_pickup",
  "completed",
  "rejected",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUS_VALUES)[number];

export const LOG_CREATED_BY_VALUES = ["user", "admin", "system"] as const;
export type LogCreatedBy = (typeof LOG_CREATED_BY_VALUES)[number];

/**
 * Core ERD + BetterAuth User Table
 */
export const user = sqliteTable(
  "user",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull().unique(),
    password: text("password"),
    full_name: text("full_name").notNull(),
    phone_number: text("phone_number"),
    provider: text("provider", { enum: AUTH_PROVIDER_VALUES })
      .notNull()
      .default("credentials"),
    role: text("role", { enum: USER_ROLE_VALUES }).notNull().default("user"),

    // BetterAuth core metadata fields (snake_case mapped)
    email_verified: integer("email_verified", { mode: "boolean" })
      .notNull()
      .default(false),
    image: text("image"),
    created_at: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updated_at: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index("user_email_idx").on(table.email)],
);

/**
 * Core ERD + BetterAuth Session Table (`user_session`)
 */
export const user_session = sqliteTable(
  "user_session",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    user_id: integer("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    refresh_token: text("refresh_token").unique(),
    session_token: text("session_token").notNull().unique(),

    // BetterAuth core session metadata fields (snake_case mapped)
    expires_at: integer("expires_at", { mode: "timestamp" }).notNull(),
    ip_address: text("ip_address"),
    user_agent: text("user_agent"),
    created_at: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updated_at: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("user_session_user_id_idx").on(table.user_id),
    index("user_session_token_idx").on(table.session_token),
  ],
);

/**
 * BetterAuth Account Table (stores credential password hash & OAuth tokens per provider)
 */
export const account = sqliteTable(
  "account",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    account_id: text("account_id").notNull(),
    provider_id: text("provider_id").notNull(),
    user_id: integer("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    access_token: text("access_token"),
    refresh_token: text("refresh_token"),
    id_token: text("id_token"),
    access_token_expires_at: integer("access_token_expires_at", {
      mode: "timestamp",
    }),
    refresh_token_expires_at: integer("refresh_token_expires_at", {
      mode: "timestamp",
    }),
    scope: text("scope"),
    password: text("password"),
    created_at: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updated_at: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("account_user_id_idx").on(table.user_id),
    index("account_provider_account_idx").on(table.provider_id, table.account_id),
  ],
);

/**
 * BetterAuth Verification Table (used for OAuth state, email verification, password reset)
 */
export const verification = sqliteTable(
  "verification",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expires_at: integer("expires_at", { mode: "timestamp" }).notNull(),
    created_at: integer("created_at", { mode: "timestamp" }).$defaultFn(
      () => new Date(),
    ),
    updated_at: integer("updated_at", { mode: "timestamp" }).$defaultFn(
      () => new Date(),
    ),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

/**
 * Product Table
 */
export const product = sqliteTable("product", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: real("price").notNull(),
  shirts: integer("shirts", { mode: "boolean" }).notNull().default(false),
  long_sleeve: integer("long_sleeve", { mode: "boolean" })
    .notNull()
    .default(false),
});

/**
 * Product Detail Table (Cloudflare Storage URLs)
 */
export const product_detail = sqliteTable(
  "product_detail",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    product_id: integer("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    image_url: text("image_url", { mode: "json" }).$type<string[]>().notNull(),
    thumbnail_url: text("thumbnail_url").notNull(),
  },
  (table) => [index("product_detail_product_id_idx").on(table.product_id)],
);

/**
 * Product Sizing Table
 */
export const product_sizing = sqliteTable(
  "product_sizing",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    product_id: integer("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    size: text("size").notNull(),
    additional_price: real("additional_price"),
  },
  (table) => [index("product_sizing_product_id_idx").on(table.product_id)],
);

/**
 * Cart Table
 */
export const cart = sqliteTable(
  "cart",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    user_id: integer("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    product_id: integer("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    long_sleeve: integer("long_sleeve", { mode: "boolean" })
      .notNull()
      .default(false),
    include_shirt: integer("include_shirt", { mode: "boolean" })
      .notNull()
      .default(false),
    jersey_size: text("jersey_size").notNull(),
    jersey_name: text("jersey_name").notNull(),
    jersey_number: integer("jersey_number").notNull(),
    quantity: integer("quantity").notNull().default(1),
  },
  (table) => [
    index("cart_user_id_idx").on(table.user_id),
    index("cart_product_id_idx").on(table.product_id),
  ],
);

/**
 * Order Table
 */
export const order = sqliteTable(
  "order",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    user_id: integer("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    created_at: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updated_at: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    status: text("status", { enum: ORDER_STATUS_VALUES })
      .notNull()
      .default("waiting_payment"),
    total_price: real("total_price").notNull(),
    evidence_link: text("evidence_link"),
    redeem_code: text("redeem_code")
      .notNull()
      .unique()
      .$defaultFn(() => generateRedeemCode()),
    reject_reason: text("reject_reason"),
  },
  (table) => [
    index("order_user_id_idx").on(table.user_id),
    index("order_status_idx").on(table.status),
  ],
);

/**
 * Order Detail Table
 */
export const order_detail = sqliteTable(
  "order_detail",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    product_id: integer("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "restrict" }),
    order_id: integer("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    long_sleeve: integer("long_sleeve", { mode: "boolean" })
      .notNull()
      .default(false),
    include_shirt: integer("include_shirt", { mode: "boolean" })
      .notNull()
      .default(false),
    jersey_size: text("jersey_size").notNull(),
    jersey_name: text("jersey_name").notNull(),
    jersey_number: integer("jersey_number").notNull(),
    notes: text("notes"),
    quantity: integer("quantity").notNull().default(1),
  },
  (table) => [
    index("order_detail_order_id_idx").on(table.order_id),
    index("order_detail_product_id_idx").on(table.product_id),
  ],
);

/**
 * Log Product / Order Status History Table
 */
export const log_product = sqliteTable(
  "log_product",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    order_id: integer("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    created_at: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    created_by: text("created_by", { enum: LOG_CREATED_BY_VALUES }).notNull(),
    status: text("status", { enum: ORDER_STATUS_VALUES }).notNull(),
  },
  (table) => [index("log_product_order_id_idx").on(table.order_id)],
);

/**
 * Sponsor Table
 */
export const sponsor = sqliteTable("sponsor", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  url_image: text("url_image"),
});

/**
 * Drizzle Relations
 */
export const userRelations = relations(user, ({ many }) => ({
  sessions: many(user_session),
  accounts: many(account),
  carts: many(cart),
  orders: many(order),
}));

export const userSessionRelations = relations(user_session, ({ one }) => ({
  user: one(user, {
    fields: [user_session.user_id],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.user_id],
    references: [user.id],
  }),
}));

export const productRelations = relations(product, ({ many }) => ({
  details: many(product_detail),
  sizings: many(product_sizing),
  carts: many(cart),
  order_details: many(order_detail),
}));

export const productDetailRelations = relations(product_detail, ({ one }) => ({
  product: one(product, {
    fields: [product_detail.product_id],
    references: [product.id],
  }),
}));

export const productSizingRelations = relations(product_sizing, ({ one }) => ({
  product: one(product, {
    fields: [product_sizing.product_id],
    references: [product.id],
  }),
}));

export const cartRelations = relations(cart, ({ one }) => ({
  user: one(user, {
    fields: [cart.user_id],
    references: [user.id],
  }),
  product: one(product, {
    fields: [cart.product_id],
    references: [product.id],
  }),
}));

export const orderRelations = relations(order, ({ one, many }) => ({
  user: one(user, {
    fields: [order.user_id],
    references: [user.id],
  }),
  details: many(order_detail),
  logs: many(log_product),
}));

export const orderDetailRelations = relations(order_detail, ({ one }) => ({
  order: one(order, {
    fields: [order_detail.order_id],
    references: [order.id],
  }),
  product: one(product, {
    fields: [order_detail.product_id],
    references: [product.id],
  }),
}));

export const logProductRelations = relations(log_product, ({ one }) => ({
  order: one(order, {
    fields: [log_product.order_id],
    references: [order.id],
  }),
}));

export const schema = {
  user,
  user_session,
  account,
  verification,
  product,
  product_detail,
  product_sizing,
  cart,
  order,
  order_detail,
  log_product,
  sponsor,
  userRelations,
  userSessionRelations,
  accountRelations,
  productRelations,
  productDetailRelations,
  productSizingRelations,
  cartRelations,
  orderRelations,
  orderDetailRelations,
  logProductRelations,
};

export type UserRecord = typeof user.$inferSelect;
export type NewUserRecord = typeof user.$inferInsert;
export type UserSessionRecord = typeof user_session.$inferSelect;
export type AccountRecord = typeof account.$inferSelect;
