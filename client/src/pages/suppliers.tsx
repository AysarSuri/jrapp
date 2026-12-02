import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertClientSchema, type Client } from "@shared/routes";
import { z } from "zod";
import { useClients, useCreateClient, useUpdateClient, useDeleteClient } from "@/hooks/use-clients";
import { useSupplierAddresses, useCreateSupplierAddress, useUpdateSupplierAddress, useDeleteSupplierAddress } from "@/hooks/use-supplier-addresses";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AmountInput } from "@/components/amount-input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Loader2, Pencil, Trash2, ArrowLeft, ChevronLeft, ChevronRight, EyeOff, Printer, Building2, Phone, MapPin, Wallet, AlertCircle, Hash, Lock } from "lucide-react";
import { SearchableCombobox } from "@/components/ui/searchable-combobox";
import { IconSupplierList, IconAddress } from "@/components/erp-icons";
import { useQuery } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { formatDate } from "@/lib/format-utils";
import { PRINT_FONT_LINKS } from "@/lib/print-styles";
import { AddressSearchSelect } from "@/components/address-search-select";
import { cn } from "@/lib/utils";
import { CURRENCY_OPTIONS } from "@/pages/settings";
import {
  useDefaultCurrency,
  formatAmount,
  formatAmountInput,
  getCurrencyMeta,
} from "@/hooks/use-default-currency";
import { PageNavActions } from "@/components/page-nav-actions";

const supplierSchema = insertClientSchema.extend({
  type: z.literal("supplier").default("supplier"),
  name: z.string().min(1, "Supplier name is required"),
  oldDebtCurrency: z.string().min(1).default("IQD"),
});

const ITEMS_PER_PAGE = 10;

function openingBalanceOf(
  client: Pick<Client, "oldDebtUsd" | "oldDebtIqd" | "oldDebtCurrency">,
  fallbackCurrency = "IQD",
) {
  const usdAmt = Number(client.oldDebtUsd || 0);
  const iqdAmt = Number(client.oldDebtIqd || 0);
  const stored = client.oldDebtCurrency || "";
  if (stored === "USD") return { amount: usdAmt, currency: "USD" };
  if (stored && stored !== "IQD") return { amount: iqdAmt, currency: stored };
  if (usdAmt !== 0 && iqdAmt === 0) return { amount: usdAmt, currency: "USD" };
  if (iqdAmt !== 0) return { amount: iqdAmt, currency: stored || "IQD" };
  if (usdAmt !== 0) return { amount: usdAmt, currency: "USD" };
  return { amount: 0, currency: stored || fallbackCurrency };
}

function nextSupplierCode(suppliers: Client[]) {
  let max = 0;
  for (const s of suppliers) {
    const fromCode = parseInt(String((s as any).code ?? ""), 10);
    if (Number.isFinite(fromCode) && fromCode > max) max = fromCode;
  }
  if (max === 0) {
    for (const s of suppliers) {
      if (s.id > max) max = s.id;
    }
  }
  return String(max + 1);
}

