import { db } from "./db";
import {
  addresses, supplierAddresses, units, categories, categoryGroups, transferOffices, banks, customsClearances, warehouses, representatives,
  users, products, clients, accounts, invoices, transactions, purchaseInvoices, purchaseInvoiceItems,
  supplierPayments, supplierAdjustments, bankTransactions, customsClearanceTransactions, clearancePurchaseInvoices, transferOfficeTransactions,
  externalDebts, externalDebtTransactions, owners, ownerTransactions, expenseTypes, expenses,
  salesInvoices, salesInvoiceItems, salesReturns, salesReturnItems, purchaseReturns, purchaseReturnItems, notifications, agentPayments, agentReceipts,
  companyProfile,
  type Address, type InsertAddress,
  type Unit, type InsertUnit,
  type Category, type InsertCategory,
  type CategoryGroup, type InsertCategoryGroup,
  type TransferOffice, type InsertTransferOffice,
  type Bank, type InsertBank,
  type CustomsClearance, type InsertCustomsClearance,
  type Warehouse, type InsertWarehouse,
  type Representative, type InsertRepresentative,
  type User, type InsertUser,
  type Product, type InsertProduct,
  type Client, type InsertClient,
  type Account, type InsertAccount,
  type Invoice, type InsertInvoice,
  type Transaction, type InsertTransaction,
  type PurchaseInvoice, type InsertPurchaseInvoice,
  type PurchaseInvoiceItem, type InsertPurchaseInvoiceItem,
  type SupplierPayment, type InsertSupplierPayment,
  type SupplierAdjustment, type InsertSupplierAdjustment,
  type BankTransaction, type InsertBankTransaction,
  type CustomsClearanceTransaction, type InsertCustomsClearanceTransaction,
  type ClearancePurchaseInvoice, type InsertClearancePurchaseInvoice,
  type TransferOfficeTransaction, type InsertTransferOfficeTransaction,
  type ExternalDebt, type InsertExternalDebt,
  type ExternalDebtTransaction, type InsertExternalDebtTransaction,
  type Owner, type InsertOwner,
  type SalesInvoice, type InsertSalesInvoice,
  type SalesInvoiceItem, type InsertSalesInvoiceItem,
  type SalesReturn, type InsertSalesReturn,
  type SalesReturnItem, type InsertSalesReturnItem,
  type PurchaseReturn, type InsertPurchaseReturn,
  type PurchaseReturnItem, type InsertPurchaseReturnItem,
  type Notification, type InsertNotification,
  type OwnerTransaction, type InsertOwnerTransaction,
  type ExpenseType, type InsertExpenseType,
  type Expense, type InsertExpense,
  type CustomerReceipt, type InsertCustomerReceipt,
  type AgentPayment, type InsertAgentPayment,
  type AgentReceipt, type InsertAgentReceipt,
  type CompanyProfile, type InsertCompanyProfile,
  type CurrencyExchange, type InsertCurrencyExchange,
  type WarehouseTransfer, type InsertWarehouseTransfer,
  type WarehouseTransferItem, type InsertWarehouseTransferItem,
  type ProductDamage, type InsertProductDamage,
  type ProductDamageItem, type InsertProductDamageItem,
  customerReceipts, currencyExchanges, warehouseTransfers, warehouseTransferItems,
  productDamages, productDamageItems
} from "@shared/schema";
import { z } from "zod";
import { insertSupplierAddressSchema } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import { randomUUID } from "crypto";

type SupplierAddress = typeof supplierAddresses.$inferSelect;
type InsertSupplierAddress = z.infer<typeof insertSupplierAddressSchema>;

export interface IStorage {
  getAddresses(): Promise<Address[]>;
  createAddress(address: InsertAddress): Promise<Address>;
  updateAddress(id: number, address: InsertAddress): Promise<Address>;
  deleteAddress(id: number): Promise<void>;

  getSupplierAddresses(): Promise<SupplierAddress[]>;
  createSupplierAddress(address: InsertSupplierAddress): Promise<SupplierAddress>;
  updateSupplierAddress(id: number, address: InsertSupplierAddress): Promise<SupplierAddress>;
  deleteSupplierAddress(id: number): Promise<void>;

  getUnits(): Promise<Unit[]>;
  createUnit(unit: InsertUnit): Promise<Unit>;
  updateUnit(id: number, unit: InsertUnit): Promise<Unit>;
  deleteUnit(id: number): Promise<void>;

