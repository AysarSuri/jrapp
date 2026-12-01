import { sql } from "drizzle-orm";
import { pgTable, text, serial, integer, timestamp, numeric, varchar, boolean, jsonb, date, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const addresses = pgTable("addresses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const supplierAddresses = pgTable("supplier_addresses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const units = pgTable("units", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  nameEn: text("name_en").notNull().default(""),
  nameKu: text("name_ku").notNull().default(""),
  nameTr: text("name_tr").notNull().default(""),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  nameEn: text("name_en"),
  nameKu: text("name_ku"),
  nameTr: text("name_tr"),
});

export type Category = typeof categories.$inferSelect;

export const categoryGroups = pgTable("category_groups", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").notNull(),
  name: text("name").notNull(),
  nameEn: text("name_en"),
  nameKu: text("name_ku"),
  nameTr: text("name_tr"),
});

export type CategoryGroup = typeof categoryGroups.$inferSelect;

export const transferOffices = pgTable("transfer_offices", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  oldDebtUsd: numeric("old_debt_usd").notNull().default("0"),
  oldDebtIqd: numeric("old_debt_iqd").notNull().default("0"),
  note: text("note").default(""),
});

export const banks = pgTable("banks", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  oldDebtUsd: numeric("old_debt_usd").notNull().default("0"),
  oldDebtIqd: numeric("old_debt_iqd").notNull().default("0"),
  note: text("note").default(""),
});

export const customsClearances = pgTable("customs_clearances", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  oldDebtUsd: numeric("old_debt_usd").notNull().default("0"),
  oldDebtIqd: numeric("old_debt_iqd").notNull().default("0"),
});

export const warehouses = pgTable("warehouses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const representatives = pgTable("representatives", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  mobile: text("mobile"),
  agreementType: text("agreement_type").notNull().default("commission"),
  debtUsd: numeric("debt_usd").notNull().default("0"),
  debtIqd: numeric("debt_iqd").notNull().default("0"),
  hidden: integer("hidden").notNull().default(0),
});

export type Representative = typeof representatives.$inferSelect;

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull().default(""),
  mobile: text("mobile").default(""),
  role: text("role").notNull(), // 'admin', 'user', 'sales_rep'
  isActive: integer("is_active").notNull().default(1),
  permissions: text("permissions").array().default([]),
  detailedPermissions: jsonb("detailed_permissions").default({}),
  lastLoginAt: timestamp("last_login_at"),
  lastLogoutAt: timestamp("last_logout_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  branchId: integer("branch_id"), // null = no branch restriction (admin)
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  code: text("code").unique(),
  barcode: text("barcode").notNull().unique(),
  name: text("name").notNull().unique(),
  nameEn: text("name_en").notNull().default(""),
  category: text("category").notNull(),
  groupName: text("group_name"),
  bigUnitPriceUsd: numeric("big_unit_price_usd").notNull(),
  bigUnitPriceIqd: numeric("big_unit_price_iqd").notNull(),
  smallUnitPriceUsd: numeric("small_unit_price_usd").notNull(),
  smallUnitPriceIqd: numeric("small_unit_price_iqd").notNull(),
  bigUnitBuyPriceUsd: numeric("big_unit_buy_price_usd").notNull().default("0"),
  bigUnitBuyPriceIqd: numeric("big_unit_buy_price_iqd").notNull().default("0"),
  smallUnitBuyPriceUsd: numeric("small_unit_buy_price_usd").notNull().default("0"),
  smallUnitBuyPriceIqd: numeric("small_unit_buy_price_iqd").notNull().default("0"),
  bigUnitWholesalePriceUsd: numeric("big_unit_wholesale_price_usd").notNull().default("0"),
  bigUnitWholesalePriceIqd: numeric("big_unit_wholesale_price_iqd").notNull().default("0"),
  smallUnitWholesalePriceUsd: numeric("small_unit_wholesale_price_usd").notNull().default("0"),
  smallUnitWholesalePriceIqd: numeric("small_unit_wholesale_price_iqd").notNull().default("0"),
  minStock: integer("min_stock").notNull().default(0),
  dinarPerDollar: numeric("dinar_per_dollar").notNull().default("0"), // IQD per 1 USD at product entry
  openingQty: integer("opening_qty").notNull().default(0), // opening stock quantity in big units
  weight: numeric("weight").notNull().default("0"), // weight per big unit in KG
  materialType: text("material_type").notNull().default(""), // "" | "خام"
  bigUnit: text("big_unit").notNull(), // e.g. Box
  smallUnit: text("small_unit").notNull(), // e.g. Piece
  conversionFactor: integer("conversion_factor").notNull(), // e.g. 24
  image: text("image"),
  hidden: boolean("hidden").notNull().default(false),
  favorite: boolean("favorite").notNull().default(false),
  hasScale: boolean("has_scale").notNull().default(false),
});

export const inventory = pgTable("inventory", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  quantity: integer("quantity").notNull().default(0), // in small units
});

export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  code: text("code").unique(),
  name: text("name").notNull().unique(),
  type: text("type").notNull(), // 'supplier' | 'customer'
  contact: text("contact"),
  address: text("address"),
  balance: numeric("balance").notNull().default('0'),
  oldDebtUsd: numeric("old_debt_usd").notNull().default('0'),
  oldDebtIqd: numeric("old_debt_iqd").notNull().default('0'),
  oldDebtCurrency: text("old_debt_currency").notNull().default("IQD"),
  hidden: boolean("hidden").notNull().default(false),
  createdBy: text("created_by"),
});

export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'bank' | 'transfer_office' | 'cash'
  currency: text("currency").notNull(), // 'USD' | 'IQD'
  balance: numeric("balance").notNull().default('0'),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  type: text("type").notNull(), // 'purchase' | 'sale'
  date: timestamp("date").defaultNow().notNull(),
  total: numeric("total").notNull(),
  currency: text("currency").notNull(),
  status: text("status").notNull().default('draft'), // 'draft' | 'approved'
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  fromAccountId: integer("from_account_id"),
  toAccountId: integer("to_account_id"),
  amount: numeric("amount").notNull(),
  currency: text("currency").notNull(),
  type: text("type").notNull(), // 'deposit' | 'withdrawal' | 'transfer' | 'payment' | 'receipt'
  reference: text("reference"),
  date: timestamp("date").defaultNow().notNull(),
});