export default function SuppliersPage() {
  const { t, i18n } = useTranslation();
  const defaultCurrency = useDefaultCurrency();
  const { data: allClients, isLoading } = useClients();
  const { data: dbAddresses } = useSupplierAddresses();
  const { mutate: createSupplierAddr, isPending: isCreatingAddr } = useCreateSupplierAddress();
  const { mutate: updateSupplierAddr, isPending: isUpdatingAddr } = useUpdateSupplierAddress();
  const { mutate: deleteSupplierAddr } = useDeleteSupplierAddress();
  const { mutate: createClient, isPending: isCreating } = useCreateClient();
  const { mutate: updateClient, isPending: isUpdating } = useUpdateClient();
  const { mutate: deleteClient } = useDeleteClient();
  const { toast } = useToast();
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [duplicateNameAlert, setDuplicateNameAlert] = useState(false);
  const [previewCode, setPreviewCode] = useState("1");
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [addrDialogOpen, setAddrDialogOpen] = useState(false);
  const [addrEditId, setAddrEditId] = useState<number | null>(null);
  const [addrName, setAddrName] = useState("");

  const emptyForm = {
    name: "",
    type: "supplier" as const,
    contact: "",
    address: "",
    oldDebtUsd: "0",
    oldDebtIqd: "0",
    oldDebtCurrency: defaultCurrency.code || "IQD",
    hidden: false,
  };

  const isSupplierNameTaken = (name: string, excludeId?: number) => {
    const normalized = name.trim().toLowerCase();
    if (!normalized) return false;
    return (allClients || [])
      .filter((c) => c.type === "supplier")
      .some((s) => s.name.trim().toLowerCase() === normalized && s.id !== excludeId);
  };

  const form = useForm<z.infer<typeof supplierSchema>>({
    resolver: zodResolver(supplierSchema),
    defaultValues: emptyForm,
  });

  const openCreateDialog = () => {
    const suppliersOnly = (allClients || []).filter((c) => c.type === "supplier");
    setEditingClient(null);
    setDuplicateNameAlert(false);
    setPreviewCode(nextSupplierCode(suppliersOnly));
    form.reset({
      ...emptyForm,
      oldDebtCurrency: defaultCurrency.code || "IQD",
      oldDebtUsd: "0",
      oldDebtIqd: "0",
    });
    setFormOpen(true);
  };

  const startEdit = (client: Client) => {
    const opening = openingBalanceOf(client, defaultCurrency.code || "IQD");
    setEditingClient(client);
    setDuplicateNameAlert(false);
    setPreviewCode(String((client as any).code || client.id));
    form.reset({
      name: client.name,
      type: "supplier",
      contact: client.contact || "",
      address: client.address || "",
      oldDebtUsd: opening.currency === "USD" ? formatAmountInput(opening.amount, "USD") : "0",
      oldDebtIqd: opening.currency !== "USD" ? formatAmountInput(opening.amount, opening.currency) : "0",
      oldDebtCurrency: opening.currency,
      hidden: client.hidden ?? false,
    });
    setFormOpen(true);
  };

  const closeFormDialog = () => {
    setFormOpen(false);
    setEditingClient(null);
    setDuplicateNameAlert(false);
    form.reset(emptyForm);
  };

  const showDuplicateNameError = () => {
    setDuplicateNameAlert(true);
    form.setError("name", {
      type: "duplicate",
      message: t("Supplier name already exists"),
    });
    toast({
      title: t("Supplier name already exists"),
      description: t("Please use a different name"),
      variant: "destructive",
    });
  };

  const onSubmit = (values: z.infer<typeof supplierSchema>) => {
    if (isSupplierNameTaken(values.name, editingClient?.id)) {
      showDuplicateNameError();
      return;
    }

    setDuplicateNameAlert(false);

    if (editingClient) {
      updateClient({ id: editingClient.id, data: { ...values, type: "supplier" } }, {
        onSuccess: () => {
          closeFormDialog();
          toast({ title: t("Supplier updated successfully") });
        },
        onError: (err) => {
          toast({ title: t("Failed to update supplier"), description: t(err.message), variant: "destructive" });
        },
      });
    } else {
      createClient({ ...values, type: "supplier" }, {
        onSuccess: () => {
          closeFormDialog();
          toast({ title: t("Supplier created successfully") });
        },
        onError: (err) => {
          toast({ title: t("Failed to create supplier"), description: t(err.message), variant: "destructive" });
        },
      });
    }
  };

  const handleDelete = (id: number) => {
    deleteClient(id, {
      onSuccess: () => {
        toast({ title: t("Supplier deleted successfully") });
        if (editingClient?.id === id) closeFormDialog();
      },
      onError: (err) => {
        toast({ title: t("Failed to delete supplier"), description: t(err.message), variant: "destructive" });
      },
    });
  };

  const suppliers = allClients?.filter(c => c.type === "supplier") || [];
  const supplierSearchOptions = useMemo(
    () =>
      suppliers.map((s) => {
        const code = String((s as any).code || s.id);
        return {
          value: String(s.id),
          label: `${code} — ${s.name}`,
          keywords: [code, s.name, s.contact || "", s.address || ""].join(" "),
        };
      }),
    [suppliers],
  );
  const filtered = selectedSupplierId
    ? suppliers.filter((c) => String(c.id) === selectedSupplierId)
    : suppliers;

  const openingTotalsByCurrency = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of suppliers) {
      const opening = openingBalanceOf(s, defaultCurrency.code || "IQD");
      if (!opening.amount) continue;
      map.set(opening.currency, (map.get(opening.currency) || 0) + opening.amount);
    }
    return Array.from(map.entries())
      .map(([currency, amount]) => ({ currency, amount }))
      .sort((a, b) => a.currency.localeCompare(b.currency));
  }, [suppliers, defaultCurrency.code]);

  const debtCurrency = form.watch("oldDebtCurrency") || defaultCurrency.code || "IQD";
  const selectedDebtCurrency = CURRENCY_OPTIONS.find((c) => c.code === debtCurrency);
  const openingAmountValue = debtCurrency === "USD"
    ? form.watch("oldDebtUsd") || "0"
    : form.watch("oldDebtIqd") || "0";

  const setOpeningAmount = (raw: string) => {
    const formatted = formatAmountInput(raw, debtCurrency);
    if (debtCurrency === "USD") {
      form.setValue("oldDebtUsd", formatted, { shouldDirty: true });
      form.setValue("oldDebtIqd", "0", { shouldDirty: true });
    } else {
      form.setValue("oldDebtIqd", formatted, { shouldDirty: true });
      form.setValue("oldDebtUsd", "0", { shouldDirty: true });
    }
  };

  const setOpeningCurrency = (code: string) => {
    const current = openingAmountValue;
    form.setValue("oldDebtCurrency", code, { shouldDirty: true });
    const formatted = formatAmountInput(current, code);
    if (code === "USD") {
      form.setValue("oldDebtUsd", formatted, { shouldDirty: true });
      form.setValue("oldDebtIqd", "0", { shouldDirty: true });
    } else {
      form.setValue("oldDebtIqd", formatted, { shouldDirty: true });
      form.setValue("oldDebtUsd", "0", { shouldDirty: true });
    }
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedData = filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);

  const addresses = dbAddresses || [];
  const isSaving = isCreating || isUpdating;

  const { data: companyProfile } = useQuery<{ id: number; name: string; logo: string | null; primaryColor: string; address: string; mobile1: string }>({ queryKey: ["/api/company-profile"] });

  const handlePrint = () => {
    const esc = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const dir = (document.documentElement.dir || "ltr") as "rtl" | "ltr";
    const accent = companyProfile?.primaryColor || "#0f766e";
    const companyName = esc(companyProfile?.name || "");
    const companyLogo = companyProfile?.logo || "";
    const companyAddress = esc(companyProfile?.address || "");
    const companyMobile = esc(companyProfile?.mobile1 || "");
    const today = formatDate(new Date());
    const title = t("Suppliers");
    const reportFont = "'Rubik', sans-serif";

    const visibleSuppliers = filtered.filter((s) => !s.hidden);
    const fallbackCur = defaultCurrency.code || "IQD";

    const openingColor = (code: string) => {
      const map: Record<string, string> = {
        IQD: "#d97706", USD: "#059669", EUR: "#2563eb", IRR: "#e11d48",
        GBP: "#4f46e5", TRY: "#dc2626", CNY: "#ea580c",
      };
      return map[code] || "#334155";
    };
    const openingChip = (amount: number, currency: string) => {
      if (!amount) return `<span class="muted">—</span>`;
      const symbol = CURRENCY_OPTIONS.find((c) => c.code === currency)?.symbol || getCurrencyMeta(currency).symbol;
      const color = openingColor(currency);
      return `<span class="chip" style="color:${color};border-color:${color}33;background:${color}14"><span class="chip-dot" style="background:${color}">${esc(symbol)}</span><span dir="ltr">${esc(formatAmount(amount, currency))} ${esc(currency)}</span></span>`;
    };

    const printTotals = new Map<string, number>();
    for (const s of visibleSuppliers) {
      const opening = openingBalanceOf(s, fallbackCur);
      if (!opening.amount) continue;
      printTotals.set(opening.currency, (printTotals.get(opening.currency) || 0) + opening.amount);
    }
    const printTotalsList = Array.from(printTotals.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const totalsChips = printTotalsList.length
      ? printTotalsList.map(([currency, amount]) => openingChip(amount, currency)).join(" ")
      : `<span class="muted">—</span>`;

    const tableRows = visibleSuppliers.map((s, i) => {
      const opening = openingBalanceOf(s, fallbackCur);
      const code = String((s as any).code || s.id);
      return `
      <tr>
        <td class="num">${i + 1}</td>
        <td class="mono code-cell">${esc(code)}</td>
        <td class="name-cell">${esc(s.name)}</td>
        <td class="mono" dir="ltr">${esc(s.contact || "—")}</td>
        <td>${esc(s.address || "—")}</td>
        <td>${openingChip(opening.amount, opening.currency)}</td>
      </tr>`;
    }).join("");

    const summaryCards = `
    <div class="stat-card teal">
      <span class="stat-label">${t("Total Suppliers")}</span>
      <span class="stat-value">${visibleSuppliers.length}</span>
    </div>
    <div class="stat-card amber">
      <span class="stat-label">${t("Total Opening Balances")}</span>
      <span class="stat-value chips">${totalsChips}</span>
    </div>`;

    const html = `<!DOCTYPE html>
<html dir="${dir}" lang="${i18n.language || "ar"}">
<head>
  ${PRINT_FONT_LINKS}
  <meta charset="utf-8">
  <title>${title} — ${companyName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      font-family: ${reportFont};
      font-weight: 500;
      font-size: 14px;
      direction: ${dir};
      color: #0f172a;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body { padding: 18px 22px; }
    .top-bar {
      height: 6px;
      border-radius: 999px;
      background: linear-gradient(90deg, ${accent}, ${accent}88, #2dd4bf);
      margin-bottom: 16px;
    }
    .header-row {
      padding: 14px 18px 12px;
      margin-bottom: 14px;
      border: 2px solid ${accent}30;
      border-radius: 16px;
      background: linear-gradient(135deg, #f8fffe, ${accent}0a);
    }
    .company-block {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding-bottom: 10px;
      margin-bottom: 10px;
      border-bottom: 1px solid ${accent}22;
    }
    .company-block img {
      width: 56px;
      height: 56px;
      object-fit: contain;
      border-radius: 12px;
      flex-shrink: 0;
    }
    .company-name {
      font-family: ${reportFont};
      font-size: 20px;
      font-weight: 800;
      color: ${accent};
      line-height: 1.5;
      text-align: center;
    }
    .header-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .header-right { text-align: ${dir === "rtl" ? "right" : "left"}; }
    .header-right .report-title {
      font-size: 18px;
      font-weight: 800;
      color: ${accent};
      margin-bottom: 4px;
    }
    .header-right .report-date {
      font-size: 13px;
      color: #64748b;
      font-weight: 700;
    }
    .header-left {
      text-align: ${dir === "rtl" ? "left" : "right"};
      display: flex;
      flex-direction: column;
      gap: 3px;
      font-size: 13px;
      font-weight: 700;
      color: #64748b;
    }
    .header-left .contact-item {
      display: flex;
      align-items: center;
      gap: 5px;
      justify-content: ${dir === "rtl" ? "flex-start" : "flex-end"};
    }
    .summary-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 14px;
    }
    .stat-card {
      flex: 1;
      min-width: 180px;
      border-radius: 14px;
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      overflow: hidden;
    }
    .stat-card.teal {
      border: 2px solid #14b8a6;
      background: linear-gradient(135deg, #f0fdfa, #ccfbf1);
    }
    .stat-card.amber {
      border: 2px solid #f59e0b;
      background: linear-gradient(135deg, #fffbeb, #fef3c7);
    }
    .stat-card .stat-label {
      font-size: 13px;
      font-weight: 700;
      color: #475569;
    }
    .stat-card .stat-value {
      font-size: 18px;
      font-weight: 800;
    }
    .stat-card .stat-value.chips {
      font-size: 14px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      justify-content: flex-end;
    }
    .stat-card.teal .stat-value { color: #0f766e; }
    .stat-card.amber .stat-value { color: #b45309; }
    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      font-size: 13px;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid #e2e8f0;
    }
    th {
      font-family: ${reportFont};
      background: linear-gradient(145deg, ${accent}, ${accent}dd);
      color: #fff;
      padding: 11px 8px;
      text-align: center;
      font-weight: 800;
      font-size: 13px;
      white-space: nowrap;
    }
    td {
      font-family: ${reportFont};
      border-bottom: 1px solid #eef2f7;
      padding: 10px 8px;
      text-align: center;
      font-size: 13px;
      font-weight: 700;
      color: #1e293b;
    }
    tr:nth-child(even) { background: #f8fafc; }
    .mono { font-family: Rubik, sans-serif; }
    .num { font-weight: 700; color: #94a3b8; width: 34px; }
    .code-cell { font-weight: 800; color: #0f766e; letter-spacing: 0.3px; }
    .name-cell {
      font-weight: 800;
      color: #0f172a;
      text-align: ${dir === "rtl" ? "right" : "left"};
      line-height: 1.45;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border-radius: 999px;
      padding: 3px 10px;
      font-size: 13px;
      font-weight: 800;
      border: 1px solid;
      white-space: nowrap;
    }
    .chip-dot {
      width: 18px; height: 18px; border-radius: 50%; color: #fff;
      font-size: 9px; display: inline-flex; align-items: center; justify-content: center;
      font-weight: 900;
    }
    .muted { color: #94a3b8; }
    .total-row { background: linear-gradient(145deg, #f0fdfa, #e6fffa) !important; }
    .total-row td {
      font-weight: 800;
      font-size: 13px;
      color: #0f172a;
      border-top: 2px solid ${accent};
      border-bottom: none;
    }
    .report-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 16px;
      padding: 12px 18px;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      background: linear-gradient(135deg, #f8fafc, #f1f5f9);
      font-size: 13px;
      color: #475569;
      font-weight: 700;
    }
    .report-footer .footer-value {
      font-weight: 800;
      color: ${accent};
      margin-inline-start: 4px;
    }
    @media print {
      body { padding: 6mm 8mm; }
      @page { margin: 5mm; size: A4; }
      .stat-card, th, .report-footer, .total-row, .chip, .chip-dot, .top-bar {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  </style>
</head>
<body>
  <div class="top-bar"></div>
  <div class="header-row">
    <div class="company-block">
      ${companyLogo ? `<img src="${companyLogo}" alt="logo" />` : ""}
      <span class="company-name">${companyName}</span>
    </div>
    <div class="header-meta">
      <div class="header-right">
        <div class="report-title">${title}</div>
        <div class="report-date">${today}</div>
      </div>
      <div class="header-left">
        ${companyAddress ? `<div class="contact-item">\u{1F4CD} ${companyAddress}</div>` : ""}
        ${companyMobile ? `<div class="contact-item">\u{1F4DE} ${companyMobile}</div>` : ""}
      </div>
    </div>
  </div>

  <div class="summary-row">
    ${summaryCards}
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>${t("Supplier Code")}</th>
        <th>${t("Name")}</th>
        <th>${t("Contact")}</th>
        <th>${t("Address")}</th>
        <th>${t("Opening Balance")}</th>
      </tr>
    </thead>
    <tbody>
      ${tableRows || `<tr><td colspan="6" class="muted">${t("No suppliers found")}</td></tr>`}
      <tr class="total-row">
        <td colspan="5" class="name-cell">${t("Total")}</td>
        <td>${totalsChips}</td>
      </tr>
    </tbody>
  </table>

  <div class="report-footer">
    <div class="footer-item">${t("Total Suppliers")}: <span class="footer-value">${visibleSuppliers.length}</span></div>
    <div class="footer-item">${t("Date")}: <span class="footer-value">${today}</span></div>
  </div>

  <script>
    window.onload = function() {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function() { setTimeout(function() { window.print(); }, 300); });
      } else {
        setTimeout(function() { window.print(); }, 1200);
      }
    };
  </script>
</body>
</html>`;

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
    }
  };

  return (
    <div className="suppliers-rubik-page space-y-5 p-1">
      <PageNavActions>
        <Link href="/supplier-management" data-testid="link-back-supplier-management">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground h-10 text-base">
            <ArrowLeft className="h-5 w-5" />
            {t("Supplier Management")}
          </Button>
        </Link>
      </PageNavActions>

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 p-6 text-white shadow-xl">
        <div className="absolute inset-0 opacity-15" style={{ backgroundImage: "radial-gradient(circle at 80% 20%, white 1px, transparent 1px)", backgroundSize: "22px 22px" }} />
        <div className="absolute -bottom-10 -start-10 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -top-8 -end-8 w-36 h-36 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-sm ring-1 ring-white/30">
                <IconSupplierList className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight">{t("Suppliers")}</h1>
                <p className="text-base text-white/85 mt-0.5">{t("Manage your suppliers")}</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl bg-white/15 backdrop-blur-sm ring-1 ring-white/25 px-4 py-2.5 min-w-[110px]">
              <div className="text-xs text-white/80 uppercase tracking-wider">{t("Total Suppliers")}</div>
              <div className="text-2xl font-bold mt-0.5">{suppliers.length}</div>
            </div>
            {openingTotalsByCurrency.slice(0, 1).map(({ currency, amount }) => (
              <div key={currency} className="rounded-2xl bg-white/15 backdrop-blur-sm ring-1 ring-white/25 px-4 py-2.5 min-w-[160px]">
                <div className="text-xs text-white/80 uppercase tracking-wider">{t("Total Opening Balances")}</div>
                <div className="text-xl font-bold mt-0.5 tabular-nums">{formatAmount(amount, currency)} {currency}</div>
              </div>
            ))}
            <Button
              className="h-12 gap-2 rounded-2xl bg-white text-orange-700 hover:bg-orange-50 font-bold text-base shadow-lg px-5"
              onClick={openCreateDialog}
              data-testid="button-add-supplier"
            >
              <Plus className="h-5 w-5" />
              {t("Add New Supplier")}
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={formOpen} onOpenChange={(open) => { if (!open) closeFormDialog(); else setFormOpen(true); }}>
        <DialogContent className="suppliers-rubik-page sm:max-w-[680px] p-0 gap-0 overflow-hidden rounded-3xl border-border/50 shadow-2xl">
          <div className="relative overflow-hidden bg-gradient-to-br from-orange-600 via-amber-500 to-orange-500 px-6 py-3 text-white">
            <div className="pointer-events-none absolute -top-16 -end-10 h-40 w-40 rounded-full bg-white/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -start-10 h-44 w-44 rounded-full bg-amber-200/20 blur-3xl" />
            <DialogHeader className="relative space-y-2 text-start">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30 backdrop-blur">
                  {editingClient ? <Pencil className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
                </div>
                <div>
                  <DialogTitle className="text-2xl font-bold tracking-tight text-white">
                    {editingClient ? t("Edit Supplier") : t("Add New Supplier")}
                  </DialogTitle>
                  <DialogDescription className="text-base text-white/80">
                    {editingClient ? t("Manage your suppliers") : t("Add a new supplier to get started.")}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="bg-gradient-to-b from-background to-muted/20">
              <div className="space-y-3 px-6 py-3">
                {duplicateNameAlert && (
                  <Alert
                    variant="destructive"
                    className="rounded-2xl border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-100 [&>svg]:text-rose-600"
                    data-testid="alert-duplicate-supplier-name"
                  >
                    <AlertCircle className="h-5 w-5" />
                    <AlertTitle className="text-base tracking-tight">
                      {t("Supplier name already exists")}
                    </AlertTitle>
                    <AlertDescription className="text-base text-rose-700/90 dark:text-rose-200/90">
                      {t("Please use a different name")}
                    </AlertDescription>
                  </Alert>
                )}

                <section className="rounded-2xl border border-border/60 bg-card/80 px-4 py-2.5 shadow-sm space-y-2.5">
                  <div className="flex items-center gap-2 text-base text-orange-700 dark:text-orange-300">
                    <Building2 className="h-4 w-4" />
                    <span>{t("Name")}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3">
                    <div className="space-y-1.5">
                      <FormLabel className="text-base flex items-center gap-1.5 text-muted-foreground">
                        <Hash className="h-4 w-4 text-orange-500" />
                        {t("Supplier Code")}
                      </FormLabel>
                      <div className="relative">
                        <Input
                          value={previewCode}
                          readOnly
                          disabled
                          data-testid="input-supplier-code"
                          className="h-12 rounded-2xl border-border/70 bg-muted/50 text-lg tracking-wide pe-10 tabular-nums"
                        />
                        <Lock className="absolute end-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>

                    <FormField control={form.control} name="name" render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-base flex items-center gap-1.5">
                          <Building2 className="h-4 w-4 text-orange-500" />
                          {t("Name")}
                        </FormLabel>
                        <FormControl>
                          <Input
                            data-testid="input-supplier-name"
                            placeholder={t("Supplier Name")}
                            className={cn(
                              "h-12 rounded-2xl border-border/70 text-lg shadow-sm transition-colors focus-visible:ring-orange-300",
                              duplicateNameAlert && "border-rose-400 focus-visible:ring-rose-300",
                            )}
                            {...field}
                            onChange={(e) => {
                              field.onChange(e);
                              if (duplicateNameAlert) {
                                setDuplicateNameAlert(false);
                                form.clearErrors("name");
                              }
                            }}
                            onBlur={(e) => {
                              field.onBlur();
                              const value = e.target.value;
                              if (isSupplierNameTaken(value, editingClient?.id)) {
                                showDuplicateNameError();
                              }
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </section>

                <section className="rounded-2xl border border-border/60 bg-card/80 px-4 py-2.5 shadow-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField control={form.control} name="contact" render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-base flex items-center gap-1.5">
                          <Phone className="h-4 w-4 text-orange-500" />
                          {t("Contact")}
                        </FormLabel>
                        <FormControl>
                          <Input
                            data-testid="input-supplier-contact"
                            placeholder="0770-000-0000"
                            className="h-12 rounded-2xl border-border/70 text-lg shadow-sm"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="address" render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-base flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-orange-500" />
                          {t("Address")}
                        </FormLabel>
                        <AddressSearchSelect
                          addresses={addresses}
                          value={field.value || ""}
                          onValueChange={field.onChange}
                          placeholder={t("Select address...")}
                          data-testid="select-supplier-address"
                          inputClassName="h-12 rounded-2xl border-border/70 text-lg shadow-sm"
                        />
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </section>

                <section className="rounded-2xl border border-orange-200/80 dark:border-orange-900/40 bg-gradient-to-br from-orange-50/90 to-amber-50/50 dark:from-orange-950/30 dark:to-amber-950/10 px-4 py-2.5 space-y-2.5 shadow-sm">
                  <div className="flex items-center gap-2 text-base text-orange-800 dark:text-orange-200">
                    <div className="w-8 h-8 rounded-xl bg-orange-500/15 flex items-center justify-center">
                      <Wallet className="h-4 w-4 text-orange-600" />
                    </div>
                    {t("Opening Balance")}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-3">
                    <div className="space-y-1.5">
                      <FormLabel className="text-base">{t("Amount")}</FormLabel>
                      <AmountInput
                        currency={debtCurrency === "USD" ? "USD" : "IQD"}
                        value={openingAmountValue}
                        onChange={setOpeningAmount}
                        className="h-12 rounded-2xl text-lg"
                        placeholder={formatAmountInput(0, debtCurrency)}
                        data-testid="input-supplier-opening-balance"
                      />
                    </div>
                    <FormField control={form.control} name="oldDebtCurrency" render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-base">{t("Currency")}</FormLabel>
                        <Select
                          value={field.value || debtCurrency}
                          onValueChange={(code) => {
                            field.onChange(code);
                            setOpeningCurrency(code);
                          }}
                        >
                          <FormControl>
                            <SelectTrigger
                              className={cn(
                                "h-12 rounded-2xl text-base",
                                selectedDebtCurrency?.color.border,
                                selectedDebtCurrency?.color.bg,
                                selectedDebtCurrency?.color.text,
                              )}
                              data-testid="select-supplier-opening-currency"
                            >
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="z-[80]">
                            {CURRENCY_OPTIONS.map((c) => {
                              const lang = i18n.language || "en";
                              const localized = lang === "ar" ? c.nameAr : lang === "ckb" ? c.nameKu : lang === "tr" ? c.nameTr : c.nameEn;
                              return (
                                <SelectItem key={c.code} value={c.code}>
                                  <span className="flex items-center gap-2 text-base">
                                    <span className={`w-6 h-6 rounded-full ${c.color.badge} text-white text-[10px] flex items-center justify-center`}>
                                      {c.symbol}
                                    </span>
                                    <span>{c.code}</span>
                                    <span className="text-sm text-muted-foreground">{localized}</span>
                                  </span>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card px-4 py-2 shadow-sm">
                  <FormField control={form.control} name="hidden" render={({ field }) => (
                    <FormItem className="flex items-center gap-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-supplier-hidden"
                          className="h-5 w-5"
                        />
                      </FormControl>
                      <FormLabel className="text-base flex items-center gap-1.5 cursor-pointer">
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                        {t("Hide")}
                      </FormLabel>
                    </FormItem>
                  )} />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 gap-2 rounded-2xl text-base px-4 border-orange-200 text-orange-700 hover:bg-orange-50"
                    onClick={() => { setAddrEditId(null); setAddrName(""); setAddrDialogOpen(true); }}
                    data-testid="button-manage-supplier-addresses"
                  >
                    <IconAddress className="h-4 w-4" />
                    {t("Address")}
                  </Button>
                </div>
              </div>

              <DialogFooter className="gap-2 border-t border-border/60 bg-muted/30 px-6 py-2.5 sm:space-x-0">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 rounded-2xl text-base px-5"
                  onClick={closeFormDialog}
                  data-testid="button-reset-form"
                >
                  {t("Cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-11 rounded-2xl min-w-[140px] text-base bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md"
                  data-testid="button-save-supplier"
                >
                  {isSaving ? <Loader2 className="w-5 h-5 animate-spin me-2" /> : null}
                  {editingClient ? t("Update") : t("Save")}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Card className="rounded-3xl border-border/50 shadow-md overflow-hidden">
        <CardHeader className="pb-2 pt-2.5 px-5 border-b border-border/40 bg-gradient-to-l from-orange-50/60 to-transparent dark:from-orange-950/20">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex-1 min-w-[260px] max-w-lg">
              <SearchableCombobox
                value={selectedSupplierId}
                onValueChange={(val) => {
                  setSelectedSupplierId(val);
                  setCurrentPage(1);
                }}
                options={supplierSearchOptions}
                placeholder={t("Search suppliers...")}
                searchPlaceholder={t("Search suppliers...")}
                emptyText={t("No suppliers found")}
                allowClear
                clearLabel={t("All Suppliers")}
                icon={Building2}
                accent="amber"
                data-testid="input-search-suppliers"
              />
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="h-10 px-3 rounded-xl text-base bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-200">
                {filtered.length} {t("Total Suppliers")}
              </Badge>
              <Button variant="outline" className="h-11 gap-2 rounded-2xl text-base" onClick={handlePrint} data-testid="button-print-suppliers">
                <Printer className="h-5 w-5" />
                {t("Print")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-orange-500" /></div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
              <div className="bg-orange-50 dark:bg-orange-950/30 p-5 rounded-3xl mb-4 ring-1 ring-orange-200/60">
                <IconSupplierList className="w-12 h-12 text-orange-500" />
              </div>
              <h3 className="text-xl mb-1">{t("No suppliers found")}</h3>
              <p className="text-base">{t("Add a new supplier to get started.")}</p>
              <Button className="mt-5 h-11 rounded-2xl text-base bg-orange-500 hover:bg-orange-600" onClick={openCreateDialog}>
                <Plus className="h-5 w-5 me-2" />
                {t("Add New Supplier")}
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50 border-b border-border/60">
                      <TableHead className="text-base py-2.5 ps-5">{t("Supplier Code")}</TableHead>
                      <TableHead className="text-base py-2.5">{t("Name")}</TableHead>
                      <TableHead className="text-base py-2.5">{t("Contact")}</TableHead>
                      <TableHead className="text-base py-2.5">{t("Address")}</TableHead>
                      <TableHead className="text-end text-base py-2.5">{t("Opening Balance")}</TableHead>
                      <TableHead className="text-center text-base py-2.5">{t("Hide")}</TableHead>
                      <TableHead className="text-end text-base py-2.5 pe-5">{t("Actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedData.map((client) => {
                      const opening = openingBalanceOf(client, defaultCurrency.code || "IQD");
                      const openingOpt = CURRENCY_OPTIONS.find((c) => c.code === opening.currency);
                      return (
                        <TableRow
                          key={client.id}
                          data-testid={`row-supplier-${client.id}`}
                          className={cn(
                            "border-b border-border/40 transition-colors hover:bg-orange-50/40 dark:hover:bg-orange-950/20",
                            editingClient?.id === client.id && "bg-orange-50/70 dark:bg-orange-950/30",
                          )}
                        >
                          <TableCell className="ps-5 py-2">
                            <span className="inline-flex items-center h-8 px-3 rounded-xl bg-orange-100/80 dark:bg-orange-950/40 text-orange-800 dark:text-orange-200 text-base tabular-nums">
                              {String((client as any).code || client.id)}
                            </span>
                          </TableCell>
                          <TableCell className="text-base py-2">{client.name}</TableCell>
                          <TableCell className="text-base py-2 tabular-nums">{client.contact || "—"}</TableCell>
                          <TableCell className="py-2">
                            {client.address ? (
                              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-muted/40 px-2.5 py-1 text-base">
                                <MapPin className="h-3.5 w-3.5 text-orange-500" />
                                {client.address}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-base">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-end py-2">
                            {opening.amount ? (
                              <span className={cn("inline-flex items-center gap-2 text-base tabular-nums", openingOpt?.color.text)}>
                                <span className={`w-6 h-6 rounded-full ${openingOpt?.color.badge || "bg-slate-500"} text-white text-[10px] flex items-center justify-center`}>
                                  {openingOpt?.symbol || getCurrencyMeta(opening.currency).symbol}
                                </span>
                                {formatAmount(opening.amount, opening.currency)} {opening.currency}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-base">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center py-2">
                            {client.hidden ? (
                              <Badge variant="destructive" className="gap-1 text-sm rounded-lg px-2.5 py-1">
                                <EyeOff className="h-3.5 w-3.5" />
                                {t("Hide")}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground text-base">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-end pe-5 py-2">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-orange-100 hover:text-orange-700" onClick={() => startEdit(client)} data-testid={`button-edit-supplier-${client.id}`}>
                                <Pencil className="h-5 w-5" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-destructive hover:text-destructive hover:bg-rose-50" data-testid={`button-delete-supplier-${client.id}`}>
                                    <Trash2 className="h-5 w-5" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="suppliers-rubik-page rounded-3xl">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle className="text-xl">{t("Delete Supplier")}</AlertDialogTitle>
                                    <AlertDialogDescription className="text-base">
                                      {t("Are you sure you want to delete this supplier?")} ({client.name})
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel className="rounded-2xl h-11 text-base">{t("Cancel")}</AlertDialogCancel>
                                    <AlertDialogAction className="rounded-2xl h-11 text-base" onClick={() => handleDelete(client.id)} data-testid={`button-confirm-delete-supplier-${client.id}`}>
                                      {t("Delete")}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between px-5 py-2.5 border-t border-border/40">
                  <div className="text-base text-muted-foreground">
                    {t("Page")} {safePage} / {totalPages}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 w-10 rounded-xl"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage(safePage - 1)}
                      data-testid="button-prev-page"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </Button>
                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                      const page = totalPages <= 7 ? i + 1 : safePage <= 4 ? i + 1 : safePage >= totalPages - 3 ? totalPages - 6 + i : safePage - 3 + i;
                      return (
                        <Button
                          key={page}
                          variant={page === safePage ? "default" : "outline"}
                          size="sm"
                          className={cn("h-10 min-w-[40px] rounded-xl text-base", page === safePage && "bg-orange-500 hover:bg-orange-600 border-transparent")}
                          onClick={() => setCurrentPage(page)}
                          data-testid={`button-page-${page}`}
                        >
                          {page}
                        </Button>
                      );
                    })}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 w-10 rounded-xl"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage(safePage + 1)}
                      data-testid="button-next-page"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={addrDialogOpen} onOpenChange={(v) => { setAddrDialogOpen(v); if (!v) { setAddrEditId(null); setAddrName(""); } }}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{t('Supplier Addresses')}</DialogTitle>
            <DialogDescription>{t('Manage addresses for suppliers')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                placeholder={t('Address Name')}
                className="h-10 text-base font-semibold flex-1"
                data-testid="input-inline-supplier-address"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (!addrName.trim()) return;
                    if (addrEditId) {
                      updateSupplierAddr({ id: addrEditId, data: { name: addrName.trim() } }, {
                        onSuccess: () => { setAddrEditId(null); setAddrName(""); toast({ title: t("Supplier address updated successfully") }); },
                        onError: (err) => { toast({ title: t("Failed to update supplier address"), description: err.message, variant: "destructive" }); },
                      });
                    } else {
                      createSupplierAddr({ name: addrName.trim() }, {
                        onSuccess: () => { setAddrName(""); toast({ title: t("Supplier address added successfully") }); },
                        onError: (err) => { toast({ title: t("Failed to add supplier address"), description: err.message, variant: "destructive" }); },
                      });
                    }
                  }
                }}
              />
              <Button
                type="button"
                size="sm"
                className="h-10 px-4"
                disabled={!addrName.trim() || isCreatingAddr || isUpdatingAddr}
                data-testid="button-save-inline-supplier-address"
                onClick={() => {
                  if (!addrName.trim()) return;
                  if (addrEditId) {
                    updateSupplierAddr({ id: addrEditId, data: { name: addrName.trim() } }, {
                      onSuccess: () => { setAddrEditId(null); setAddrName(""); toast({ title: t("Supplier address updated successfully") }); },
                      onError: (err) => { toast({ title: t("Failed to update supplier address"), description: err.message, variant: "destructive" }); },
                    });
                  } else {
                    createSupplierAddr({ name: addrName.trim() }, {
                      onSuccess: () => { setAddrName(""); toast({ title: t("Supplier address added successfully") }); },
                      onError: (err) => { toast({ title: t("Failed to add supplier address"), description: err.message, variant: "destructive" }); },
                    });
                  }
                }}
              >
                {(isCreatingAddr || isUpdatingAddr) ? <Loader2 className="h-4 w-4 animate-spin" /> : addrEditId ? t('Update') : <Plus className="h-4 w-4" />}
              </Button>
              {addrEditId && (
                <Button type="button" variant="outline" size="sm" className="h-10" onClick={() => { setAddrEditId(null); setAddrName(""); }}>
                  {t('Cancel')}
                </Button>
              )}
            </div>
            <div className="max-h-[300px] overflow-y-auto rounded-md border">
              {addresses.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                  <IconAddress className="w-8 h-8 mb-2" />
                  <p className="text-sm">{t('No supplier addresses found')}</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-sm font-bold">#</TableHead>
                      <TableHead className="text-sm font-bold">{t('Address Name')}</TableHead>
                      <TableHead className="text-sm font-bold text-right">{t('Actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {addresses.map((addr: { id: number; name: string }, idx: number) => (
                      <TableRow key={addr.id} data-testid={`row-inline-supplier-address-${addr.id}`}>
                        <TableCell className="text-sm font-semibold">{idx + 1}</TableCell>
                        <TableCell className="text-sm font-semibold">{addr.name}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setAddrEditId(addr.id); setAddrName(addr.name); }} data-testid={`button-edit-inline-addr-${addr.id}`}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" data-testid={`button-delete-inline-addr-${addr.id}`}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>{t('Delete Address')}</AlertDialogTitle>
                                  <AlertDialogDescription>{t('Are you sure you want to delete this address?')} ({addr.name})</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteSupplierAddr(addr.id, {
                                    onSuccess: () => toast({ title: t("Supplier address deleted successfully") }),
                                    onError: (err) => toast({ title: t("Failed to delete supplier address"), description: err.message, variant: "destructive" }),
                                  })} data-testid={`button-confirm-delete-inline-addr-${addr.id}`}>
                                    {t('Delete')}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