  getCategories(): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: number, category: InsertCategory): Promise<Category>;
  deleteCategory(id: number): Promise<void>;

  getCategoryGroups(): Promise<CategoryGroup[]>;
  getCategoryGroupsByCategoryId(categoryId: number): Promise<CategoryGroup[]>;
  createCategoryGroup(group: InsertCategoryGroup): Promise<CategoryGroup>;
  updateCategoryGroup(id: number, group: InsertCategoryGroup): Promise<CategoryGroup>;
  deleteCategoryGroup(id: number): Promise<void>;

  getTransferOffices(): Promise<TransferOffice[]>;
  createTransferOffice(office: InsertTransferOffice): Promise<TransferOffice>;
  updateTransferOffice(id: number, office: InsertTransferOffice): Promise<TransferOffice>;
  deleteTransferOffice(id: number): Promise<void>;

  getBanks(): Promise<Bank[]>;
  createBank(bank: InsertBank): Promise<Bank>;
  updateBank(id: number, bank: InsertBank): Promise<Bank>;
  deleteBank(id: number): Promise<void>;

  getCustomsClearances(): Promise<CustomsClearance[]>;
  createCustomsClearance(cc: InsertCustomsClearance): Promise<CustomsClearance>;
  updateCustomsClearance(id: number, cc: InsertCustomsClearance): Promise<CustomsClearance>;
  deleteCustomsClearance(id: number): Promise<void>;

  getWarehouses(): Promise<Warehouse[]>;
  createWarehouse(wh: InsertWarehouse): Promise<Warehouse>;
  updateWarehouse(id: number, wh: InsertWarehouse): Promise<Warehouse>;
  deleteWarehouse(id: number): Promise<void>;

  getRepresentatives(): Promise<Representative[]>;
  createRepresentative(rep: InsertRepresentative): Promise<Representative>;
  updateRepresentative(id: number, rep: InsertRepresentative): Promise<Representative>;
  deleteRepresentative(id: number): Promise<void>;

  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByRole(role: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  
  getProducts(): Promise<Product[]>;
  getNextProductCode(): Promise<string>;
  findProductDuplicates(input: { barcode?: string; name?: string; nameEn?: string }, excludeId?: number): Promise<{ field: "barcode" | "name" | "nameEn"; value: string }[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  
  getClients(): Promise<Client[]>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: number, client: Partial<InsertClient>): Promise<Client>;
  deleteClient(id: number): Promise<void>;
  
  getAccounts(): Promise<Account[]>;
  createAccount(account: InsertAccount): Promise<Account>;
  
  getInvoices(): Promise<Invoice[]>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  
  getTransactions(): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;



  getPurchaseInvoices(): Promise<PurchaseInvoice[]>;
  getPurchaseInvoice(id: number): Promise<PurchaseInvoice | undefined>;
  createPurchaseInvoice(invoice: InsertPurchaseInvoice): Promise<PurchaseInvoice>;
  getPurchaseInvoiceItems(invoiceId: number): Promise<PurchaseInvoiceItem[]>;
  createPurchaseInvoiceItems(items: InsertPurchaseInvoiceItem[]): Promise<PurchaseInvoiceItem[]>;
  getNextPurchaseInvoiceNumber(): Promise<string>;

  getSupplierPayments(): Promise<SupplierPayment[]>;
  createSupplierPayment(payment: InsertSupplierPayment): Promise<SupplierPayment>;

  getSupplierAdjustments(): Promise<SupplierAdjustment[]>;
  createSupplierAdjustment(adj: InsertSupplierAdjustment): Promise<SupplierAdjustment>;

  getBankTransactions(): Promise<BankTransaction[]>;
  getBankTransactionsByBankId(bankId: number): Promise<BankTransaction[]>;
  createBankTransaction(txn: InsertBankTransaction): Promise<BankTransaction>;

  getCustomsClearanceTransactions(): Promise<CustomsClearanceTransaction[]>;
  getCustomsClearanceTransactionsByClearanceId(clearanceId: number): Promise<CustomsClearanceTransaction[]>;
  createCustomsClearanceTransaction(txn: InsertCustomsClearanceTransaction): Promise<CustomsClearanceTransaction>;

  getClearancePurchaseInvoices(): Promise<ClearancePurchaseInvoice[]>;
  createClearancePurchaseInvoice(invoice: InsertClearancePurchaseInvoice): Promise<ClearancePurchaseInvoice>;
  updateClearancePurchaseInvoice(id: number, invoice: Partial<InsertClearancePurchaseInvoice>): Promise<ClearancePurchaseInvoice>;
  deleteClearancePurchaseInvoice(id: number): Promise<void>;

  getTransferOfficeTransactions(): Promise<TransferOfficeTransaction[]>;
  getTransferOfficeTransactionsByOfficeId(officeId: number): Promise<TransferOfficeTransaction[]>;
  createTransferOfficeTransaction(txn: InsertTransferOfficeTransaction): Promise<TransferOfficeTransaction>;

  getExternalDebts(): Promise<ExternalDebt[]>;
  createExternalDebt(debt: InsertExternalDebt): Promise<ExternalDebt>;
  updateExternalDebt(id: number, debt: InsertExternalDebt): Promise<ExternalDebt>;
  deleteExternalDebt(id: number): Promise<void>;

  getExternalDebtTransactions(): Promise<ExternalDebtTransaction[]>;
  getExternalDebtTransactionsByDebtId(debtId: number): Promise<ExternalDebtTransaction[]>;
  createExternalDebtTransaction(txn: InsertExternalDebtTransaction): Promise<ExternalDebtTransaction>;

  getOwners(): Promise<Owner[]>;
  createOwner(owner: InsertOwner): Promise<Owner>;
  updateOwner(id: number, owner: InsertOwner): Promise<Owner>;
  deleteOwner(id: number): Promise<void>;

  getOwnerTransactions(): Promise<OwnerTransaction[]>;
  getOwnerTransactionsByOwnerId(ownerId: number): Promise<OwnerTransaction[]>;
  createOwnerTransaction(txn: InsertOwnerTransaction): Promise<OwnerTransaction>;

  getExpenseTypes(): Promise<ExpenseType[]>;
  createExpenseType(et: InsertExpenseType): Promise<ExpenseType>;
  updateExpenseType(id: number, et: InsertExpenseType): Promise<ExpenseType>;
  deleteExpenseType(id: number): Promise<void>;

  getExpenses(): Promise<Expense[]>;
  createExpense(exp: InsertExpense): Promise<Expense>;

  getSalesInvoices(): Promise<SalesInvoice[]>;
  getSalesInvoice(id: number): Promise<SalesInvoice | undefined>;
  createSalesInvoice(invoice: InsertSalesInvoice): Promise<SalesInvoice>;
  updateSalesInvoiceStatus(id: number, status: string): Promise<SalesInvoice>;
  getSalesInvoiceItems(invoiceId: number): Promise<SalesInvoiceItem[]>;
  createSalesInvoiceItems(items: InsertSalesInvoiceItem[]): Promise<SalesInvoiceItem[]>;
  getNextSalesInvoiceNumber(): Promise<string>;

  getSalesReturns(): Promise<SalesReturn[]>;
  getSalesReturn(id: number): Promise<SalesReturn | undefined>;
  createSalesReturn(ret: InsertSalesReturn): Promise<SalesReturn>;
  updateSalesReturnStatus(id: number, status: string): Promise<SalesReturn>;
  getSalesReturnItems(returnId: number): Promise<SalesReturnItem[]>;
  createSalesReturnItems(items: InsertSalesReturnItem[]): Promise<SalesReturnItem[]>;
  getNextSalesReturnNumber(): Promise<string>;

  getPurchaseReturns(): Promise<PurchaseReturn[]>;
  getPurchaseReturn(id: number): Promise<PurchaseReturn | undefined>;
  createPurchaseReturn(ret: InsertPurchaseReturn): Promise<PurchaseReturn>;
  updatePurchaseReturnStatus(id: number, status: string): Promise<PurchaseReturn>;
  getPurchaseReturnItems(returnId: number): Promise<PurchaseReturnItem[]>;
  createPurchaseReturnItems(items: InsertPurchaseReturnItem[]): Promise<PurchaseReturnItem[]>;
  getNextPurchaseReturnNumber(): Promise<string>;

  getCustomerReceipts(): Promise<CustomerReceipt[]>;
  getCustomerReceiptsByCustomerId(customerId: number): Promise<CustomerReceipt[]>;
  createCustomerReceipt(receipt: InsertCustomerReceipt): Promise<CustomerReceipt>;

  getAgentPayments(): Promise<AgentPayment[]>;
  getAgentPaymentsByAgentId(agentId: number): Promise<AgentPayment[]>;
  createAgentPayment(payment: InsertAgentPayment): Promise<AgentPayment>;

  getAgentReceipts(): Promise<AgentReceipt[]>;
  createAgentReceipt(receipt: InsertAgentReceipt): Promise<AgentReceipt>;

  getCurrencyExchanges(): Promise<CurrencyExchange[]>;
  createCurrencyExchange(exchange: InsertCurrencyExchange): Promise<CurrencyExchange>;
  deleteCurrencyExchange(id: number): Promise<void>;

  getWarehouseTransfers(): Promise<WarehouseTransfer[]>;
  getWarehouseTransferItems(transferId: number): Promise<WarehouseTransferItem[]>;
  createWarehouseTransfer(transfer: InsertWarehouseTransfer): Promise<WarehouseTransfer>;
  createWarehouseTransferItem(item: InsertWarehouseTransferItem): Promise<WarehouseTransferItem>;
  getNextTransferNumber(): Promise<string>;

  getProductDamages(): Promise<ProductDamage[]>;
  getProductDamageItems(damageId: number): Promise<ProductDamageItem[]>;
  createProductDamage(damage: InsertProductDamage): Promise<ProductDamage>;
  createProductDamageItem(item: InsertProductDamageItem): Promise<ProductDamageItem>;
  getNextDamageNumber(): Promise<string>;

  getNotifications(targetRole?: string): Promise<Notification[]>;
  createNotification(notif: InsertNotification): Promise<Notification>;
  markNotificationRead(id: number): Promise<void>;
  getUnreadNotificationCount(targetRole?: string): Promise<number>;

  getCompanyProfile(): Promise<CompanyProfile | undefined>;
  upsertCompanyProfile(profile: InsertCompanyProfile): Promise<CompanyProfile>;
}

