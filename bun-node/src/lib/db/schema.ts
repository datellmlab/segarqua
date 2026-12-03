import { pgTable, text, integer, boolean, timestamp, serial, varchar } from "drizzle-orm/pg-core";

/** Skema Neon Postgres (Drizzle). Migrasi SQL ada di drizzle/0001_init.sql. */
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  category: varchar("category", { length: 20 }).notNull(),
  price: integer("price").notNull(), // Rupiah
  stock: integer("stock").notNull().default(0),
  unit: varchar("unit", { length: 20 }).notNull().default("porsi"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: varchar("phone", { length: 30 }).notNull().default(""),
  address: text("address").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow(),
});
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderCode: varchar("order_code", { length: 30 }).notNull().unique(),
  clientUuid: varchar("client_uuid", { length: 64 }).unique(), // idempotency offline-sync
  customerId: integer("customer_id").references(() => customers.id),
  customerName: text("customer_name").notNull(),
  deliveryAddress: text("delivery_address").notNull(),
  paymentMethod: varchar("payment_method", { length: 20 }).notNull().default("Tunai"),
  subtotal: integer("subtotal").notNull(),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  total: integer("total").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  whatsappUrl: text("whatsapp_url"),
  createdAt: timestamp("created_at").defaultNow(),
});
export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id).notNull(),
  productSlug: varchar("product_slug", { length: 120 }).notNull(),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  price: integer("price").notNull(),
  subtotal: integer("subtotal").notNull(),
});
export const deliveries = pgTable("deliveries", {
  id: varchar("id", { length: 64 }).primaryKey(), // clientUuid juga dipakai sebagai id
  customerName: text("customer_name").notNull(),
  address: text("address").notNull(),
  gallons: integer("gallons").notNull(),
  paymentMethod: varchar("payment_method", { length: 20 }).notNull(),
  delivered: varchar("delivered", { length: 10 }).notNull().default("belum"),
  verified: boolean("verified").notNull().default(false),
  buyerPin: varchar("buyer_pin", { length: 4 }).notNull(),
  photoRef: text("photo_ref"),
  paid: varchar("paid", { length: 10 }).notNull().default("belum"),
  cashReceived: integer("cash_received").notNull().default(0),
  driverId: varchar("driver_id", { length: 64 }).notNull().default("driver-1"),
  closedDay: varchar("closed_day", { length: 10 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
export const syncLog = pgTable("sync_log", {
  clientUuid: varchar("client_uuid", { length: 64 }).primaryKey(),
  opType: varchar("op_type", { length: 40 }).notNull(),
  deviceId: varchar("device_id", { length: 64 }).notNull().default(""),
  appliedAt: timestamp("applied_at").defaultNow(),
});