export const purchaseInvoices = pgTable("purchase_invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  supplierId: integer("supplier_id"),
  supplierName: text("supplier_name").notNull(),
  address: text("address"),
  note: text("note"),
  customsClearance: text("customs_clearance"),
  carNumber: text("car_number"),
  manifest: text("manifest"),
  driverName: text("driver_name"),
  driverMobile: text("driver_mobile"),
  invoiceType: text("invoice_type").notNull().default("cash"),
  carExpense: numeric("car_expense").notNull().default("0"),
  customsExpense: numeric("customs_expense").notNull().default("0"),
  otherExpenses: numeric("other_expenses").notNull().default("0"),
  totalExpenses: numeric("total_expenses").notNull().default("0"),
  subtotal: numeric("subtotal").notNull().default("0"),
  discount: numeric("discount").notNull().default("0"),
  amountPaid: numeric("amount_paid").notNull().default("0"),
  remaining: numeric("remaining").notNull().default("0"),
  totalItems: integer("total_items").notNull().default(0),
  totalQuantity: numeric("total_quantity").notNull().default("0"),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("draft"),
  warehouseId: integer("warehouse_id"),
  warehouseName: text("warehouse_name"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const purchaseInvoiceItems = pgTable("purchase_invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").notNull(),
  productId: integer("product_id"),
  productCode: text("product_code").notNull(),
  productName: text("product_name").notNull(),
  quantity: numeric("quantity").notNull(),
  gift: numeric("gift").notNull().default("0"),
  unit: text("unit").notNull(),
  price: numeric("price").notNull(),
  amount: numeric("amount").notNull(),
  productionDate: text("production_date"),
  expiryDate: text("expiry_date"),
});