export class DatabaseStorage implements IStorage {
  async getAddresses(): Promise<Address[]> {
    return await db.select().from(addresses);
  }

  async createAddress(address: InsertAddress): Promise<Address> {
    const [created] = await db.insert(addresses).values(address).returning();
    return created;
  }

  async updateAddress(id: number, address: InsertAddress): Promise<Address> {
    const [updated] = await db.update(addresses).set(address).where(eq(addresses.id, id)).returning();
    return updated;
  }

  async deleteAddress(id: number): Promise<void> {
    await db.delete(addresses).where(eq(addresses.id, id));
  }

  async getSupplierAddresses(): Promise<SupplierAddress[]> {
    return await db.select().from(supplierAddresses);
  }

  async createSupplierAddress(address: InsertSupplierAddress): Promise<SupplierAddress> {
    const [created] = await db.insert(supplierAddresses).values(address).returning();
    return created;
  }

  async updateSupplierAddress(id: number, address: InsertSupplierAddress): Promise<SupplierAddress> {
    const [updated] = await db.update(supplierAddresses).set(address).where(eq(supplierAddresses.id, id)).returning();
    return updated;
  }

  async deleteSupplierAddress(id: number): Promise<void> {
    await db.delete(supplierAddresses).where(eq(supplierAddresses.id, id));
  }

  async getUnits(): Promise<Unit[]> {
    return await db.select().from(units);
  }

  async createUnit(unit: InsertUnit): Promise<Unit> {
    const [created] = await db.insert(units).values(unit).returning();
    return created;
  }

  async updateUnit(id: number, unit: InsertUnit): Promise<Unit> {
    const [updated] = await db.update(units).set(unit).where(eq(units.id, id)).returning();
    return updated;
  }