export const supplierPayments = pgTable("supplier_payments", {
  id: serial("id").primaryKey(),
  receiptNumber: text("receipt_number"),
  supplierId: integer("supplier_id").notNull(),
  supplierName: text("supplier_name").notNull(),
  paymentSource: text("payment_source").notNull(), // 'bank' | 'transfer_office'
  paymentSourceName: text("payment_source_name").notNull(),
  amountUsd: numeric("amount_usd").notNull().default("0"),
  amountIqd: numeric("amount_iqd").notNull().default("0"),
  commissionUsd: numeric("commission_usd").notNull().default("0"),
  commissionIqd: numeric("commission_iqd").notNull().default("0"),
  oldDebtUsd: numeric("old_debt_usd").notNull().default("0"),
  oldDebtIqd: numeric("old_debt_iqd").notNull().default("0"),
  remainingUsd: numeric("remaining_usd").notNull().default("0"),
  remainingIqd: numeric("remaining_iqd").notNull().default("0"),
  usdExchangeType: text("usd_exchange_type").notNull().default("usd"),
  iqdExchangeType: text("iqd_exchange_type").notNull().default("iqd"),
  usdEquivalentAmount: numeric("usd_equivalent_amount").notNull().default("0"),
  usdEquivalentCommission: numeric("usd_equivalent_commission").notNull().default("0"),
  iqdEquivalentAmount: numeric("iqd_equivalent_amount").notNull().default("0"),
  iqdEquivalentCommission: numeric("iqd_equivalent_commission").notNull().default("0"),
  note: text("note"),
  reference: text("reference"),
  createdBy: text("created_by"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const supplierAdjustments = pgTable("supplier_adjustments", {
  id: serial("id").primaryKey(),
  receiptNumber: text("receipt_number"),
  supplierId: integer("supplier_id").notNull(),
  supplierName: text("supplier_name").notNull(),
  type: text("type").notNull(), // 'received' | 'discount'
  amountUsd: numeric("amount_usd").notNull().default("0"),
  amountIqd: numeric("amount_iqd").notNull().default("0"),
  oldDebtUsd: numeric("old_debt_usd").notNull().default("0"),
  oldDebtIqd: numeric("old_debt_iqd").notNull().default("0"),
  remainingUsd: numeric("remaining_usd").notNull().default("0"),
  remainingIqd: numeric("remaining_iqd").notNull().default("0"),
  payTo: text("pay_to"),
  payToName: text("pay_to_name"),
  note: text("note"),
  createdBy: text("created_by"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bankTransactions = pgTable("bank_transactions", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number"),
  bankId: integer("bank_id").notNull(),
  bankName: text("bank_name").notNull(),
  type: text("type").notNull(), // 'receipt' | 'payment'
  amountUsd: numeric("amount_usd").notNull().default("0"),
  amountIqd: numeric("amount_iqd").notNull().default("0"),
  description: text("description"),
  reference: text("reference"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const customsClearanceTransactions = pgTable("customs_clearance_transactions", {
  id: serial("id").primaryKey(),
  listNumber: text("list_number"),
  clearanceId: integer("clearance_id").notNull(),
  clearanceName: text("clearance_name").notNull(),
  type: text("type").notNull(),
  amountUsd: numeric("amount_usd").notNull().default("0"),
  amountIqd: numeric("amount_iqd").notNull().default("0"),
  description: text("description"),
  reference: text("reference"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const clearancePurchaseInvoices = pgTable("clearance_purchase_invoices", {
  id: serial("id").primaryKey(),
  listNumber: text("list_number"),
  clearanceId: integer("clearance_id").notNull(),
  clearanceName: text("clearance_name").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  carNumber: text("car_number"),
  manifest: text("manifest"),
  customsUsd: numeric("customs_usd").notNull().default("0"),
  customsIqd: numeric("customs_iqd").notNull().default("0"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transferOfficeTransactions = pgTable("transfer_office_transactions", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number"),
  officeId: integer("office_id").notNull(),
  officeName: text("office_name").notNull(),
  type: text("type").notNull(),
  amountUsd: numeric("amount_usd").notNull().default("0"),
  amountIqd: numeric("amount_iqd").notNull().default("0"),
  description: text("description"),
  reference: text("reference"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const externalDebts = pgTable("external_debts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  oldDebtUsd: numeric("old_debt_usd").notNull().default("0"),
  oldDebtIqd: numeric("old_debt_iqd").notNull().default("0"),
});

export const externalDebtTransactions = pgTable("external_debt_transactions", {
  id: serial("id").primaryKey(),
  debtId: integer("debt_id").notNull(),
  debtName: text("debt_name").notNull(),
  type: text("type").notNull(), // 'receipt' | 'payment'
  receiptNumber: text("receipt_number"),
  amountUsd: numeric("amount_usd").notNull().default("0"),
  amountIqd: numeric("amount_iqd").notNull().default("0"),
  description: text("description"),
  reference: text("reference"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const owners = pgTable("owners", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  oldDebtUsd: numeric("old_debt_usd").notNull().default("0"),
  oldDebtIqd: numeric("old_debt_iqd").notNull().default("0"),
});

export const ownerTransactions = pgTable("owner_transactions", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull(),
  ownerName: text("owner_name").notNull(),
  type: text("type").notNull(), // 'withdrawal' | 'return'
  receiptNumber: text("receipt_number"),
  amountUsd: numeric("amount_usd").notNull().default("0"),
  amountIqd: numeric("amount_iqd").notNull().default("0"),
  description: text("description"),
  reference: text("reference"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const expenseTypes = pgTable("expense_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  expenseTypeId: integer("expense_type_id").notNull(),
  expenseTypeName: text("expense_type_name").notNull(),
  invoiceNumber: text("invoice_number"),
  amount: numeric("amount").notNull().default("0"),
  currency: text("currency").notNull().default("IQD"),
  description: text("description"),
  reference: text("reference"),
  agentName: text("agent_name"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const salesInvoices = pgTable("sales_invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  customerId: integer("customer_id"),
  customerName: text("customer_name").notNull(),
  address: text("address"),
  mobile: text("mobile"),
  representativeId: integer("representative_id"),
  representativeName: text("representative_name"),
  representativeMobile: text("representative_mobile"),
  note: text("note"),
  invoiceType: text("invoice_type").notNull().default("cash"),
  subtotal: numeric("subtotal").notNull().default("0"),
  discount: numeric("discount").notNull().default("0"),
  amountPaid: numeric("amount_paid").notNull().default("0"),
  remaining: numeric("remaining").notNull().default("0"),
  totalItems: integer("total_items").notNull().default(0),
  totalQuantity: numeric("total_quantity").notNull().default("0"),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("approved"),
  driverName: text("driver_name"),
  driverMobile: text("driver_mobile"),
  vehicleNumber: text("vehicle_number"),
  createdBy: text("created_by"),
  createdByRole: text("created_by_role"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const salesInvoiceItems = pgTable("sales_invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").notNull(),
  productId: integer("product_id"),
  productCode: text("product_code").notNull(),
  productName: text("product_name").notNull(),
  quantity: numeric("quantity").notNull(),
  gift: numeric("gift").default("0"),
  unit: text("unit").notNull(),
  price: numeric("price").notNull(),
  costPrice: numeric("cost_price").notNull().default("0"),
  amount: numeric("amount").notNull(),
  weight: numeric("weight").default("0"),
});

export const salesReturns = pgTable("sales_returns", {
  id: serial("id").primaryKey(),
  returnNumber: text("return_number").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  customerId: integer("customer_id"),
  customerName: text("customer_name").notNull(),
  address: text("address"),
  mobile: text("mobile"),
  representativeId: integer("representative_id"),
  representativeName: text("representative_name"),
  representativeMobile: text("representative_mobile"),
  note: text("note"),
  returnType: text("return_type").notNull().default("cash"),
  subtotal: numeric("subtotal").notNull().default("0"),
  discount: numeric("discount").notNull().default("0"),
  amountPaid: numeric("amount_paid").notNull().default("0"),
  remaining: numeric("remaining").notNull().default("0"),
  totalItems: integer("total_items").notNull().default(0),
  totalQuantity: numeric("total_quantity").notNull().default("0"),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("approved"),
  driverName: text("driver_name"),
  driverMobile: text("driver_mobile"),
  vehicleNumber: text("vehicle_number"),
  originalInvoiceId: integer("original_invoice_id"),
  originalInvoiceNumber: text("original_invoice_number"),
  warehouseId: integer("warehouse_id"),
  warehouseName: text("warehouse_name"),
  createdBy: text("created_by"),
  createdByRole: text("created_by_role"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const salesReturnItems = pgTable("sales_return_items", {
  id: serial("id").primaryKey(),
  returnId: integer("return_id").notNull(),
  productId: integer("product_id"),
  productCode: text("product_code").notNull(),
  productName: text("product_name").notNull(),
  quantity: numeric("quantity").notNull(),
  gift: numeric("gift").default("0"),
  unit: text("unit").notNull(),
  price: numeric("price").notNull(),
  costPrice: numeric("cost_price").notNull().default("0"),
  amount: numeric("amount").notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  referenceId: integer("reference_id"),
  referenceType: text("reference_type"),
  targetRole: text("target_role"),
  isRead: integer("is_read").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type PurchaseInvoice = typeof purchaseInvoices.$inferSelect;
export type PurchaseReturn = typeof purchaseReturns.$inferSelect;
export type SalesInvoice = typeof salesInvoices.$inferSelect;
export type SalesReturn = typeof salesReturns.$inferSelect;
export type SupplierAdjustment = typeof supplierAdjustments.$inferSelect;
export type Bank = typeof banks.$inferSelect;
export type TransferOffice = typeof transferOffices.$inferSelect;
export type CustomsClearance = typeof customsClearances.$inferSelect;

export const insertUserSchema = createInsertSchema(users);
export const insertProductSchema = createInsertSchema(products).omit({ id: true, code: true });
export const insertClientSchema = createInsertSchema(clients).omit({ id: true, code: true });
export const insertAccountSchema = createInsertSchema(accounts).omit({ id: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true });
export const insertAddressSchema = createInsertSchema(addresses).omit({ id: true });
export const insertSupplierAddressSchema = createInsertSchema(supplierAddresses).omit({ id: true });
export const insertUnitSchema = createInsertSchema(units).omit({ id: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true });
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export const insertCategoryGroupSchema = createInsertSchema(categoryGroups).omit({ id: true });
export type InsertCategoryGroup = z.infer<typeof insertCategoryGroupSchema>;
export const insertTransferOfficeSchema = createInsertSchema(transferOffices).omit({ id: true });
export const insertBankSchema = createInsertSchema(banks).omit({ id: true });
export const insertCustomsClearanceSchema = createInsertSchema(customsClearances).omit({ id: true });
export const insertWarehouseSchema = createInsertSchema(warehouses).omit({ id: true });
export const insertRepresentativeSchema = createInsertSchema(representatives).omit({ id: true });
export const insertPurchaseInvoiceSchema = createInsertSchema(purchaseInvoices).omit({ id: true, createdAt: true });
export const insertPurchaseInvoiceItemSchema = createInsertSchema(purchaseInvoiceItems).omit({ id: true });
export const insertSupplierPaymentSchema = createInsertSchema(supplierPayments).omit({ id: true, createdAt: true });
export const insertSupplierAdjustmentSchema = createInsertSchema(supplierAdjustments).omit({ id: true, createdAt: true });
export const insertBankTransactionSchema = createInsertSchema(bankTransactions).omit({ id: true, createdAt: true });
export type BankTransaction = typeof bankTransactions.$inferSelect;
export type InsertBankTransaction = z.infer<typeof insertBankTransactionSchema>;
export const insertCustomsClearanceTransactionSchema = createInsertSchema(customsClearanceTransactions).omit({ id: true, createdAt: true });
export type ClearancePurchaseInvoice = typeof clearancePurchaseInvoices.$inferSelect;
export const insertClearancePurchaseInvoiceSchema = createInsertSchema(clearancePurchaseInvoices).omit({ id: true, createdAt: true });
export type InsertClearancePurchaseInvoice = z.infer<typeof insertClearancePurchaseInvoiceSchema>;
export const insertTransferOfficeTransactionSchema = createInsertSchema(transferOfficeTransactions).omit({ id: true, createdAt: true });
export type TransferOfficeTransaction = typeof transferOfficeTransactions.$inferSelect;
export type InsertTransferOfficeTransaction = z.infer<typeof insertTransferOfficeTransactionSchema>;
export const insertExternalDebtSchema = createInsertSchema(externalDebts).omit({ id: true });
export const insertExternalDebtTransactionSchema = createInsertSchema(externalDebtTransactions).omit({ id: true, createdAt: true });
export const insertOwnerSchema = createInsertSchema(owners).omit({ id: true });
export const insertOwnerTransactionSchema = createInsertSchema(ownerTransactions).omit({ id: true, createdAt: true });
export const insertExpenseTypeSchema = createInsertSchema(expenseTypes).omit({ id: true });
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true, createdAt: true });
export const insertSalesInvoiceSchema = createInsertSchema(salesInvoices).omit({ id: true, createdAt: true });
export const insertSalesInvoiceItemSchema = createInsertSchema(salesInvoiceItems).omit({ id: true });
export const insertSalesReturnSchema = createInsertSchema(salesReturns).omit({ id: true, createdAt: true });
export const insertSalesReturnItemSchema = createInsertSchema(salesReturnItems).omit({ id: true });
export const purchaseReturns = pgTable("purchase_returns", {
  id: serial("id").primaryKey(),
  returnNumber: text("return_number").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  supplierId: integer("supplier_id"),
  supplierName: text("supplier_name").notNull(),
  address: text("address"),
  note: text("note"),
  returnType: text("return_type").notNull().default("cash"),
  subtotal: numeric("subtotal").notNull().default("0"),
  discount: numeric("discount").notNull().default("0"),
  amountPaid: numeric("amount_paid").notNull().default("0"),
  remaining: numeric("remaining").notNull().default("0"),
  totalItems: integer("total_items").notNull().default(0),
  totalQuantity: numeric("total_quantity").notNull().default("0"),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("approved"),
  originalInvoiceId: integer("original_invoice_id"),
  originalInvoiceNumber: text("original_invoice_number"),
  warehouseId: integer("warehouse_id"),
  warehouseName: text("warehouse_name"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const purchaseReturnItems = pgTable("purchase_return_items", {
  id: serial("id").primaryKey(),
  returnId: integer("return_id").notNull(),
  productId: integer("product_id"),
  productCode: text("product_code").notNull(),
  productName: text("product_name").notNull(),
  quantity: numeric("quantity").notNull(),
  gift: numeric("gift").notNull().default("0"),
  unit: text("unit").notNull(),
  price: numeric("price").notNull(),
  amount: numeric("amount").notNull(),
});

export const insertPurchaseReturnSchema = createInsertSchema(purchaseReturns).omit({ id: true, createdAt: true });
export const insertPurchaseReturnItemSchema = createInsertSchema(purchaseReturnItems).omit({ id: true });

export type PurchaseReturnItem = typeof purchaseReturnItems.$inferSelect;
export type InsertPurchaseReturnItem = z.infer<typeof insertPurchaseReturnItemSchema>;

export const customerReceipts = pgTable("customer_receipts", {
  id: serial("id").primaryKey(),
  receiptNumber: text("receipt_number").notNull().default(""),
  customerId: integer("customer_id").notNull(),
  customerName: text("customer_name").notNull(),
  paymentSource: text("payment_source").notNull(),
  paymentSourceName: text("payment_source_name").notNull(),
  amount: numeric("amount").notNull().default("0"),
  discount: numeric("discount").notNull().default("0"),
  currency: text("currency").notNull(),
  oldDebt: numeric("old_debt").notNull().default("0"),
  remaining: numeric("remaining").notNull().default("0"),
  note: text("note"),
  reference: text("reference"),
  representativeName: text("representative_name"),
  createdBy: text("created_by"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCustomerReceiptSchema = createInsertSchema(customerReceipts).omit({ id: true, createdAt: true });
export type CustomerReceipt = typeof customerReceipts.$inferSelect;
export type InsertCustomerReceipt = z.infer<typeof insertCustomerReceiptSchema>;

export const agentPayments = pgTable("agent_payments", {
  id: serial("id").primaryKey(),
  paymentNumber: text("payment_number").notNull().default(""),
  agentId: integer("agent_id").notNull(),
  agentName: text("agent_name").notNull(),
  paymentSource: text("payment_source").notNull(),
  paymentSourceName: text("payment_source_name").notNull(),
  amount: numeric("amount").notNull().default("0"),
  currency: text("currency").notNull(),
  oldDebt: numeric("old_debt").notNull().default("0"),
  remaining: numeric("remaining").notNull().default("0"),
  note: text("note"),
  reference: text("reference"),
  representativeName: text("representative_name"),
  createdBy: text("created_by"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAgentPaymentSchema = createInsertSchema(agentPayments).omit({ id: true, createdAt: true });
export type AgentPayment = typeof agentPayments.$inferSelect;
export type InsertAgentPayment = z.infer<typeof insertAgentPaymentSchema>;

export const agentReceipts = pgTable("agent_receipts", {
  id: serial("id").primaryKey(),
  receiptNumber: text("receipt_number").notNull().default(""),
  agentId: integer("agent_id").notNull(),
  agentName: text("agent_name").notNull(),
  receivedTo: text("received_to").notNull(),
  receivedToName: text("received_to_name").notNull(),
  amount: numeric("amount").notNull().default("0"),
  currency: text("currency").notNull(),
  note: text("note"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAgentReceiptSchema = createInsertSchema(agentReceipts).omit({ id: true, createdAt: true });
export type AgentReceipt = typeof agentReceipts.$inferSelect;
export type InsertAgentReceipt = z.infer<typeof insertAgentReceiptSchema>;

export const currencyExchanges = pgTable("currency_exchanges", {
  id: serial("id").primaryKey(),
  fromCurrency: text("from_currency").notNull(),
  toCurrency: text("to_currency").notNull(),
  fromAmount: numeric("from_amount").notNull().default("0"),
  exchangeRate: numeric("exchange_rate").notNull().default("0"),
  toAmount: numeric("to_amount").notNull().default("0"),
  note: text("note"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCurrencyExchangeSchema = createInsertSchema(currencyExchanges).omit({ id: true, createdAt: true });
export type CurrencyExchange = typeof currencyExchanges.$inferSelect;
export type InsertCurrencyExchange = z.infer<typeof insertCurrencyExchangeSchema>;

export const warehouseTransfers = pgTable("warehouse_transfers", {
  id: serial("id").primaryKey(),
  transferNumber: text("transfer_number").notNull(),
  fromWarehouseId: integer("from_warehouse_id").notNull(),
  fromWarehouseName: text("from_warehouse_name").notNull(),
  toWarehouseId: integer("to_warehouse_id").notNull(),
  toWarehouseName: text("to_warehouse_name").notNull(),
  note: text("note"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const warehouseTransferItems = pgTable("warehouse_transfer_items", {
  id: serial("id").primaryKey(),
  transferId: integer("transfer_id").notNull(),
  productId: integer("product_id").notNull(),
  productName: text("product_name").notNull(),
  productCode: text("product_code").notNull(),
  quantity: integer("quantity").notNull().default(0),
  unit: text("unit").notNull(),
});

export const insertWarehouseTransferSchema = createInsertSchema(warehouseTransfers).omit({ id: true, createdAt: true });
export const insertWarehouseTransferItemSchema = createInsertSchema(warehouseTransferItems).omit({ id: true });
export type WarehouseTransfer = typeof warehouseTransfers.$inferSelect;
export type InsertWarehouseTransfer = z.infer<typeof insertWarehouseTransferSchema>;
export type WarehouseTransferItem = typeof warehouseTransferItems.$inferSelect;
export type InsertWarehouseTransferItem = z.infer<typeof insertWarehouseTransferItemSchema>;

export const productDamages = pgTable("product_damages", {
  id: serial("id").primaryKey(),
  damageNumber: text("damage_number").notNull(),
  warehouseId: integer("warehouse_id"),
  warehouseName: text("warehouse_name"),
  reason: text("reason").notNull(),
  note: text("note"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const productDamageItems = pgTable("product_damage_items", {
  id: serial("id").primaryKey(),
  damageId: integer("damage_id").notNull(),
  productId: integer("product_id").notNull(),
  productName: text("product_name").notNull(),
  productCode: text("product_code").notNull(),
  quantity: integer("quantity").notNull().default(0),
  unit: text("unit").notNull(),
});

export const insertProductDamageSchema = createInsertSchema(productDamages).omit({ id: true, createdAt: true });
export const insertProductDamageItemSchema = createInsertSchema(productDamageItems).omit({ id: true });
export type ProductDamage = typeof productDamages.$inferSelect;
export type InsertProductDamage = z.infer<typeof insertProductDamageSchema>;
export type ProductDamageItem = typeof productDamageItems.$inferSelect;
export type InsertProductDamageItem = z.infer<typeof insertProductDamageItemSchema>;

export const companyProfile = pgTable("company_profile", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default(""),
  address: text("address").notNull().default(""),
  mobile1: text("mobile1").notNull().default(""),
  mobile2: text("mobile2").notNull().default(""),
  businessType: text("business_type").notNull().default(""),
  logo: text("logo"),
  cliche: text("cliche"),
  stamp: text("stamp"),
  qrAddress: text("qr_address").notNull().default(""),
  primaryColor: text("primary_color").notNull().default("#1a1a2e"),
  secondaryColor: text("secondary_color").notNull().default("#16213e"),
  clicheColor: text("cliche_color").notNull().default("#1a1a2e"),
  addressName: text("address_name").notNull().default(""),
  mobile1Whatsapp: text("mobile1_whatsapp").notNull().default(""),
  mobile2Whatsapp: text("mobile2_whatsapp").notNull().default(""),
  gpsLocation: text("gps_location").notNull().default(""),
  facebookLink: text("facebook_link").notNull().default(""),
  instagramLink: text("instagram_link").notNull().default(""),
  tiktokLink: text("tiktok_link").notNull().default(""),
  snapchatLink: text("snapchat_link").notNull().default(""),
  linkTitle: text("link_title").notNull().default(""),
});

export const insertCompanyProfileSchema = createInsertSchema(companyProfile).omit({ id: true });
export type CompanyProfile = typeof companyProfile.$inferSelect;
export type InsertCompanyProfile = z.infer<typeof insertCompanyProfileSchema>;

export const exportLogs = pgTable("export_logs", {
  id: serial("id").primaryKey(),
  reportName: text("report_name").notNull(),
  supplierName: text("supplier_name").notNull().default(""),
  invoiceNumber: text("invoice_number").notNull().default(""),
  exportType: text("export_type").notNull(),
  currency: text("currency").notNull().default(""),
  exportedAt: timestamp("exported_at").defaultNow().notNull(),
  exportedBy: text("exported_by").notNull().default(""),
});

export const insertExportLogSchema = createInsertSchema(exportLogs).omit({ id: true, exportedAt: true });
export type ExportLog = typeof exportLogs.$inferSelect;
export type InsertExportLog = z.infer<typeof insertExportLogSchema>;

export const agentProductLoads = pgTable("agent_product_loads", {
  id: serial("id").primaryKey(),
  loadNumber: text("load_number").notNull(),
  agentId: integer("agent_id").notNull(),
  agentName: text("agent_name").notNull(),
  note: text("note"),
  date: text("date").notNull(),
  time: text("time").notNull().default("00:00"),
  totalItems: integer("total_items").notNull().default(0),
  totalQuantity: numeric("total_quantity").notNull().default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const agentProductLoadItems = pgTable("agent_product_load_items", {
  id: serial("id").primaryKey(),
  loadId: integer("load_id").notNull(),
  productId: integer("product_id").notNull(),
  productName: text("product_name").notNull(),
  productCode: text("product_code").notNull(),
  quantity: integer("quantity").notNull().default(0),
  returned: integer("returned").notNull().default(0),
  unit: text("unit").notNull(),
});

export const insertAgentProductLoadSchema = createInsertSchema(agentProductLoads).omit({ id: true, createdAt: true });
export const insertAgentProductLoadItemSchema = createInsertSchema(agentProductLoadItems).omit({ id: true });
export type AgentProductLoad = typeof agentProductLoads.$inferSelect;
export type InsertAgentProductLoad = z.infer<typeof insertAgentProductLoadSchema>;
export type AgentProductLoadItem = typeof agentProductLoadItems.$inferSelect;
export type InsertAgentProductLoadItem = z.infer<typeof insertAgentProductLoadItemSchema>;

export const agentClients = pgTable("agent_clients", {
  id: serial("id").primaryKey(),
  agentUserId: text("agent_user_id").notNull(),
  agentName: text("agent_name").notNull(),
  clientId: integer("client_id").notNull(),
  clientName: text("client_name").notNull(),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
});

export const insertAgentClientSchema = createInsertSchema(agentClients).omit({ id: true, assignedAt: true });
export type AgentClient = typeof agentClients.$inferSelect;
export type InsertAgentClient = z.infer<typeof insertAgentClientSchema>;

export const agentLocations = pgTable("agent_locations", {
  id: serial("id").primaryKey(),
  agentUserId: text("agent_user_id").notNull(),
  agentName: text("agent_name").notNull(),
  latitude: numeric("latitude").notNull(),
  longitude: numeric("longitude").notNull(),
  accuracy: numeric("accuracy"),
  deviceType: text("device_type").notNull().default("unknown"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAgentLocationSchema = createInsertSchema(agentLocations).omit({ id: true, updatedAt: true });
export type AgentLocation = typeof agentLocations.$inferSelect;
export type InsertAgentLocation = z.infer<typeof insertAgentLocationSchema>;

export const systemSettings = pgTable("system_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const supplierOrders = pgTable("supplier_orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  supplierId: integer("supplier_id"),
  supplierName: text("supplier_name").notNull(),
  address: text("address"),
  note: text("note"),
  invoiceType: text("invoice_type").notNull().default("cash"),
  subtotal: numeric("subtotal").notNull().default("0"),
  totalItems: integer("total_items").notNull().default(0),
  totalQuantity: numeric("total_quantity").notNull().default("0"),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("approved"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const supplierOrderItems = pgTable("supplier_order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  productId: integer("product_id"),
  productCode: text("product_code").notNull(),
  productName: text("product_name").notNull(),
  quantity: numeric("quantity").notNull(),
  unit: text("unit").notNull(),
  price: numeric("price").notNull(),
  amount: numeric("amount").notNull(),
});

export type SupplierOrder = typeof supplierOrders.$inferSelect;
export const insertSupplierOrderSchema = createInsertSchema(supplierOrders).omit({ id: true, createdAt: true });
export const insertSupplierOrderItemSchema = createInsertSchema(supplierOrderItems).omit({ id: true });

export const bookTypes = pgTable("book_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type BookType = typeof bookTypes.$inferSelect;
export const insertBookTypeSchema = createInsertSchema(bookTypes).omit({ id: true, createdAt: true });

export const companyBooks = pgTable("company_books", {
  id: serial("id").primaryKey(),
  bookNumber: integer("book_number").notNull(),
  bookTypeId: integer("book_type_id"),
  date: text("date").notNull(),
  toField: text("to_field").notNull(),
  subject: text("subject").notNull(),
  authorizedPerson: text("authorized_person").notNull(),
  personName: text("person_name"),
  note: text("note"),
  rightText1: text("right_text_1"),
  rightText2: text("right_text_2"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type CompanyBook = typeof companyBooks.$inferSelect;
export const insertCompanyBookSchema = createInsertSchema(companyBooks).omit({ id: true, createdAt: true });

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  username: text("username"),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  details: jsonb("details"),
  ipAddress: text("ip_address"),
  riskLevel: text("risk_level").default("low"),
  flagged: boolean("flagged").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });

export const loginAttempts = pgTable("login_attempts", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  ipAddress: text("ip_address"),
  success: boolean("success").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Auth types
export const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
});

/* ============================================================================
 * Supermarket (SM) feature tables — ported from the supermarket ERP.
 * All physical table names are prefixed with `sm_` to avoid colliding with the
 * JR tables (products / expenses / suppliers / customers / supplier_payments …
 * already exist here with a DIFFERENT shape). The exported JS identifiers keep
 * the supermarket `...Table` naming so the ported routes need no renames.
 * Run `npm run db:push` after adding these to create the tables.
 * ========================================================================== */

export const branchesTable = pgTable("sm_branches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  phone: text("phone"),
  mobile: text("mobile"),
  notes: text("notes"),
  isActive: boolean("is_active").notNull().default(true),
  headerImage: text("header_image"),
  qrImage: text("qr_image"),
  storeName: text("store_name"),
  storeLogo: text("store_logo"),
  color: text("color").default("teal"),
  quickKeys: jsonb("quick_keys").$type<Record<string, (number | null)[]>>().default({}).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertBranchSchema = createInsertSchema(branchesTable).omit({ id: true, createdAt: true });
export type InsertBranch = z.infer<typeof insertBranchSchema>;
export type Branch = typeof branchesTable.$inferSelect;

export const shiftsTable = pgTable("sm_shifts", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  userName: text("user_name"),
  status: text("status").notNull().default("open"),
  openingAmount: numeric("opening_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  totalSales: numeric("total_sales", { precision: 12, scale: 3 }).default("0"),
  totalDiscounts: numeric("total_discounts", { precision: 12, scale: 3 }).default("0"),
  totalCash: numeric("total_cash", { precision: 12, scale: 3 }).default("0"),
  totalCard: numeric("total_card", { precision: 12, scale: 3 }).default("0"),
  totalCredit: numeric("total_credit", { precision: 12, scale: 3 }).default("0"),
  totalNet: numeric("total_net", { precision: 12, scale: 3 }).default("0"),
  notes: text("notes"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertShiftSchema = createInsertSchema(shiftsTable).omit({ id: true, createdAt: true });
export type InsertShift = z.infer<typeof insertShiftSchema>;
export type Shift = typeof shiftsTable.$inferSelect;

export const productsSmTable = pgTable("sm_products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nameAr: text("name_ar").notNull(),
  barcode: text("barcode").unique(),
  sku: text("sku").unique(),
  categoryId: integer("category_id"),
  group: text("group"),
  productType: text("product_type").notNull().default("جملة"),
  description: text("description"),
  unit: text("unit").notNull().default("قطعة"),
  bigUnit: text("big_unit"),
  smallUnit: text("small_unit"),
  conversionFactor: integer("conversion_factor").default(1),
  defaultPurchaseUnit: text("default_purchase_unit"),
  defaultSaleUnit: text("default_sale_unit"),
  purchasePrice: numeric("purchase_price", { precision: 12, scale: 3 }).notNull().default("0"),
  salePrice: numeric("sale_price", { precision: 12, scale: 3 }).notNull().default("0"),
  wholesalePrice: numeric("wholesale_price", { precision: 12, scale: 3 }).default("0"),
  weight: numeric("weight", { precision: 10, scale: 3 }),
  minStockLevel: integer("min_stock_level").notNull().default(5),
  currentStock: integer("current_stock").notNull().default(0),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
  isHidden: boolean("is_hidden").notNull().default(false),
  isFavorite: boolean("is_favorite").notNull().default(false),
  isScale: boolean("is_scale").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type ProductSm = typeof productsSmTable.$inferSelect;

export const productStocksTable = pgTable("sm_product_stocks", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  branchId: integer("branch_id").notNull(),
  quantity: integer("quantity").notNull().default(0),
  openingStock: integer("opening_stock").notNull().default(0),
  costPrice: numeric("cost_price", { precision: 12, scale: 3 }).notNull().default("0"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  smProductBranchUq: unique("sm_product_branch_uq").on(t.productId, t.branchId),
}));
export type ProductStock = typeof productStocksTable.$inferSelect;

export const productionsTable = pgTable("sm_productions", {
  id: serial("id").primaryKey(),
  productionNumber: integer("production_number").notNull(),
  branchId: integer("branch_id").notNull(),
  sourceProductId: integer("source_product_id").notNull(),
  sourceQuantity: numeric("source_quantity", { precision: 12, scale: 3 }).notNull(),
  productionDate: text("production_date"),
  productionTime: text("production_time"),
  notes: text("notes"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const productionItemsTable = pgTable("sm_production_items", {
  id: serial("id").primaryKey(),
  productionId: integer("production_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
});
export const insertProductionSchema = createInsertSchema(productionsTable).omit({ id: true, createdAt: true });
export type InsertProduction = z.infer<typeof insertProductionSchema>;
export type Production = typeof productionsTable.$inferSelect;
export const insertProductionItemSchema = createInsertSchema(productionItemsTable).omit({ id: true });
export type InsertProductionItem = z.infer<typeof insertProductionItemSchema>;
export type ProductionItem = typeof productionItemsTable.$inferSelect;

export const paymentCardsTable = pgTable("sm_payment_cards", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull().default("other"),
  notes: text("notes"),
  mobile: text("mobile"),
  barcode: text("barcode"),
  openingBalance: numeric("opening_balance").notNull().default("0"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertPaymentCardSchema = createInsertSchema(paymentCardsTable).omit({ id: true, createdAt: true });
export type InsertPaymentCard = z.infer<typeof insertPaymentCardSchema>;
export type PaymentCard = typeof paymentCardsTable.$inferSelect;

export const paymentCardBranchesTable = pgTable("sm_payment_card_branches", {
  id: serial("id").primaryKey(),
  cardId: integer("card_id").notNull().references(() => paymentCardsTable.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").notNull().references(() => branchesTable.id, { onDelete: "cascade" }),
}, (t) => ({
  smUniqCardBranch: unique("sm_card_branch_uq").on(t.cardId, t.branchId),
}));
export type PaymentCardBranch = typeof paymentCardBranchesTable.$inferSelect;

/* --- Aggregation source tables used by SM reports (cashier / cards / capital /
 *     shift report). Kept as sm_-prefixed copies so JR's own sales/purchases/…
 *     stay untouched. Future porting can fill these. --- */

export const salesTable = pgTable("sm_sales", {
  id: serial("id").primaryKey(),
  listNumber: integer("list_number").unique(),
  saleDate: text("sale_date"),
  saleTime: text("sale_time"),
  invoiceNumber: text("invoice_number").notNull().unique(),
  totalAmount: numeric("total_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  discountAmount: numeric("discount_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  priceEditDiscount: numeric("price_edit_discount", { precision: 12, scale: 3 }).notNull().default("0"),
  taxAmount: numeric("tax_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  netAmount: numeric("net_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  paidAmount: numeric("paid_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  changeAmount: numeric("change_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  paymentMethod: text("payment_method").notNull().default("cash"),
  cardId: integer("card_id"),
  customerName: text("customer_name"),
  notes: text("notes"),
  userId: text("user_id"),
  userName: text("user_name"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
  source: text("source").default("pos"),
  editedById: integer("edited_by_id"),
  editedByName: text("edited_by_name"),
  editedAt: timestamp("edited_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const saleItemsTable = pgTable("sm_sale_items", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 3 }).notNull(),
  baseUnitPrice: numeric("base_unit_price", { precision: 12, scale: 3 }),
  discount: numeric("discount", { precision: 12, scale: 3 }).notNull().default("0"),
  totalPrice: numeric("total_price", { precision: 12, scale: 3 }).notNull(),
});
export type Sale = typeof salesTable.$inferSelect;
export type SaleItem = typeof saleItemsTable.$inferSelect;

export const purchasesTable = pgTable("sm_purchases", {
  id: serial("id").primaryKey(),
  listNumber: integer("list_number"),
  supplierId: integer("supplier_id"),
  invoiceNumber: text("invoice_number"),
  totalAmount: numeric("total_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  discountAmount: numeric("discount_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  taxAmount: numeric("tax_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  netAmount: numeric("net_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  paidAmount: numeric("paid_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  paymentMethod: text("payment_method").notNull().default("cash"),
  cardId: integer("card_id"),
  status: text("status").notNull().default("completed"),
  notes: text("notes"),
  invoiceDate: timestamp("invoice_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  createdBy: text("created_by"),
  updatedBy: text("updated_by"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
});
export const purchaseItemsTable = pgTable("sm_purchase_items", {
  id: serial("id").primaryKey(),
  purchaseId: integer("purchase_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 3 }).notNull(),
  totalPrice: numeric("total_price", { precision: 12, scale: 3 }).notNull(),
  productionDate: text("production_date"),
  expiryDate: text("expiry_date"),
  batchNumber: text("batch_number"),
});
export type Purchase = typeof purchasesTable.$inferSelect;
export type PurchaseItem = typeof purchaseItemsTable.$inferSelect;

export const supplierReturnsTable = pgTable("sm_supplier_returns", {
  id: serial("id").primaryKey(),
  listNumber: integer("list_number"),
  supplierId: integer("supplier_id"),
  invoiceNumber: text("invoice_number"),
  totalAmount: numeric("total_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  taxAmount: numeric("tax_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  netAmount: numeric("net_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  paidAmount: numeric("paid_amount", { precision: 12, scale: 3 }).notNull().default("0"),
  paymentMethod: text("payment_method").notNull().default("cash"),
  cardId: integer("card_id"),
  status: text("status").notNull().default("completed"),
  notes: text("notes"),
  invoiceDate: timestamp("invoice_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  createdBy: text("created_by"),
  updatedBy: text("updated_by"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
});
export const supplierReturnItemsTable = pgTable("sm_supplier_return_items", {
  id: serial("id").primaryKey(),
  returnId: integer("return_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 3 }).notNull(),
  totalPrice: numeric("total_price", { precision: 12, scale: 3 }).notNull(),
  batchNumber: text("batch_number"),
  expiryDate: text("expiry_date"),
});
export type SupplierReturn = typeof supplierReturnsTable.$inferSelect;
export type SupplierReturnItem = typeof supplierReturnItemsTable.$inferSelect;

export const expensesSmTable = pgTable("sm_expenses", {
  id: serial("id").primaryKey(),
  listNumber: integer("list_number").notNull(),
  expenseTypeId: integer("expense_type_id"),
  expenseTypeName: text("expense_type_name"),
  date: text("date").notNull(),
  time: text("time").notNull(),
  amount: numeric("amount", { precision: 12, scale: 3 }).notNull().default("0"),
  cardId: integer("card_id"),
  notes: text("notes"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
  userId: integer("user_id"),
  userName: text("user_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type ExpenseSm = typeof expensesSmTable.$inferSelect;

export const customerTransactionsTable = pgTable("sm_customer_transactions", {
  id: serial("id").primaryKey(),
  listNumber: integer("list_number").notNull(),
  customerId: integer("customer_id"),
  customerName: text("customer_name"),
  type: text("type").notNull().default("received"),
  amount: numeric("amount", { precision: 12, scale: 3 }).notNull().default("0"),
  cardId: integer("card_id"),
  date: text("date").notNull(),
  time: text("time").notNull(),
  notes: text("notes"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
  userId: integer("user_id"),
  userName: text("user_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type CustomerTransaction = typeof customerTransactionsTable.$inferSelect;

export const supplierPaymentsSmTable = pgTable("sm_supplier_payments", {
  id: serial("id").primaryKey(),
  listNumber: integer("list_number").notNull(),
  locked: boolean("locked").notNull().default(false),
  date: date("date").notNull(),
  time: text("time").notNull(),
  supplierId: integer("supplier_id"),
  type: text("type").notNull().default("paid"),
  amount: numeric("amount", { precision: 12, scale: 3 }).notNull().default("0"),
  discount: numeric("discount", { precision: 12, scale: 3 }).notNull().default("0"),
  cardId: integer("card_id"),
  notes: text("notes"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  createdBy: text("created_by"),
  updatedBy: text("updated_by"),
});
export type SupplierPaymentSm = typeof supplierPaymentsSmTable.$inferSelect;

export const ownerReturnsTable = pgTable("sm_owner_returns", {
  id: serial("id").primaryKey(),
  listNumber: integer("list_number").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  amount: numeric("amount", { precision: 12, scale: 3 }).notNull().default("0"),
  cardId: integer("card_id"),
  notes: text("notes"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
  userId: integer("user_id"),
  userName: text("user_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type OwnerReturn = typeof ownerReturnsTable.$inferSelect;

export const ownerWithdrawalsTable = pgTable("sm_owner_withdrawals", {
  id: serial("id").primaryKey(),
  listNumber: integer("list_number").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  amount: numeric("amount", { precision: 12, scale: 3 }).notNull().default("0"),
  cardId: integer("card_id"),
  notes: text("notes"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
  userId: integer("user_id"),
  userName: text("user_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type OwnerWithdrawal = typeof ownerWithdrawalsTable.$inferSelect;

export const customersSmTable = pgTable("sm_customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  notes: text("notes"),
  openingBalance: numeric("opening_balance", { precision: 12, scale: 3 }).notNull().default("0"),
  balance: numeric("balance", { precision: 12, scale: 3 }).notNull().default("0"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type CustomerSm = typeof customersSmTable.$inferSelect;

export const suppliersSmTable = pgTable("sm_suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contactPerson: text("contact_person"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  taxNumber: text("tax_number"),
  openingBalance: numeric("opening_balance", { precision: 12, scale: 3 }).notNull().default("0"),
  balance: numeric("balance", { precision: 12, scale: 3 }).notNull().default("0"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type SupplierSm = typeof suppliersSmTable.$inferSelect;

/* Extra movement tables the stock/cost recompute helpers read from. */
export const damagesTable = pgTable("sm_damages", {
  id: serial("id").primaryKey(),
  listNumber: integer("list_number").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  productId: integer("product_id"),
  productName: text("product_name").notNull(),
  barcode: text("barcode"),
  qtyBig: numeric("qty_big", { precision: 12, scale: 3 }).notNull().default("0"),
  qtySmall: numeric("qty_small", { precision: 12, scale: 3 }).notNull().default("0"),
  bigUnit: text("big_unit"),
  smallUnit: text("small_unit"),
  purchasePrice: numeric("purchase_price", { precision: 12, scale: 3 }).notNull().default("0"),
  amount: numeric("amount", { precision: 12, scale: 3 }).notNull().default("0"),
  reason: text("reason"),
  notes: text("notes"),
  branchId: integer("branch_id"),
  branchName: text("branch_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type Damage = typeof damagesTable.$inferSelect;

export const stockTransfersTable = pgTable("sm_stock_transfers", {
  id: serial("id").primaryKey(),
  transferNumber: integer("transfer_number").notNull(),
  fromBranchId: integer("from_branch_id").notNull(),
  toBranchId: integer("to_branch_id").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("completed"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const stockTransferItemsTable = pgTable("sm_stock_transfer_items", {
  id: serial("id").primaryKey(),
  transferId: integer("transfer_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
});
export type StockTransfer = typeof stockTransfersTable.$inferSelect;
export type StockTransferItem = typeof stockTransferItemsTable.$inferSelect;

export const inventoryAdjustmentsTable = pgTable("sm_inventory_adjustments", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  branchId: integer("branch_id"),
  adjustmentType: text("adjustment_type").notNull(),
  quantityChange: numeric("quantity_change", { precision: 12, scale: 3 }).notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type InventoryAdjustment = typeof inventoryAdjustmentsTable.$inferSelect;