  async deleteUnit(id: number): Promise<void> {
    await db.delete(units).where(eq(units.id, id));
  }

  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [created] = await db.insert(categories).values(category).returning();
    return created;
  }

  async updateCategory(id: number, category: InsertCategory): Promise<Category> {
    const [updated] = await db.update(categories).set(category).where(eq(categories.id, id)).returning();
    return updated;
  }

  async deleteCategory(id: number): Promise<void> {
    await db.delete(categoryGroups).where(eq(categoryGroups.categoryId, id));
    await db.delete(categories).where(eq(categories.id, id));
  }

  async getCategoryGroups(): Promise<CategoryGroup[]> {
    return await db.select().from(categoryGroups);
  }

  async getCategoryGroupsByCategoryId(categoryId: number): Promise<CategoryGroup[]> {
    return await db.select().from(categoryGroups).where(eq(categoryGroups.categoryId, categoryId));
  }

  async createCategoryGroup(group: InsertCategoryGroup): Promise<CategoryGroup> {
    const [created] = await db.insert(categoryGroups).values(group).returning();
    return created;
  }

  async updateCategoryGroup(id: number, group: InsertCategoryGroup): Promise<CategoryGroup> {
    const [updated] = await db.update(categoryGroups).set(group).where(eq(categoryGroups.id, id)).returning();
    return updated;
  }

  async deleteCategoryGroup(id: number): Promise<void> {
    await db.delete(categoryGroups).where(eq(categoryGroups.id, id));
  }

  async getTransferOffices(): Promise<TransferOffice[]> {
    return await db.select().from(transferOffices);
  }
  async createTransferOffice(office: InsertTransferOffice): Promise<TransferOffice> {
    const [created] = await db.insert(transferOffices).values(office).returning();
    return created;
  }
  async updateTransferOffice(id: number, office: InsertTransferOffice): Promise<TransferOffice> {
    const [updated] = await db.update(transferOffices).set(office).where(eq(transferOffices.id, id)).returning();
    return updated;
  }
  async deleteTransferOffice(id: number): Promise<void> {
    await db.delete(transferOffices).where(eq(transferOffices.id, id));
  }

  async getBanks(): Promise<Bank[]> {
    return await db.select().from(banks);
  }
  async createBank(bank: InsertBank): Promise<Bank> {
    const [created] = await db.insert(banks).values(bank).returning();
    return created;
  }
  async updateBank(id: number, bank: InsertBank): Promise<Bank> {
    const [updated] = await db.update(banks).set(bank).where(eq(banks.id, id)).returning();
    return updated;
  }
  async deleteBank(id: number): Promise<void> {
    await db.delete(banks).where(eq(banks.id, id));
  }

  async getCustomsClearances(): Promise<CustomsClearance[]> {
    return await db.select().from(customsClearances);
  }
  async createCustomsClearance(cc: InsertCustomsClearance): Promise<CustomsClearance> {
    const [created] = await db.insert(customsClearances).values(cc).returning();
    return created;
  }
  async updateCustomsClearance(id: number, cc: InsertCustomsClearance): Promise<CustomsClearance> {
    const [updated] = await db.update(customsClearances).set(cc).where(eq(customsClearances.id, id)).returning();
    return updated;
  }
  async deleteCustomsClearance(id: number): Promise<void> {
    await db.delete(customsClearances).where(eq(customsClearances.id, id));
  }

  async getWarehouses(): Promise<Warehouse[]> {
    return await db.select().from(warehouses);
  }
  async createWarehouse(wh: InsertWarehouse): Promise<Warehouse> {
    const [created] = await db.insert(warehouses).values(wh).returning();
    return created;
  }
  async updateWarehouse(id: number, wh: InsertWarehouse): Promise<Warehouse> {
    const [updated] = await db.update(warehouses).set(wh).where(eq(warehouses.id, id)).returning();
    return updated;
  }
  async deleteWarehouse(id: number): Promise<void> {
    await db.delete(warehouses).where(eq(warehouses.id, id));
  }

  async getRepresentatives(): Promise<Representative[]> {
    return await db.select().from(representatives);
  }
  async createRepresentative(rep: InsertRepresentative): Promise<Representative> {
    const [created] = await db.insert(representatives).values(rep).returning();
    return created;
  }
  async updateRepresentative(id: number, rep: InsertRepresentative): Promise<Representative> {
    const [updated] = await db.update(representatives).set(rep).where(eq(representatives.id, id)).returning();
    return updated;
  }
  async deleteRepresentative(id: number): Promise<void> {
    await db.delete(representatives).where(eq(representatives.id, id));
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByRole(role: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.role, role));
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.createdAt);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user;
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }

  async getNextProductCode(): Promise<string> {
    const rows = await db.select({ code: products.code, id: products.id }).from(products);
    let max = 0;
    for (const row of rows) {
      const fromCode = parseInt(String(row.code ?? ""), 10);
      if (Number.isFinite(fromCode) && fromCode > max) max = fromCode;
    }
    return String(max + 1);
  }

  async findProductDuplicates(
    input: { barcode?: string; name?: string; nameEn?: string },
    excludeId?: number,
  ): Promise<{ field: "barcode" | "name" | "nameEn"; value: string }[]> {
    const rows = await db.select({
      id: products.id,
      barcode: products.barcode,
      name: products.name,
      nameEn: products.nameEn,
    }).from(products);
    const conflicts: { field: "barcode" | "name" | "nameEn"; value: string }[] = [];
    const barcode = String(input.barcode ?? "").trim();
    const name = String(input.name ?? "").trim();
    const nameEn = String(input.nameEn ?? "").trim();
    for (const row of rows) {
      if (excludeId != null && row.id === excludeId) continue;
      if (barcode && String(row.barcode ?? "").trim().toLowerCase() === barcode.toLowerCase()) {
        conflicts.push({ field: "barcode", value: barcode });
      }
      if (name && String(row.name ?? "").trim().toLowerCase() === name.toLowerCase()) {
        conflicts.push({ field: "name", value: name });
      }
      if (nameEn && String(row.nameEn ?? "").trim().toLowerCase() === nameEn.toLowerCase()) {
        conflicts.push({ field: "nameEn", value: nameEn });
      }
    }
    // de-dupe by field
    const seen = new Set<string>();
    return conflicts.filter((c) => {
      if (seen.has(c.field)) return false;
      seen.add(c.field);
      return true;
    });
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const payload: InsertProduct & { code?: string } = { ...product };
    if (!payload.code || !String(payload.code).trim()) {
      payload.code = await this.getNextProductCode();
    }
    const [created] = await db.insert(products).values(payload).returning();
    return created;
  }

  async updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product> {
    const { code: _ignored, ...safe } = product as Partial<InsertProduct> & { code?: string };
    const [updated] = await db.update(products).set(safe).where(eq(products.id, id)).returning();
    return updated;
  }

  async deleteProduct(id: number): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  async getClients(): Promise<Client[]> {
    return await db.select().from(clients);
  }

  async getNextSupplierCode(): Promise<string> {
    const rows = await db
      .select({ code: clients.code, id: clients.id })
      .from(clients)
      .where(eq(clients.type, "supplier"));
    let max = 0;
    for (const row of rows) {
      const fromCode = parseInt(String(row.code ?? ""), 10);
      if (Number.isFinite(fromCode) && fromCode > max) max = fromCode;
    }
    if (max === 0) {
      for (const row of rows) {
        if (row.id > max) max = row.id;
      }
    }
    return String(max + 1);
  }

  async createClient(client: InsertClient): Promise<Client> {
    const payload: InsertClient & { code?: string | null } = { ...client };
    if (client.type === "supplier") {
      // Retry a few times in case of concurrent inserts racing on unique code.
      for (let attempt = 0; attempt < 5; attempt++) {
        payload.code = await this.getNextSupplierCode();
        try {
          const [created] = await db.insert(clients).values(payload).returning();
          return created;
        } catch (err: any) {
          if (err?.code === "23505" && String(err?.constraint || "").includes("code")) {
            continue;
          }
          throw err;
        }
      }
      throw new Error("Failed to allocate unique supplier code");
    }
    const [created] = await db.insert(clients).values(payload).returning();
    return created;
  }

  async updateClient(id: number, client: Partial<InsertClient>): Promise<Client> {
    const { code: _ignoredCode, ...safeClient } = client as Partial<InsertClient> & { code?: string | null };
    const [updated] = await db.update(clients).set(safeClient).where(eq(clients.id, id)).returning();
    return updated;
  }

  async deleteClient(id: number): Promise<void> {
    await db.delete(clients).where(eq(clients.id, id));
  }

  async getAccounts(): Promise<Account[]> {
    return await db.select().from(accounts);
  }

  async createAccount(account: InsertAccount): Promise<Account> {
    const [created] = await db.insert(accounts).values(account).returning();
    return created;
  }

  async getInvoices(): Promise<Invoice[]> {
    return await db.select().from(invoices);
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [created] = await db.insert(invoices).values(invoice).returning();
    return created;
  }

  async getTransactions(): Promise<Transaction[]> {
    return await db.select().from(transactions);
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [created] = await db.insert(transactions).values(transaction).returning();
    return created;
  }
  async getPurchaseInvoices(): Promise<PurchaseInvoice[]> {
    return await db.select().from(purchaseInvoices).orderBy(purchaseInvoices.id);
  }

  async getPurchaseInvoice(id: number): Promise<PurchaseInvoice | undefined> {
    const [inv] = await db.select().from(purchaseInvoices).where(eq(purchaseInvoices.id, id));
    return inv;
  }

  async createPurchaseInvoice(invoice: InsertPurchaseInvoice): Promise<PurchaseInvoice> {
    const [created] = await db.insert(purchaseInvoices).values(invoice).returning();
    return created;
  }

  async getPurchaseInvoiceItems(invoiceId: number): Promise<PurchaseInvoiceItem[]> {
    return await db.select().from(purchaseInvoiceItems).where(eq(purchaseInvoiceItems.invoiceId, invoiceId));
  }

  async createPurchaseInvoiceItems(items: InsertPurchaseInvoiceItem[]): Promise<PurchaseInvoiceItem[]> {
    if (items.length === 0) return [];
    const created = await db.insert(purchaseInvoiceItems).values(items).returning();
    return created;
  }

  async getNextPurchaseInvoiceNumber(): Promise<string> {
    const [result] = await db.select({ maxNum: sql<number>`COALESCE(MAX(CAST(${purchaseInvoices.invoiceNumber} AS INTEGER)), 0)` }).from(purchaseInvoices);
    return String((result?.maxNum || 0) + 1).padStart(6, '0');
  }

  async getSupplierPayments(): Promise<SupplierPayment[]> {
    return await db.select().from(supplierPayments).orderBy(sql`${supplierPayments.createdAt} DESC`);
  }

  async createSupplierPayment(payment: InsertSupplierPayment): Promise<SupplierPayment> {
    const [created] = await db.insert(supplierPayments).values(payment).returning();
    return created;
  }

  async getSupplierAdjustments(): Promise<SupplierAdjustment[]> {
    return await db.select().from(supplierAdjustments).orderBy(sql`${supplierAdjustments.createdAt} DESC`);
  }

  async createSupplierAdjustment(adj: InsertSupplierAdjustment): Promise<SupplierAdjustment> {
    const [created] = await db.insert(supplierAdjustments).values(adj).returning();
    return created;
  }

  async getBankTransactions(): Promise<BankTransaction[]> {
    return await db.select().from(bankTransactions).orderBy(sql`${bankTransactions.createdAt} DESC`);
  }

  async getBankTransactionsByBankId(bankId: number): Promise<BankTransaction[]> {
    return await db.select().from(bankTransactions).where(eq(bankTransactions.bankId, bankId)).orderBy(sql`${bankTransactions.date} ASC, ${bankTransactions.time} ASC`);
  }

  async createBankTransaction(txn: InsertBankTransaction): Promise<BankTransaction> {
    const [created] = await db.insert(bankTransactions).values(txn).returning();
    return created;
  }

  async getCustomsClearanceTransactions(): Promise<CustomsClearanceTransaction[]> {
    return await db.select().from(customsClearanceTransactions).orderBy(sql`${customsClearanceTransactions.createdAt} DESC`);
  }

  async getCustomsClearanceTransactionsByClearanceId(clearanceId: number): Promise<CustomsClearanceTransaction[]> {
    return await db.select().from(customsClearanceTransactions).where(eq(customsClearanceTransactions.clearanceId, clearanceId)).orderBy(sql`${customsClearanceTransactions.date} ASC, ${customsClearanceTransactions.time} ASC`);
  }

  async createCustomsClearanceTransaction(txn: InsertCustomsClearanceTransaction): Promise<CustomsClearanceTransaction> {
    const [created] = await db.insert(customsClearanceTransactions).values(txn).returning();
    return created;
  }

  async getClearancePurchaseInvoices(): Promise<ClearancePurchaseInvoice[]> {
    return await db.select().from(clearancePurchaseInvoices).orderBy(sql`${clearancePurchaseInvoices.createdAt} DESC`);
  }

  async createClearancePurchaseInvoice(invoice: InsertClearancePurchaseInvoice): Promise<ClearancePurchaseInvoice> {
    const [created] = await db.insert(clearancePurchaseInvoices).values(invoice).returning();
    return created;
  }

  async updateClearancePurchaseInvoice(id: number, invoice: Partial<InsertClearancePurchaseInvoice>): Promise<ClearancePurchaseInvoice> {
    const [updated] = await db.update(clearancePurchaseInvoices).set(invoice).where(eq(clearancePurchaseInvoices.id, id)).returning();
    return updated;
  }

  async deleteClearancePurchaseInvoice(id: number): Promise<void> {
    await db.delete(clearancePurchaseInvoices).where(eq(clearancePurchaseInvoices.id, id));
  }

  async getTransferOfficeTransactions(): Promise<TransferOfficeTransaction[]> {
    return await db.select().from(transferOfficeTransactions).orderBy(sql`${transferOfficeTransactions.createdAt} DESC`);
  }

  async getTransferOfficeTransactionsByOfficeId(officeId: number): Promise<TransferOfficeTransaction[]> {
    return await db.select().from(transferOfficeTransactions).where(eq(transferOfficeTransactions.officeId, officeId)).orderBy(sql`${transferOfficeTransactions.date} ASC, ${transferOfficeTransactions.time} ASC`);
  }

  async createTransferOfficeTransaction(txn: InsertTransferOfficeTransaction): Promise<TransferOfficeTransaction> {
    const [created] = await db.insert(transferOfficeTransactions).values(txn).returning();
    return created;
  }

  async getExternalDebts(): Promise<ExternalDebt[]> {
    return await db.select().from(externalDebts);
  }
  async createExternalDebt(debt: InsertExternalDebt): Promise<ExternalDebt> {
    const [created] = await db.insert(externalDebts).values(debt).returning();
    return created;
  }
  async updateExternalDebt(id: number, debt: InsertExternalDebt): Promise<ExternalDebt> {
    const [updated] = await db.update(externalDebts).set(debt).where(eq(externalDebts.id, id)).returning();
    return updated;
  }
  async deleteExternalDebt(id: number): Promise<void> {
    await db.delete(externalDebts).where(eq(externalDebts.id, id));
  }

  async getExternalDebtTransactions(): Promise<ExternalDebtTransaction[]> {
    return await db.select().from(externalDebtTransactions).orderBy(sql`${externalDebtTransactions.createdAt} DESC`);
  }
  async getExternalDebtTransactionsByDebtId(debtId: number): Promise<ExternalDebtTransaction[]> {
    return await db.select().from(externalDebtTransactions).where(eq(externalDebtTransactions.debtId, debtId)).orderBy(sql`${externalDebtTransactions.date} ASC, ${externalDebtTransactions.time} ASC`);
  }
  async createExternalDebtTransaction(txn: InsertExternalDebtTransaction): Promise<ExternalDebtTransaction> {
    const [created] = await db.insert(externalDebtTransactions).values(txn).returning();
    return created;
  }

  async getOwners(): Promise<Owner[]> {
    return await db.select().from(owners);
  }
  async createOwner(owner: InsertOwner): Promise<Owner> {
    const [created] = await db.insert(owners).values(owner).returning();
    return created;
  }
  async updateOwner(id: number, owner: InsertOwner): Promise<Owner> {
    const [updated] = await db.update(owners).set(owner).where(eq(owners.id, id)).returning();
    return updated;
  }
  async deleteOwner(id: number): Promise<void> {
    await db.delete(owners).where(eq(owners.id, id));
  }

  async getOwnerTransactions(): Promise<OwnerTransaction[]> {
    return await db.select().from(ownerTransactions).orderBy(sql`${ownerTransactions.createdAt} DESC`);
  }
  async getOwnerTransactionsByOwnerId(ownerId: number): Promise<OwnerTransaction[]> {
    return await db.select().from(ownerTransactions).where(eq(ownerTransactions.ownerId, ownerId)).orderBy(sql`${ownerTransactions.date} ASC, ${ownerTransactions.time} ASC`);
  }
  async createOwnerTransaction(txn: InsertOwnerTransaction): Promise<OwnerTransaction> {
    const [created] = await db.insert(ownerTransactions).values(txn).returning();
    return created;
  }

  async getExpenseTypes(): Promise<ExpenseType[]> {
    return await db.select().from(expenseTypes);
  }
  async createExpenseType(et: InsertExpenseType): Promise<ExpenseType> {
    const [created] = await db.insert(expenseTypes).values(et).returning();
    return created;
  }
  async updateExpenseType(id: number, et: InsertExpenseType): Promise<ExpenseType> {
    const [updated] = await db.update(expenseTypes).set(et).where(eq(expenseTypes.id, id)).returning();
    return updated;
  }
  async deleteExpenseType(id: number): Promise<void> {
    await db.delete(expenseTypes).where(eq(expenseTypes.id, id));
  }

  async getExpenses(): Promise<Expense[]> {
    return await db.select().from(expenses).orderBy(sql`${expenses.createdAt} DESC`);
  }
  async createExpense(exp: InsertExpense): Promise<Expense> {
    const [created] = await db.insert(expenses).values(exp).returning();
    return created;
  }

  async getSalesInvoices(): Promise<SalesInvoice[]> {
    return await db.select().from(salesInvoices).orderBy(sql`${salesInvoices.createdAt} DESC`);
  }

  async getSalesInvoice(id: number): Promise<SalesInvoice | undefined> {
    const [inv] = await db.select().from(salesInvoices).where(eq(salesInvoices.id, id));
    return inv;
  }

  async createSalesInvoice(invoice: InsertSalesInvoice): Promise<SalesInvoice> {
    const [created] = await db.insert(salesInvoices).values(invoice).returning();
    return created;
  }

  async updateSalesInvoiceStatus(id: number, status: string): Promise<SalesInvoice> {
    const [updated] = await db.update(salesInvoices).set({ status }).where(eq(salesInvoices.id, id)).returning();
    return updated;
  }

  async getSalesInvoiceItems(invoiceId: number): Promise<SalesInvoiceItem[]> {
    return await db.select().from(salesInvoiceItems).where(eq(salesInvoiceItems.invoiceId, invoiceId));
  }

  async createSalesInvoiceItems(items: InsertSalesInvoiceItem[]): Promise<SalesInvoiceItem[]> {
    if (items.length === 0) return [];
    const created = await db.insert(salesInvoiceItems).values(items).returning();
    return created;
  }

  async getNextSalesInvoiceNumber(): Promise<string> {
    const [result] = await db.select({ maxNum: sql<number>`COALESCE(MAX(CAST(${salesInvoices.invoiceNumber} AS INTEGER)), 0)` }).from(salesInvoices);
    return String((result?.maxNum || 0) + 1).padStart(6, '0');
  }

  async getSalesReturns(): Promise<SalesReturn[]> {
    return await db.select().from(salesReturns).orderBy(sql`${salesReturns.createdAt} DESC`);
  }

  async getSalesReturn(id: number): Promise<SalesReturn | undefined> {
    const [ret] = await db.select().from(salesReturns).where(eq(salesReturns.id, id));
    return ret;
  }

  async createSalesReturn(ret: InsertSalesReturn): Promise<SalesReturn> {
    const [created] = await db.insert(salesReturns).values(ret).returning();
    return created;
  }

  async updateSalesReturnStatus(id: number, status: string): Promise<SalesReturn> {
    const [updated] = await db.update(salesReturns).set({ status }).where(eq(salesReturns.id, id)).returning();
    return updated;
  }

  async getSalesReturnItems(returnId: number): Promise<SalesReturnItem[]> {
    return await db.select().from(salesReturnItems).where(eq(salesReturnItems.returnId, returnId));
  }

  async createSalesReturnItems(items: InsertSalesReturnItem[]): Promise<SalesReturnItem[]> {
    if (items.length === 0) return [];
    const created = await db.insert(salesReturnItems).values(items).returning();
    return created;
  }

  async getNextSalesReturnNumber(): Promise<string> {
    const [result] = await db.select({ maxNum: sql<number>`COALESCE(MAX(CAST(${salesReturns.returnNumber} AS INTEGER)), 0)` }).from(salesReturns);
    return String((result?.maxNum || 0) + 1).padStart(6, '0');
  }

  async getPurchaseReturns(): Promise<PurchaseReturn[]> {
    return await db.select().from(purchaseReturns).orderBy(sql`${purchaseReturns.createdAt} DESC`);
  }

  async getPurchaseReturn(id: number): Promise<PurchaseReturn | undefined> {
    const [ret] = await db.select().from(purchaseReturns).where(eq(purchaseReturns.id, id));
    return ret;
  }

  async createPurchaseReturn(ret: InsertPurchaseReturn): Promise<PurchaseReturn> {
    const [created] = await db.insert(purchaseReturns).values(ret).returning();
    return created;
  }

  async updatePurchaseReturnStatus(id: number, status: string): Promise<PurchaseReturn> {
    const [updated] = await db.update(purchaseReturns).set({ status }).where(eq(purchaseReturns.id, id)).returning();
    return updated;
  }

  async getPurchaseReturnItems(returnId: number): Promise<PurchaseReturnItem[]> {
    return await db.select().from(purchaseReturnItems).where(eq(purchaseReturnItems.returnId, returnId));
  }

  async createPurchaseReturnItems(items: InsertPurchaseReturnItem[]): Promise<PurchaseReturnItem[]> {
    if (items.length === 0) return [];
    const created = await db.insert(purchaseReturnItems).values(items).returning();
    return created;
  }

  async getNextPurchaseReturnNumber(): Promise<string> {
    const [result] = await db.select({ maxNum: sql<number>`COALESCE(MAX(CAST(${purchaseReturns.returnNumber} AS INTEGER)), 0)` }).from(purchaseReturns);
    return String((result?.maxNum || 0) + 1).padStart(6, '0');
  }

  async getNotifications(targetRole?: string): Promise<Notification[]> {
    if (targetRole) {
      return await db.select().from(notifications)
        .where(sql`${notifications.targetRole} = ${targetRole} OR ${notifications.targetRole} = 'admin_user'`)
        .orderBy(sql`${notifications.createdAt} DESC`);
    }
    return await db.select().from(notifications).orderBy(sql`${notifications.createdAt} DESC`);
  }

  async createNotification(notif: InsertNotification): Promise<Notification> {
    const [created] = await db.insert(notifications).values(notif).returning();
    return created;
  }

  async getCustomerReceipts(): Promise<CustomerReceipt[]> {
    return await db.select().from(customerReceipts).orderBy(sql`${customerReceipts.createdAt} DESC`);
  }

  async getCustomerReceiptsByCustomerId(customerId: number): Promise<CustomerReceipt[]> {
    return await db.select().from(customerReceipts).where(eq(customerReceipts.customerId, customerId)).orderBy(sql`${customerReceipts.date} ASC, ${customerReceipts.time} ASC`);
  }

  async createCustomerReceipt(receipt: InsertCustomerReceipt): Promise<CustomerReceipt> {
    const [created] = await db.insert(customerReceipts).values(receipt).returning();
    return created;
  }

  async getAgentPayments(): Promise<AgentPayment[]> {
    return await db.select().from(agentPayments).orderBy(sql`${agentPayments.createdAt} DESC`);
  }

  async getAgentPaymentsByAgentId(agentId: number): Promise<AgentPayment[]> {
    return await db.select().from(agentPayments).where(eq(agentPayments.agentId, agentId)).orderBy(sql`${agentPayments.date} ASC, ${agentPayments.time} ASC`);
  }

  async createAgentPayment(payment: InsertAgentPayment): Promise<AgentPayment> {
    const [created] = await db.insert(agentPayments).values(payment).returning();
    return created;
  }

  async getAgentReceipts(): Promise<AgentReceipt[]> {
    return await db.select().from(agentReceipts).orderBy(sql`${agentReceipts.createdAt} DESC`);
  }

  async createAgentReceipt(receipt: InsertAgentReceipt): Promise<AgentReceipt> {
    const [created] = await db.insert(agentReceipts).values(receipt).returning();
    return created;
  }

  async getCurrencyExchanges(): Promise<CurrencyExchange[]> {
    return await db.select().from(currencyExchanges).orderBy(sql`${currencyExchanges.createdAt} DESC`);
  }

  async createCurrencyExchange(exchange: InsertCurrencyExchange): Promise<CurrencyExchange> {
    const [created] = await db.insert(currencyExchanges).values(exchange).returning();
    return created;
  }

  async deleteCurrencyExchange(id: number): Promise<void> {
    await db.delete(currencyExchanges).where(eq(currencyExchanges.id, id));
  }

  async getWarehouseTransfers(): Promise<WarehouseTransfer[]> {
    return await db.select().from(warehouseTransfers).orderBy(sql`${warehouseTransfers.createdAt} DESC`);
  }

  async getWarehouseTransferItems(transferId: number): Promise<WarehouseTransferItem[]> {
    return await db.select().from(warehouseTransferItems).where(eq(warehouseTransferItems.transferId, transferId));
  }

  async createWarehouseTransfer(transfer: InsertWarehouseTransfer): Promise<WarehouseTransfer> {
    const [created] = await db.insert(warehouseTransfers).values(transfer).returning();
    return created;
  }

  async createWarehouseTransferItem(item: InsertWarehouseTransferItem): Promise<WarehouseTransferItem> {
    const [created] = await db.insert(warehouseTransferItems).values(item).returning();
    return created;
  }

  async getNextTransferNumber(): Promise<string> {
    const [result] = await db.select({ count: sql<number>`COUNT(*)` }).from(warehouseTransfers);
    const next = (result?.count || 0) + 1;
    return `WT-${String(next).padStart(5, '0')}`;
  }

  async getProductDamages(): Promise<ProductDamage[]> {
    return await db.select().from(productDamages).orderBy(sql`${productDamages.createdAt} DESC`);
  }

  async getProductDamageItems(damageId: number): Promise<ProductDamageItem[]> {
    return await db.select().from(productDamageItems).where(eq(productDamageItems.damageId, damageId));
  }

  async createProductDamage(damage: InsertProductDamage): Promise<ProductDamage> {
    const [created] = await db.insert(productDamages).values(damage).returning();
    return created;
  }

  async createProductDamageItem(item: InsertProductDamageItem): Promise<ProductDamageItem> {
    const [created] = await db.insert(productDamageItems).values(item).returning();
    return created;
  }

  async getNextDamageNumber(): Promise<string> {
    const [result] = await db.select({ count: sql<number>`COUNT(*)` }).from(productDamages);
    const next = (result?.count || 0) + 1;
    return `DMG-${String(next).padStart(5, '0')}`;
  }

  async markNotificationRead(id: number): Promise<void> {
    await db.update(notifications).set({ isRead: 1 }).where(eq(notifications.id, id));
  }

  async getUnreadNotificationCount(targetRole?: string): Promise<number> {
    if (targetRole) {
      const [result] = await db.select({ count: sql<number>`COUNT(*)` }).from(notifications)
        .where(sql`${notifications.isRead} = 0 AND (${notifications.targetRole} = ${targetRole} OR ${notifications.targetRole} = 'admin_user')`);
      return result?.count || 0;
    }
    const [result] = await db.select({ count: sql<number>`COUNT(*)` }).from(notifications).where(eq(notifications.isRead, 0));
    return result?.count || 0;
  }

  async getCompanyProfile(): Promise<CompanyProfile | undefined> {
    const [profile] = await db.select().from(companyProfile).limit(1);
    return profile;
  }

  async upsertCompanyProfile(profile: InsertCompanyProfile): Promise<CompanyProfile> {
    const existing = await this.getCompanyProfile();
    if (existing) {
      const [updated] = await db.update(companyProfile).set(profile).where(eq(companyProfile.id, existing.id)).returning();
      return updated;
    }
    const [created] = await db.insert(companyProfile).values(profile).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();