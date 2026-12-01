import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProductSchema } from "@shared/routes";
import { products } from "@shared/schema";
type Product = typeof products.$inferSelect;
import { z } from "zod";
import { useProducts, useCreateProduct, useUpdateProduct, useDeleteProduct } from "@/hooks/use-products";
import { useUnits } from "@/hooks/use-units";
import { loadExchangeRates } from "@/pages/settings";
import { useCategories, useCategoryGroups } from "@/hooks/use-categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Switch } from "@/components/ui/switch";
import {
  Plus, Loader2, Pencil, Trash2, Upload, ImageIcon, ArrowLeft, RotateCcw,
  ChevronLeft, ChevronRight, Filter, X, EyeOff, Star, Shuffle, Search,
  Package, Scale, Tag, Layers, BadgeCheck, FolderTree, Boxes, Ruler, ShieldAlert, ScanBarcode, Type, Lock, Hash
} from "lucide-react";
import { IconProduct } from "@/components/erp-icons";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { getProductName, getUnitName, resolveUnitName } from "@/lib/language-utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AmountInput } from "@/components/amount-input";
import { formatAmountInput } from "@/hooks/use-default-currency";
import { formatNumber } from "@/lib/format-utils";
import { SearchableCombobox } from "@/components/ui/searchable-combobox";

/* ─── schema extension ──────────────────────────────────────────────────── */
const emptyToZeroNumber = z.preprocess(
  (v) => (v === "" || v == null ? 0 : v),
  z.coerce.number().int().min(0),
);

const productFormSchema = insertProductSchema.extend({
  barcode: z.string().min(1, "Barcode is required"),
  name: z.string().min(1, "Name is required"),
  category: z.string().min(1, "Category is required"),
  bigUnit: z.string().min(1, "Big Unit is required"),
  smallUnit: z.string().min(1, "Small Unit is required"),
  weight: z.string().min(1, "Weight is required"),
  openingQty: emptyToZeroNumber,
  minStock: emptyToZeroNumber,
  hasScale: z.boolean().optional().default(false),
}).superRefine((data, ctx) => {
  if (data.bigUnit && data.smallUnit && data.bigUnit === data.smallUnit && data.conversionFactor !== 1) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Conversion factor must be 1 when units are the same", path: ["conversionFactor"] });
  }
});

type FormValues = z.infer<typeof productFormSchema>;

/** Add-form defaults: numeric price/stock fields start blank; empty saves as 0. */
type ProductFormInput = Omit<FormValues, "minStock" | "openingQty"> & {
  minStock: number | "";
  openingQty: number | "";
};

const defaultValues: ProductFormInput = {
  name: "", nameEn: "", barcode: "", category: "", groupName: null,
  bigUnit: "", smallUnit: "", conversionFactor: 1, weight: "0",
  materialType: "",
  bigUnitPriceUsd: "", bigUnitPriceIqd: "",
  smallUnitPriceUsd: "", smallUnitPriceIqd: "",
  bigUnitBuyPriceUsd: "", bigUnitBuyPriceIqd: "",
  smallUnitBuyPriceUsd: "", smallUnitBuyPriceIqd: "",
  bigUnitWholesalePriceUsd: "", bigUnitWholesalePriceIqd: "",
  smallUnitWholesalePriceUsd: "", smallUnitWholesalePriceIqd: "",
  minStock: "", dinarPerDollar: "0", openingQty: "", image: null,
  hidden: false, favorite: false, hasScale: false,
};

function zeroAmount(v: unknown): string {
  if (v === "" || v == null) return "0";
  const n = parseFloat(String(v));
  return Number.isFinite(n) ? String(v) : "0";
}

function zeroInt(v: unknown): number {
  if (v === "" || v == null) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

type FxSide = "IQD" | "USD";
type PriceFieldName =
  | "bigUnitPriceIqd" | "bigUnitPriceUsd"
  | "smallUnitPriceIqd" | "smallUnitPriceUsd"
  | "bigUnitWholesalePriceIqd" | "bigUnitWholesalePriceUsd"
  | "smallUnitWholesalePriceIqd" | "smallUnitWholesalePriceUsd"
  | "bigUnitBuyPriceIqd" | "bigUnitBuyPriceUsd"
  | "smallUnitBuyPriceIqd" | "smallUnitBuyPriceUsd";

function convertByDinarRate(value: string, from: FxSide, rate: number): string {
  const raw = String(value ?? "").trim();
  if (raw === "") return "";
  const n = parseFloat(raw);
  if (!Number.isFinite(n) || !(rate > 0)) return "";
  return from === "IQD"
    ? formatAmountInput(n / rate, "USD")
    : formatAmountInput(n * rate, "IQD");
}

type DupField = "barcode" | "name" | "nameEn";
type DupConflict = { field: DupField; value: string };

function normKey(v: string) {
  return v.trim().toLowerCase();
}

function findProductDuplicates(
  list: Product[],
  values: { barcode: string; name: string; nameEn?: string | null },
  excludeId?: number,
): DupConflict[] {
  const barcode = String(values.barcode ?? "").trim();
  const name = String(values.name ?? "").trim();
  const nameEn = String(values.nameEn ?? "").trim();
  const conflicts: DupConflict[] = [];
  for (const p of list) {
    if (excludeId != null && p.id === excludeId) continue;
    if (barcode && normKey(p.barcode) === normKey(barcode)) {
      conflicts.push({ field: "barcode", value: barcode });
    }
    if (name && normKey(p.name) === normKey(name)) {
      conflicts.push({ field: "name", value: name });
    }
    if (nameEn && normKey(String(p.nameEn ?? "")) === normKey(nameEn)) {
      conflicts.push({ field: "nameEn", value: nameEn });
    }
  }
  const seen = new Set<DupField>();
  return conflicts.filter((c) => {
    if (seen.has(c.field)) return false;
    seen.add(c.field);
    return true;
  });
}

function getDefaultDinarPerDollar(): string {
  try {
    const { base, rates } = loadExchangeRates();
    if (base === "IQD") {
      const usd = parseFloat(rates["USD"] || "");
      if (usd > 0) return String(usd);
    } else if (base === "USD") {
      const iqd = parseFloat(rates["IQD"] || "");
      if (iqd > 0) return String(Math.round(1 / iqd));
    } else {
      const usd = parseFloat(rates["USD"] || "");
      const iqd = parseFloat(rates["IQD"] || "");
      if (usd > 0 && iqd > 0) return String(Math.round(iqd / usd));
    }
  } catch {}
  return "1500";
}

const ITEMS_PER_PAGE = 12;

/* ─── toggle button for boolean fields ──────────────────────────────────── */
function ToggleField({
  value, onChange, icon: Icon, label, activeClass, className = "",
}: {
  value: boolean; onChange: (v: boolean) => void;
  icon: React.ElementType; label: string; activeClass: string; className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 font-semibold text-sm transition-all duration-200 select-none ${
        value
          ? `${activeClass} border-transparent shadow-md`
          : "bg-white/70 dark:bg-background/40 border-border/50 text-muted-foreground hover:bg-muted"
      } ${className}`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${value ? "" : "opacity-60"}`} />
      <span className="flex-1 text-start">{label}</span>
      {value && <BadgeCheck className="h-3.5 w-3.5 opacity-80 shrink-0" />}
    </button>
  );
}

/* ─── main component ─────────────────────────────────────────────────────── */
export default function ProductsPage() {
  const { t } = useTranslation();
  const { data: productsList, isLoading } = useProducts();
  const { data: unitsData } = useUnits();
  const unitsList = unitsData || [];
  const { data: categoriesList } = useCategories();
  const { data: allGroups } = useCategoryGroups();
  const { mutate: createProduct, isPending: isCreating } = useCreateProduct();
  const { mutate: updateProduct, isPending: isUpdating } = useUpdateProduct();
  const { mutate: deleteProduct } = useDeleteProduct();
  const { toast } = useToast();

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchName, setSearchName]       = useState("");
  const [searchBarcode, setSearchBarcode] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [flagFilter, setFlagFilter]       = useState<"" | "hidden" | "favorite" | "hasScale">("");
  const [currentPage, setCurrentPage]     = useState(1);
  const [formOpen, setFormOpen]           = useState(false);
  const [dupDialogOpen, setDupDialogOpen] = useState(false);
  const [dupConflicts, setDupConflicts]   = useState<DupConflict[]>([]);
  const [previewCode, setPreviewCode]     = useState("1");

  const { data: usdToIqdSetting } = useQuery<{ key: string; value: string | null }>({
    queryKey: ["/api/system-settings", "usd_to_iqd_rate"],
    queryFn: () => fetch("/api/system-settings/usd_to_iqd_rate").then((r) => r.json()),
  });

  const settingsDinarPerDollar = (() => {
    const fromApi = parseFloat(usdToIqdSetting?.value || "");
    if (fromApi > 0) return String(fromApi);
    return getDefaultDinarPerDollar();
  })();

  const form = useForm<ProductFormInput>({
    resolver: zodResolver(productFormSchema) as any,
    defaultValues: { ...defaultValues, dinarPerDollar: settingsDinarPerDollar },
  });
  const bigUnit = form.watch("bigUnit");
  const smallUnit = form.watch("smallUnit");
  const sameUnits = bigUnit && smallUnit && bigUnit === smallUnit;
  const [autoSellFx, setAutoSellFx] = useState(true);
  const [autoWholesaleFx, setAutoWholesaleFx] = useState(true);
  const [autoCostFx, setAutoCostFx] = useState(true);

  useEffect(() => { if (sameUnits) form.setValue("conversionFactor", 1); }, [bigUnit, smallUnit, sameUnits]);

  useEffect(() => {
    if (!formOpen || editingProduct) return;
    const current = parseFloat(String(form.getValues("dinarPerDollar") || "0"));
    if (!(current > 0) && parseFloat(settingsDinarPerDollar) > 0) {
      form.setValue("dinarPerDollar", settingsDinarPerDollar);
    }
  }, [settingsDinarPerDollar, formOpen, editingProduct]);

  const buildDefaultFormValues = (): ProductFormInput => ({
    ...defaultValues,
    dinarPerDollar: settingsDinarPerDollar,
  });

  const resetFxToggles = () => {
    setAutoSellFx(true);
    setAutoWholesaleFx(true);
    setAutoCostFx(true);
  };

  const fetchNextProductCode = async () => {
    try {
      const res = await fetch("/api/products/next-code");
      if (!res.ok) throw new Error("next-code failed");
      const data = await res.json();
      const code = String(data?.code ?? "").trim();
      setPreviewCode(code || "1");
    } catch {
      const maxFromList = (productsList || []).reduce((max, p) => {
        const n = parseInt(String((p as any).code ?? ""), 10);
        return Number.isFinite(n) && n > max ? n : max;
      }, 0);
      setPreviewCode(String(maxFromList + 1));
    }
  };

  const openAddForm = () => {
    setEditingProduct(null);
    form.reset(buildDefaultFormValues());
    resetFxToggles();
    setPreviewCode("1");
    setFormOpen(true);
    void fetchNextProductCode();
  };
  const cancelEdit = () => {
    setEditingProduct(null);
    form.reset(buildDefaultFormValues());
    resetFxToggles();
    setPreviewCode("1");
    setFormOpen(false);
  };

  const syncLinkedPrice = useCallback((
    enabled: boolean,
    from: FxSide,
    peerField: PriceFieldName,
    value: string,
  ) => {
    if (!enabled) return;
    const rate = parseFloat(String(form.getValues("dinarPerDollar") || "0"));
    if (!(rate > 0)) return;
    form.setValue(peerField, convertByDinarRate(value, from, rate), {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: false,
    });
  }, [form]);

  /** Fill small-unit sell IQD/USD = big-unit sell ÷ conversion factor (requires rate + sell FX on). */
  const fillSmallSellFromBig = useCallback((bigIqdIn?: string, bigUsdIn?: string) => {
    if (!autoSellFx) return;
    const rateRaw = String(form.getValues("dinarPerDollar") ?? "").trim();
    const rate = parseFloat(rateRaw);
    if (rateRaw === "" || !Number.isFinite(rate) || !(rate > 0)) return;

    const factorNum = Number(form.getValues("conversionFactor"));
    const factor = Number.isFinite(factorNum) && factorNum > 0 ? factorNum : 1;

    let bigIqd = String(bigIqdIn ?? form.getValues("bigUnitPriceIqd") ?? "").trim();
    let bigUsd = String(bigUsdIn ?? form.getValues("bigUnitPriceUsd") ?? "").trim();

    if (bigIqd === "" && bigUsd === "") {
      form.setValue("smallUnitPriceIqd", "");
      form.setValue("smallUnitPriceUsd", "");
      return;
    }

    if (bigIqd !== "" && bigUsd === "") bigUsd = convertByDinarRate(bigIqd, "IQD", rate);
    if (bigUsd !== "" && bigIqd === "") bigIqd = convertByDinarRate(bigUsd, "USD", rate);

    const iqdNum = parseFloat(bigIqd);
    const usdNum = parseFloat(bigUsd);
    form.setValue(
      "smallUnitPriceIqd",
      bigIqd !== "" && Number.isFinite(iqdNum) ? formatAmountInput(iqdNum / factor, "IQD") : "",
      { shouldDirty: true, shouldTouch: true },
    );
    form.setValue(
      "smallUnitPriceUsd",
      bigUsd !== "" && Number.isFinite(usdNum) ? formatAmountInput(usdNum / factor, "USD") : "",
      { shouldDirty: true, shouldTouch: true },
    );
  }, [autoSellFx, form]);

  const onBigSellChange = useCallback((from: FxSide, value: string, fieldOnChange: (v: string) => void) => {
    fieldOnChange(value);
    if (!autoSellFx) return;
    const rateRaw = String(form.getValues("dinarPerDollar") ?? "").trim();
    const rate = parseFloat(rateRaw);
    if (rateRaw === "" || !(rate > 0)) return;

    if (from === "IQD") {
      const usd = convertByDinarRate(value, "IQD", rate);
      form.setValue("bigUnitPriceUsd", usd, { shouldDirty: true, shouldTouch: true });
      fillSmallSellFromBig(value, usd);
    } else {
      const iqd = convertByDinarRate(value, "USD", rate);
      form.setValue("bigUnitPriceIqd", iqd, { shouldDirty: true, shouldTouch: true });
      fillSmallSellFromBig(iqd, value);
    }
  }, [autoSellFx, form, fillSmallSellFromBig]);

  /** Fill small-unit wholesale IQD/USD = big wholesale ÷ conversion factor (requires rate + wholesale FX on). */
  const fillSmallWholesaleFromBig = useCallback((bigIqdIn?: string, bigUsdIn?: string) => {
    if (!autoWholesaleFx) return;
    const rateRaw = String(form.getValues("dinarPerDollar") ?? "").trim();
    const rate = parseFloat(rateRaw);
    if (rateRaw === "" || !Number.isFinite(rate) || !(rate > 0)) return;

    const factorNum = Number(form.getValues("conversionFactor"));
    const factor = Number.isFinite(factorNum) && factorNum > 0 ? factorNum : 1;

    let bigIqd = String(bigIqdIn ?? form.getValues("bigUnitWholesalePriceIqd") ?? "").trim();
    let bigUsd = String(bigUsdIn ?? form.getValues("bigUnitWholesalePriceUsd") ?? "").trim();

    if (bigIqd === "" && bigUsd === "") {
      form.setValue("smallUnitWholesalePriceIqd", "");
      form.setValue("smallUnitWholesalePriceUsd", "");
      return;
    }

    if (bigIqd !== "" && bigUsd === "") bigUsd = convertByDinarRate(bigIqd, "IQD", rate);
    if (bigUsd !== "" && bigIqd === "") bigIqd = convertByDinarRate(bigUsd, "USD", rate);

    const iqdNum = parseFloat(bigIqd);
    const usdNum = parseFloat(bigUsd);
    form.setValue(
      "smallUnitWholesalePriceIqd",
      bigIqd !== "" && Number.isFinite(iqdNum) ? formatAmountInput(iqdNum / factor, "IQD") : "",
      { shouldDirty: true, shouldTouch: true },
    );
    form.setValue(
      "smallUnitWholesalePriceUsd",
      bigUsd !== "" && Number.isFinite(usdNum) ? formatAmountInput(usdNum / factor, "USD") : "",
      { shouldDirty: true, shouldTouch: true },
    );
  }, [autoWholesaleFx, form]);

  const onBigWholesaleChange = useCallback((from: FxSide, value: string, fieldOnChange: (v: string) => void) => {
    fieldOnChange(value);
    if (!autoWholesaleFx) return;
    const rateRaw = String(form.getValues("dinarPerDollar") ?? "").trim();
    const rate = parseFloat(rateRaw);
    if (rateRaw === "" || !(rate > 0)) return;

    if (from === "IQD") {
      const usd = convertByDinarRate(value, "IQD", rate);
      form.setValue("bigUnitWholesalePriceUsd", usd, { shouldDirty: true, shouldTouch: true });
      fillSmallWholesaleFromBig(value, usd);
    } else {
      const iqd = convertByDinarRate(value, "USD", rate);
      form.setValue("bigUnitWholesalePriceIqd", iqd, { shouldDirty: true, shouldTouch: true });
      fillSmallWholesaleFromBig(iqd, value);
    }
  }, [autoWholesaleFx, form, fillSmallWholesaleFromBig]);

  /** Fill small-unit cost IQD/USD = big cost ÷ conversion factor (requires rate + cost FX on). */
  const fillSmallCostFromBig = useCallback((bigIqdIn?: string, bigUsdIn?: string) => {
    if (!autoCostFx) return;
    const rateRaw = String(form.getValues("dinarPerDollar") ?? "").trim();
    const rate = parseFloat(rateRaw);
    if (rateRaw === "" || !Number.isFinite(rate) || !(rate > 0)) return;

    const factorNum = Number(form.getValues("conversionFactor"));
    const factor = Number.isFinite(factorNum) && factorNum > 0 ? factorNum : 1;

    let bigIqd = String(bigIqdIn ?? form.getValues("bigUnitBuyPriceIqd") ?? "").trim();
    let bigUsd = String(bigUsdIn ?? form.getValues("bigUnitBuyPriceUsd") ?? "").trim();

    if (bigIqd === "" && bigUsd === "") {
      form.setValue("smallUnitBuyPriceIqd", "");
      form.setValue("smallUnitBuyPriceUsd", "");
      return;
    }

    if (bigIqd !== "" && bigUsd === "") bigUsd = convertByDinarRate(bigIqd, "IQD", rate);
    if (bigUsd !== "" && bigIqd === "") bigIqd = convertByDinarRate(bigUsd, "USD", rate);

    const iqdNum = parseFloat(bigIqd);
    const usdNum = parseFloat(bigUsd);
    form.setValue(
      "smallUnitBuyPriceIqd",
      bigIqd !== "" && Number.isFinite(iqdNum) ? formatAmountInput(iqdNum / factor, "IQD") : "",
      { shouldDirty: true, shouldTouch: true },
    );
    form.setValue(
      "smallUnitBuyPriceUsd",
      bigUsd !== "" && Number.isFinite(usdNum) ? formatAmountInput(usdNum / factor, "USD") : "",
      { shouldDirty: true, shouldTouch: true },
    );
  }, [autoCostFx, form]);

  const onBigCostChange = useCallback((from: FxSide, value: string, fieldOnChange: (v: string) => void) => {
    fieldOnChange(value);
    if (!autoCostFx) return;
    const rateRaw = String(form.getValues("dinarPerDollar") ?? "").trim();
    const rate = parseFloat(rateRaw);
    if (rateRaw === "" || !(rate > 0)) return;

    if (from === "IQD") {
      const usd = convertByDinarRate(value, "IQD", rate);
      form.setValue("bigUnitBuyPriceUsd", usd, { shouldDirty: true, shouldTouch: true });
      fillSmallCostFromBig(value, usd);
    } else {
      const iqd = convertByDinarRate(value, "USD", rate);
      form.setValue("bigUnitBuyPriceIqd", iqd, { shouldDirty: true, shouldTouch: true });
      fillSmallCostFromBig(iqd, value);
    }
  }, [autoCostFx, form, fillSmallCostFromBig]);

  const startEdit = (product: Product) => {
    setEditingProduct(product);
    resetFxToggles();
    setPreviewCode(String((product as any).code || product.id || ""));
    setFormOpen(true);
    const savedRate = parseFloat(String((product as any).dinarPerDollar ?? "0"));
    form.reset({
      name: product.name, nameEn: product.nameEn || "", barcode: product.barcode,
      category: product.category, groupName: product.groupName || null,
      bigUnit: product.bigUnit, smallUnit: product.smallUnit,
      conversionFactor: product.conversionFactor, weight: product.weight,
      materialType: product.materialType || "",
      bigUnitPriceUsd: product.bigUnitPriceUsd, bigUnitPriceIqd: product.bigUnitPriceIqd,
      smallUnitPriceUsd: product.smallUnitPriceUsd, smallUnitPriceIqd: product.smallUnitPriceIqd,
      bigUnitBuyPriceUsd: product.bigUnitBuyPriceUsd ?? "0", bigUnitBuyPriceIqd: product.bigUnitBuyPriceIqd ?? "0",
      smallUnitBuyPriceUsd: product.smallUnitBuyPriceUsd ?? "0", smallUnitBuyPriceIqd: product.smallUnitBuyPriceIqd ?? "0",
      bigUnitWholesalePriceUsd: product.bigUnitWholesalePriceUsd ?? "0", bigUnitWholesalePriceIqd: product.bigUnitWholesalePriceIqd ?? "0",
      smallUnitWholesalePriceUsd: product.smallUnitWholesalePriceUsd ?? "0", smallUnitWholesalePriceIqd: product.smallUnitWholesalePriceIqd ?? "0",
      minStock: product.minStock,
      dinarPerDollar: savedRate > 0 ? String(savedRate) : settingsDinarPerDollar,
      openingQty: product.openingQty ?? 0,
      image: product.image || null, hidden: product.hidden ?? false,
      favorite: product.favorite ?? false,
      hasScale: (product as any).hasScale ?? false,
    });
  };

  const generateRandomBarcode = () => {
    const existing = new Set((productsList || []).map(p => p.barcode));
    let bc = "";
    do { bc = String(Math.floor(1000000000000 + Math.random() * 9000000000000)); } while (existing.has(bc));
    form.setValue("barcode", bc);
  };

  const showDuplicateDialog = (conflicts: DupConflict[]) => {
    setDupConflicts(conflicts);
    setDupDialogOpen(true);
    for (const c of conflicts) {
      const msg =
        c.field === "barcode" ? t("Barcode already exists")
        : c.field === "name" ? t("Product name already exists")
        : t("Latin name already exists");
      form.setError(c.field, { type: "duplicate", message: msg });
    }
  };

  const onSubmit = (values: ProductFormInput) => {
    const conflicts = findProductDuplicates(
      productsList || [],
      { barcode: values.barcode, name: values.name, nameEn: values.nameEn },
      editingProduct?.id,
    );
    if (conflicts.length > 0) {
      showDuplicateDialog(conflicts);
      return;
    }

    const payload = {
      ...values,
      bigUnitPriceUsd: zeroAmount(values.bigUnitPriceUsd),
      bigUnitPriceIqd: zeroAmount(values.bigUnitPriceIqd),
      smallUnitPriceUsd: zeroAmount(values.smallUnitPriceUsd),
      smallUnitPriceIqd: zeroAmount(values.smallUnitPriceIqd),
      bigUnitBuyPriceUsd: zeroAmount(values.bigUnitBuyPriceUsd),
      bigUnitBuyPriceIqd: zeroAmount(values.bigUnitBuyPriceIqd),
      smallUnitBuyPriceUsd: zeroAmount(values.smallUnitBuyPriceUsd),
      smallUnitBuyPriceIqd: zeroAmount(values.smallUnitBuyPriceIqd),
      bigUnitWholesalePriceUsd: zeroAmount(values.bigUnitWholesalePriceUsd),
      bigUnitWholesalePriceIqd: zeroAmount(values.bigUnitWholesalePriceIqd),
      smallUnitWholesalePriceUsd: zeroAmount(values.smallUnitWholesalePriceUsd),
      smallUnitWholesalePriceIqd: zeroAmount(values.smallUnitWholesalePriceIqd),
      minStock: zeroInt(values.minStock),
      openingQty: zeroInt(values.openingQty),
      conversionFactor: Number(values.conversionFactor) || 1,
      dinarPerDollar: zeroAmount(values.dinarPerDollar || settingsDinarPerDollar),
    };

    const handleDupError = (err: Error) => {
      const msg = err.message || "";
      const mapped: DupConflict[] = [];
      if (msg.includes("Barcode")) mapped.push({ field: "barcode", value: String(values.barcode || "") });
      if (msg.includes("Product name") || msg.includes("name already")) mapped.push({ field: "name", value: String(values.name || "") });
      if (msg.includes("Latin name")) mapped.push({ field: "nameEn", value: String(values.nameEn || "") });
      if (mapped.length > 0) showDuplicateDialog(mapped);
      else toast({ title: editingProduct ? t("Failed to update product") : t("Failed to add product"), description: t(msg), variant: "destructive" });
    };

    if (editingProduct) {
      updateProduct({ id: editingProduct.id, data: payload }, {
        onSuccess: () => { cancelEdit(); toast({ title: t("Product updated successfully") }); },
        onError: handleDupError,
      });
    } else {
      createProduct(payload, {
        onSuccess: () => { form.reset(buildDefaultFormValues()); setFormOpen(false); toast({ title: t("Product added successfully") }); },
        onError: handleDupError,
      });
    }
  };

  const handleDelete = (id: number) => {
    deleteProduct(id, {
      onSuccess: () => { toast({ title: t("Product deleted successfully") }); if (editingProduct?.id === id) cancelEdit(); },
      onError: () => toast({ title: t("Failed to delete product"), variant: "destructive" }),
    });
  };

  const allProducts = productsList || [];
  const filtered = allProducts.filter((p) => {
    const matchName    = !searchName    || p.name.toLowerCase().includes(searchName.toLowerCase());
    const matchBarcode = !searchBarcode || p.barcode.toLowerCase().includes(searchBarcode.toLowerCase());
    const matchCat     = !categoryFilter || p.category === categoryFilter;
    const matchFlag    =
      flagFilter === ""         ? true :
      flagFilter === "hidden"   ? (p.hidden   ?? false) :
      flagFilter === "favorite" ? (p.favorite ?? false) :
      flagFilter === "hasScale" ? ((p as any).hasScale ?? false) : true;
    return matchName && matchBarcode && matchCat && matchFlag;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedData = filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);
  const isSaving = isCreating || isUpdating;

  /* ── section label ── */
  const SectionLabel = ({ children }: { children: React.ReactNode }) => (
    <div className="col-span-full">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-px flex-1 bg-border/60" />
        <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground px-2">{children}</span>
        <div className="h-px flex-1 bg-border/60" />
      </div>
    </div>
  );

  return (
    <TooltipProvider>
      <div className="products-rubik-form space-y-5 p-1">

        {/* Back */}
        <Link href="/material-management" data-testid="link-back-material">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            {t("Material Management")}
          </Button>
        </Link>

        {/* ── Hero ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-6 text-white shadow-xl">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 80% 20%, white 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
          <div className="absolute -bottom-8 -left-8 w-40 h-40 rounded-full bg-white/5" />
          <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/5" />
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                  <Package className="h-6 w-6 text-white" />
                </div>
                <h1 className="text-2xl font-bold">{t("Products")}</h1>
              </div>
              <p className="text-emerald-100 text-sm">{t("Manage your inventory items")}</p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="text-center px-4 py-2 rounded-xl bg-white/15 backdrop-blur-sm min-w-[70px]">
                <div className="text-2xl font-bold">{allProducts.length}</div>
                <div className="text-xs text-emerald-100">{t("Total")}</div>
              </div>
              <div className="text-center px-4 py-2 rounded-xl bg-white/15 backdrop-blur-sm min-w-[70px]">
                <div className="text-2xl font-bold">{new Set(allProducts.map(p => p.category)).size}</div>
                <div className="text-xs text-emerald-100">{t("Categories")}</div>
              </div>
              <div className="text-center px-4 py-2 rounded-xl bg-white/15 backdrop-blur-sm min-w-[70px]">
                <div className="text-2xl font-bold">{allProducts.filter(p => p.favorite).length}</div>
                <div className="text-xs text-emerald-100">{t("Favorites")}</div>
              </div>
              <Button onClick={openAddForm} className="bg-white text-emerald-700 hover:bg-emerald-50 font-bold gap-2 shadow-lg" data-testid="button-open-add-product">
                <Plus className="h-5 w-5" />
                {t("Add Product")}
              </Button>
            </div>
          </div>
        </div>

        {/* ── Search + Filter ── */}
        <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">

            {/* 1 — بحث بالاسم */}
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                className="ps-9 pe-9 h-10 rounded-xl border-border/60 bg-background text-sm"
                placeholder={t("Product Name")}
                value={searchName}
                onChange={(e) => { setSearchName(e.target.value); setCurrentPage(1); }}
                data-testid="input-search-name"
              />
              {searchName && (
                <button onClick={() => { setSearchName(""); setCurrentPage(1); }}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* 2 — بحث بالباركود */}
            <div className="relative">
              <Shuffle className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                className="ps-9 pe-9 h-10 rounded-xl border-border/60 bg-background text-sm"
                placeholder={t("Barcode")}
                value={searchBarcode}
                onChange={(e) => { setSearchBarcode(e.target.value); setCurrentPage(1); }}
                data-testid="input-search-barcode"
              />
              {searchBarcode && (
                <button onClick={() => { setSearchBarcode(""); setCurrentPage(1); }}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* 3 — فلتر الفئة */}
            <Select value={categoryFilter || "__all__"} onValueChange={(v) => { setCategoryFilter(v === "__all__" ? "" : v); setCurrentPage(1); }}>
              <SelectTrigger className="h-10 rounded-xl border-border/60 text-sm font-medium" data-testid="select-filter-category">
                <Filter className="h-4 w-4 text-muted-foreground me-1.5 shrink-0" />
                <SelectValue placeholder={t("All Categories")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">{t("All Categories")}</SelectItem>
                {categoriesList?.map((cat) => (
                  <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* 4 — فلتر الخصائص */}
            <div className="flex gap-1.5">
              {([
                { value: "hidden",   label: t("Hidden"),   icon: EyeOff, active: "bg-slate-700 text-white border-slate-700" },
                { value: "favorite", label: t("Favorite"), icon: Star,   active: "bg-amber-500 text-white border-amber-500" },
                { value: "hasScale", label: t("Has Scale"), icon: Shuffle, active: "bg-blue-600 text-white border-blue-600" },
              ] as const).map(({ value, label, icon: Icon, active }) => (
                <button
                  key={value}
                  title={label}
                  onClick={() => { setFlagFilter(f => f === value ? "" : value); setCurrentPage(1); }}
                  className={`flex-1 h-10 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-1 transition-all duration-150
                    ${flagFilter === value
                      ? active
                      : "border-border/60 bg-background text-muted-foreground hover:border-border hover:text-foreground"}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Summary + clear all */}
          {(searchName || searchBarcode || categoryFilter || flagFilter) && (
            <div className="flex items-center justify-between pt-1 border-t border-border/40">
              <span className="text-xs text-muted-foreground font-medium">
                {filtered.length} {t("products")} {t("found") || "نتيجة"}
              </span>
              <button
                onClick={() => { setSearchName(""); setSearchBarcode(""); setCategoryFilter(""); setFlagFilter(""); setCurrentPage(1); }}
                className="text-xs text-destructive hover:text-destructive/80 font-bold flex items-center gap-1 transition-colors"
              >
                <X className="h-3 w-3" />
                {t("Clear All") || "مسح الكل"}
              </button>
            </div>
          )}
        </div>

        {/* ── Duplicate product alert ── */}
        <AlertDialog open={dupDialogOpen} onOpenChange={setDupDialogOpen}>
          <AlertDialogContent className="max-w-md rounded-2xl border-rose-200/70 dark:border-rose-900/50 shadow-2xl overflow-hidden p-0">
            <div className="bg-gradient-to-br from-rose-50 via-white to-amber-50/60 dark:from-rose-950/40 dark:via-background dark:to-amber-950/20 px-6 pt-6 pb-4">
              <AlertDialogHeader className="space-y-3 text-center sm:text-center items-center">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-lg shadow-rose-500/25">
                  <ShieldAlert className="h-7 w-7 text-white" />
                </div>
                <AlertDialogTitle className="text-xl font-black tracking-tight text-rose-950 dark:text-rose-50">
                  {t("Duplicate product data")}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
                  {t("Duplicate product data desc")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <ul className="mt-4 space-y-2">
                {dupConflicts.map((c) => {
                  const label =
                    c.field === "barcode" ? t("Barcode")
                    : c.field === "name" ? t("Name")
                    : t("Latin Name");
                  const Icon = c.field === "barcode" ? ScanBarcode : Type;
                  return (
                    <li
                      key={c.field}
                      className="flex items-center gap-3 rounded-xl border border-rose-200/80 dark:border-rose-900/40 bg-white/80 dark:bg-background/60 px-3 py-2.5"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1 text-start">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600/80 dark:text-rose-300/80">{label}</div>
                        <div className="truncate text-sm font-semibold text-foreground" dir="auto">{c.value}</div>
                      </div>
                      <Badge variant="outline" className="shrink-0 border-rose-300 text-rose-700 dark:text-rose-300 font-bold text-[10px]">
                        {t("Already exists")}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            </div>
            <AlertDialogFooter className="px-6 py-4 bg-muted/30 border-t border-border/50 sm:justify-center">
              <AlertDialogAction
                className="min-w-[140px] h-10 rounded-xl font-bold bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-700 hover:to-orange-700"
                onClick={() => setDupDialogOpen(false)}
                data-testid="button-dismiss-duplicate"
              >
                {t("Got it")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* ── Product Dialog ── */}
        <Dialog open={formOpen} onOpenChange={(open) => { if (!open) cancelEdit(); else setFormOpen(true); }}>
          <DialogContent
            className="products-rubik-form !max-w-[96vw] w-[96vw] max-h-[92vh] overflow-y-auto !px-4 !py-2 !gap-1"
            style={{ paddingTop: 8, paddingBottom: 8, rowGap: 6 }}
          >
            <DialogHeader className="pb-0">
              <DialogTitle className="flex items-center gap-2 text-lg font-bold">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                  {editingProduct ? <Pencil className="h-4 w-4 text-white" /> : <Plus className="h-4 w-4 text-white" />}
                </div>
                {editingProduct ? t("Edit Product") : t("Add New Product")}
              </DialogTitle>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-1.5">

                {/* ══════════════════════════════════════════════════════
                    ROW 1 — باركود | اسم | اسم لاتيني
                ══════════════════════════════════════════════════════ */}
                <div className="rounded-xl border border-border/60 bg-muted/20 overflow-hidden">
                  <div className="grid grid-cols-3 gap-4 px-4 py-1.5">

                    {/* Barcode */}
                    <FormField control={form.control} name="barcode" render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className="font-bold text-sm">{t("Barcode")}</FormLabel>
                        <div className="flex gap-1">
                          <FormControl><Input placeholder="SCAN-123" className="h-10 text-sm tabular-nums" {...field} data-testid="input-barcode" /></FormControl>
                          <Button type="button" variant="outline" size="icon" className="h-10 w-10 shrink-0" onClick={generateRandomBarcode} title={t("Generate")} data-testid="button-generate-barcode">
                            <Shuffle className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )} />

                    {/* Name */}
                    <FormField control={form.control} name="name" render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className="font-bold text-sm">{t("Name")}</FormLabel>
                        <FormControl><Input placeholder={t("Product Name")} className="h-10 text-sm" {...field} data-testid="input-product-name" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    {/* Latin Name */}
                    <FormField control={form.control} name="nameEn" render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className="font-bold text-sm">الاسم اللاتيني</FormLabel>
                        <FormControl><Input placeholder="Latin / English name" className="h-10 text-sm" {...field} data-testid="input-product-name-en" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                {/* ══════════════════════════════════════════════════════
                    ROW 2 — كود | فئة | مجموعة | وزن | نوع المادة
                ══════════════════════════════════════════════════════ */}
                <div className="rounded-xl border border-border/60 bg-muted/20 overflow-hidden">
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 px-4 py-1.5">

                    {/* Locked product code */}
                    <div className="space-y-1.5">
                      <FormLabel className="font-bold text-sm flex items-center gap-1.5">
                        <Hash className="h-3.5 w-3.5 text-teal-600" />
                        {t("Product Code")}
                      </FormLabel>
                      <div className="relative">
                        <Input
                          value={previewCode}
                          readOnly
                          disabled
                          data-testid="input-product-code"
                          className="h-10 rounded-xl border-border/70 bg-muted/60 text-sm font-black tracking-wide pe-9 tabular-nums"
                        />
                        <Lock className="absolute end-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                    </div>

                    {/* Category */}
                    <FormField control={form.control} name="category" render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="font-bold text-sm">{t("Category")}</FormLabel>
                        <FormControl>
                          <SearchableCombobox
                            value={field.value}
                            onValueChange={(val) => { field.onChange(val); form.setValue("groupName", null); }}
                            options={(categoriesList || []).map((cat) => ({
                              value: cat.name,
                              label: cat.name,
                              keywords: [cat.nameEn, cat.nameKu, cat.nameTr].filter(Boolean).join(" "),
                            }))}
                            placeholder={t("Select Category")}
                            searchPlaceholder={t("Search categories...")}
                            emptyText={t("No categories found")}
                            icon={Layers}
                            accent="amber"
                            data-testid="select-category"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    {/* Group */}
                    <FormField control={form.control} name="groupName" render={({ field }) => {
                      const selCat = categoriesList?.find(c => c.name === form.watch("category"));
                      const groups = selCat ? (allGroups || []).filter((g: any) => g.categoryId === selCat.id) : [];
                      return (
                        <FormItem className="space-y-1.5">
                          <FormLabel className="font-bold text-sm">{t("Group")}</FormLabel>
                          <FormControl>
                            <SearchableCombobox
                              value={field.value || ""}
                              onValueChange={(val) => field.onChange(val || null)}
                              options={groups.map((g: any) => ({
                                value: g.name,
                                label: g.name,
                                keywords: [g.nameEn, g.nameKu, g.nameTr].filter(Boolean).join(" "),
                              }))}
                              placeholder={t("Select Group")}
                              searchPlaceholder={t("Select Group")}
                              emptyText={t("No Group")}
                              allowClear
                              clearLabel={t("No Group")}
                              disabled={!selCat}
                              icon={FolderTree}
                              accent="slate"
                              data-testid="select-group"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      );
                    }} />

                    {/* Weight */}
                    <FormField control={form.control} name="weight" render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className="font-bold text-sm">{t("Weight (KG)")}</FormLabel>
                        <FormControl><Input type="number" step="0.01" placeholder="0.00" className="h-10 text-sm" {...field} data-testid="input-weight" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    {/* Material type — empty by default, only "خام" */}
                    <FormField control={form.control} name="materialType" render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="font-bold text-sm">{t("Material Type")}</FormLabel>
                        <Select
                          value={field.value ? field.value : "__empty__"}
                          onValueChange={(v) => field.onChange(v === "__empty__" ? "" : v)}
                        >
                          <FormControl>
                            <SelectTrigger className="h-10 rounded-xl border-border/60 text-sm font-medium" data-testid="select-material-type">
                              <SelectValue placeholder={t("Select material type")} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="__empty__">{t("—")}</SelectItem>
                            <SelectItem value="خام">{t("Raw")}</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                {/* ══════════════════════════════════════════════════════
                    ROW 3 — خصائص | وحدة كبرى | وحدة صغرى
                ══════════════════════════════════════════════════════ */}
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(240px,0.78fr)_1fr_1fr] gap-2 items-stretch">

                  {/* ── كرت الخصائص ── */}
                  <div className="rounded-xl border-2 border-violet-200 dark:border-violet-800/50 overflow-hidden flex flex-col">
                    <div className="px-4 py-1 bg-gradient-to-r from-violet-500 to-fuchsia-600 flex items-center gap-2">
                      <Tag className="h-4 w-4 text-white/90" />
                      <span className="text-xs font-black text-white uppercase tracking-wider">{t("Flags")}</span>
                    </div>
                    <div className="px-3 py-1.5 flex-1 grid grid-cols-2 gap-2 bg-violet-50/40 dark:bg-violet-950/20" dir="ltr">
                      {/* Image — left */}
                      <div className="min-h-[7.5rem] h-full">
                        {form.watch("image") ? (
                          <div className="relative group h-full">
                            <img
                              src={form.watch("image")!}
                              alt=""
                              className="h-full w-full object-cover rounded-xl border-2 border-violet-200 dark:border-violet-800 bg-white p-0.5"
                              data-testid="img-product-image"
                            />
                            <Button
                              variant="destructive"
                              size="icon"
                              type="button"
                              className="absolute -top-1 -right-1 h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity rounded-full"
                              onClick={() => form.setValue("image", null)}
                              data-testid="button-remove-product-image"
                            >
                              <X className="w-2.5 h-2.5" />
                            </Button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="h-full w-full min-h-[7.5rem] rounded-xl border-2 border-dashed border-violet-300 dark:border-violet-700 flex flex-col items-center justify-center gap-1.5 hover:bg-violet-100/60 dark:hover:bg-violet-900/20 transition-colors"
                            onClick={() => {
                              const inp = document.createElement("input");
                              inp.type = "file";
                              inp.accept = "image/*";
                              inp.onchange = (e) => {
                                const f = (e.target as HTMLInputElement).files?.[0];
                                if (!f) return;
                                if (f.size > 2 * 1024 * 1024) {
                                  toast({ title: t("Image size must be less than 2MB"), variant: "destructive" });
                                  return;
                                }
                                const r = new FileReader();
                                r.onload = () => form.setValue("image", r.result as string);
                                r.readAsDataURL(f);
                              };
                              inp.click();
                            }}
                            title={t("Product Image")}
                            data-testid="upload-product-image-area"
                          >
                            <ImageIcon className="h-6 w-6 text-violet-500" />
                            <span className="text-xs font-semibold text-violet-600 dark:text-violet-300">{t("Image")}</span>
                          </button>
                        )}
                      </div>

                      {/* Flags — right */}
                      <div className="flex flex-col gap-1.5 h-full justify-center" dir="auto">
                        <FormField control={form.control} name="hidden" render={({ field }) => (
                          <FormItem className="space-y-0">
                            <FormControl>
                              <ToggleField
                                value={field.value}
                                onChange={field.onChange}
                                icon={EyeOff}
                                label={t("Hidden")}
                                className="w-full h-9"
                                activeClass="bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300"
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="favorite" render={({ field }) => (
                          <FormItem className="space-y-0">
                            <FormControl>
                              <ToggleField
                                value={field.value}
                                onChange={field.onChange}
                                icon={Star}
                                label={t("Favorite")}
                                className="w-full h-9"
                                activeClass="bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-300"
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="hasScale" render={({ field }) => (
                          <FormItem className="space-y-0">
                            <FormControl>
                              <ToggleField
                                value={field.value ?? false}
                                onChange={field.onChange}
                                icon={Scale}
                                label={t("Has Scale")}
                                className="w-full h-9"
                                activeClass="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                      </div>
                    </div>
                  </div>

                  {/* ── كرت الوحدة الكبرى ── */}
                  <div className="rounded-xl border-2 border-emerald-200 dark:border-emerald-800/50 overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="px-4 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 flex items-center gap-2">
                      <Boxes className="h-3.5 w-3.5 text-white/90" />
                      <span className="text-xs font-black text-white uppercase tracking-wider">{t("Big Unit")}</span>
                    </div>
                    {/* Body — unit picker + prices */}
                    <div className="px-3 py-2 space-y-2 bg-emerald-50/30 dark:bg-emerald-950/10 flex-1">
                      <FormField control={form.control} name="bigUnit" render={({ field }) => (
                        <FormItem className="space-y-1">
                          <FormControl>
                            <SearchableCombobox
                              value={field.value}
                              onValueChange={field.onChange}
                              options={unitsList.map((u) => ({
                                value: u.name,
                                label: getUnitName(u),
                                keywords: [u.name, u.nameEn, u.nameKu, u.nameTr].filter(Boolean).join(" "),
                              }))}
                              placeholder={t("Select Unit")}
                              searchPlaceholder={t("Search units...")}
                              emptyText={t("No units found")}
                              icon={Ruler}
                              accent="emerald"
                              data-testid="select-big-unit"
                              className="h-10 rounded-xl border-emerald-200/80 bg-white/90 dark:bg-background/70"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <div className="flex items-center gap-2">
                        <span className="w-24 shrink-0 text-xs font-black text-emerald-700 dark:text-emerald-400">{t("Sell Price")}</span>
                        <FormField control={form.control} name="bigUnitPriceIqd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">IQD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="IQD"
                                  value={field.value}
                                  onChange={(v) => onBigSellChange("IQD", v, field.onChange)}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="bigUnitPriceUsd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">USD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="USD"
                                  value={field.value}
                                  onChange={(v) => onBigSellChange("USD", v, field.onChange)}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-24 shrink-0 text-xs font-black text-emerald-700 dark:text-emerald-400">{t("Big Unit Wholesale")}</span>
                        <FormField control={form.control} name="bigUnitWholesalePriceIqd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">IQD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="IQD"
                                  value={field.value}
                                  onChange={(v) => onBigWholesaleChange("IQD", v, field.onChange)}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                  data-testid="input-big-wholesale-iqd"
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="bigUnitWholesalePriceUsd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">USD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="USD"
                                  value={field.value}
                                  onChange={(v) => onBigWholesaleChange("USD", v, field.onChange)}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                  data-testid="input-big-wholesale-usd"
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-24 shrink-0 text-xs font-black text-emerald-700 dark:text-emerald-400">{t("Cost Price")}</span>
                        <FormField control={form.control} name="bigUnitBuyPriceIqd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">IQD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="IQD"
                                  value={field.value}
                                  onChange={(v) => onBigCostChange("IQD", v, field.onChange)}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                  data-testid="input-big-cost-iqd"
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="bigUnitBuyPriceUsd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">USD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="USD"
                                  value={field.value}
                                  onChange={(v) => onBigCostChange("USD", v, field.onChange)}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                  data-testid="input-big-cost-usd"
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                    </div>
                  </div>

                  {/* ── كرت الوحدة الصغرى ── */}
                  <div className="rounded-xl border-2 border-blue-200 dark:border-blue-800/50 overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="px-4 py-1.5 bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center gap-2">
                      <Ruler className="h-3.5 w-3.5 text-white/90" />
                      <span className="text-xs font-black text-white uppercase tracking-wider">{t("Small Unit")}</span>
                    </div>
                    {/* Body — unit picker + prices */}
                    <div className="px-3 py-2 space-y-2 bg-blue-50/30 dark:bg-blue-950/10 flex-1">
                      <FormField control={form.control} name="smallUnit" render={({ field }) => (
                        <FormItem className="space-y-1">
                          <FormControl>
                            <SearchableCombobox
                              value={field.value}
                              onValueChange={field.onChange}
                              options={unitsList.map((u) => ({
                                value: u.name,
                                label: getUnitName(u),
                                keywords: [u.name, u.nameEn, u.nameKu, u.nameTr].filter(Boolean).join(" "),
                              }))}
                              placeholder={t("Select Unit")}
                              searchPlaceholder={t("Search units...")}
                              emptyText={t("No units found")}
                              icon={Ruler}
                              accent="blue"
                              data-testid="select-small-unit"
                              className="h-10 rounded-xl border-blue-200/80 bg-white/90 dark:bg-background/70"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <div className="flex items-center gap-2">
                        <span className="w-24 shrink-0 text-xs font-black text-blue-700 dark:text-blue-400">{t("Sell Price")}</span>
                        <FormField control={form.control} name="smallUnitPriceIqd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">IQD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="IQD"
                                  value={field.value}
                                  onChange={(v) => { field.onChange(v); syncLinkedPrice(autoSellFx, "IQD", "smallUnitPriceUsd", v); }}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="smallUnitPriceUsd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">USD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="USD"
                                  value={field.value}
                                  onChange={(v) => { field.onChange(v); syncLinkedPrice(autoSellFx, "USD", "smallUnitPriceIqd", v); }}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-24 shrink-0 text-xs font-black text-blue-700 dark:text-blue-400">{t("Small Unit Wholesale")}</span>
                        <FormField control={form.control} name="smallUnitWholesalePriceIqd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">IQD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="IQD"
                                  value={field.value}
                                  onChange={(v) => { field.onChange(v); syncLinkedPrice(autoWholesaleFx, "IQD", "smallUnitWholesalePriceUsd", v); }}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="smallUnitWholesalePriceUsd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">USD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="USD"
                                  value={field.value}
                                  onChange={(v) => { field.onChange(v); syncLinkedPrice(autoWholesaleFx, "USD", "smallUnitWholesalePriceIqd", v); }}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-24 shrink-0 text-xs font-black text-blue-700 dark:text-blue-400">{t("Cost Price")}</span>
                        <FormField control={form.control} name="smallUnitBuyPriceIqd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">IQD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="IQD"
                                  value={field.value}
                                  onChange={(v) => { field.onChange(v); syncLinkedPrice(autoCostFx, "IQD", "smallUnitBuyPriceUsd", v); }}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="smallUnitBuyPriceUsd" render={({ field }) => (
                          <FormItem className="flex-1 space-y-0 min-w-0">
                            <div className="flex items-center gap-1">
                              <FormLabel className="text-[10px] font-bold text-muted-foreground shrink-0 w-7">USD</FormLabel>
                              <FormControl>
                                <AmountInput
                                  currency="USD"
                                  value={field.value}
                                  onChange={(v) => { field.onChange(v); syncLinkedPrice(autoCostFx, "USD", "smallUnitBuyPriceIqd", v); }}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref}
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* ══════════════════════════════════════════════════════
                    ROW 4 — معامل التحويل | الكمية الافتتاحية | حد المخزون | دينار/دولار
                ══════════════════════════════════════════════════════ */}
                <div className="rounded-xl border border-border/60 bg-muted/20 overflow-hidden">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 px-4 py-1.5">
                    <FormField control={form.control} name="conversionFactor" render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className="font-bold text-sm">{t("Conversion Factor")}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="1"
                            className="h-10 text-sm"
                            {...field}
                            onChange={(e) => {
                              const n = Number(e.target.value);
                              field.onChange(n);
                              form.setValue("conversionFactor", n);
                              fillSmallSellFromBig();
                              fillSmallWholesaleFromBig();
                              fillSmallCostFromBig();
                            }}
                            disabled={!!sameUnits}
                            data-testid="input-conversion-factor"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="openingQty" render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className="font-bold text-sm">{t("Opening Qty (Big Unit)")}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder=""
                            className="h-10 text-sm"
                            name={field.name}
                            ref={field.ref}
                            onBlur={field.onBlur}
                            value={field.value === "" || field.value == null ? "" : field.value}
                            onChange={(e) => field.onChange(e.target.value === "" ? "" : Number(e.target.value))}
                            data-testid="input-opening-qty"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="minStock" render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className="font-bold text-sm">{t("Min Stock Alert")}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder=""
                            className="h-10 text-sm"
                            name={field.name}
                            ref={field.ref}
                            onBlur={field.onBlur}
                            value={field.value === "" || field.value == null ? "" : field.value}
                            onChange={(e) => field.onChange(e.target.value === "" ? "" : Number(e.target.value))}
                            data-testid="input-min-stock"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="dinarPerDollar" render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className="font-bold text-sm">{t("Dinar per Dollar")}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            inputMode="decimal"
                            placeholder={settingsDinarPerDollar || "0"}
                            className="h-10 text-sm"
                            {...field}
                            value={field.value ?? ""}
                            onChange={(e) => {
                              const v = e.target.value;
                              field.onChange(v);
                              form.setValue("dinarPerDollar", v);
                              // keep big IQD/USD peer in sync, then small from big÷factor
                              const bigIqd = String(form.getValues("bigUnitPriceIqd") ?? "").trim();
                              const bigUsd = String(form.getValues("bigUnitPriceUsd") ?? "").trim();
                              if (autoSellFx && bigIqd) syncLinkedPrice(true, "IQD", "bigUnitPriceUsd", bigIqd);
                              else if (autoSellFx && bigUsd) syncLinkedPrice(true, "USD", "bigUnitPriceIqd", bigUsd);
                              fillSmallSellFromBig();
                              const whIqd = String(form.getValues("bigUnitWholesalePriceIqd") ?? "").trim();
                              const whUsd = String(form.getValues("bigUnitWholesalePriceUsd") ?? "").trim();
                              if (autoWholesaleFx && whIqd) syncLinkedPrice(true, "IQD", "bigUnitWholesalePriceUsd", whIqd);
                              else if (autoWholesaleFx && whUsd) syncLinkedPrice(true, "USD", "bigUnitWholesalePriceIqd", whUsd);
                              fillSmallWholesaleFromBig();
                              const costIqd = String(form.getValues("bigUnitBuyPriceIqd") ?? "").trim();
                              const costUsd = String(form.getValues("bigUnitBuyPriceUsd") ?? "").trim();
                              if (autoCostFx && costIqd) syncLinkedPrice(true, "IQD", "bigUnitBuyPriceUsd", costIqd);
                              else if (autoCostFx && costUsd) syncLinkedPrice(true, "USD", "bigUnitBuyPriceIqd", costUsd);
                              fillSmallCostFromBig();
                            }}
                            data-testid="input-dinar-per-dollar"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                {/* ── Auto FX toggles + Save on one row ── */}
                <div className="flex items-center gap-2 pt-0.5 flex-nowrap overflow-x-auto">
                    <label className="inline-flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 dark:bg-emerald-950/20 px-2.5 py-1.5 h-10 shrink-0" data-testid="toggle-auto-sell-fx">
                    <Switch
                      checked={autoSellFx}
                      onCheckedChange={(v) => {
                        setAutoSellFx(v);
                        if (v) {
                          const bigIqd = String(form.getValues("bigUnitPriceIqd") ?? "").trim();
                          const bigUsd = String(form.getValues("bigUnitPriceUsd") ?? "").trim();
                          if (bigIqd) syncLinkedPrice(true, "IQD", "bigUnitPriceUsd", bigIqd);
                          else if (bigUsd) syncLinkedPrice(true, "USD", "bigUnitPriceIqd", bigUsd);
                          // fillSmallSellFromBig reads autoSellFx from closure — call with next tick after state update
                          queue.setTimeout(() => {
                            const rateRaw = String(form.getValues("dinarPerDollar") ?? "").trim();
                            const rate = parseFloat(rateRaw);
                            if (rateRaw === "" || !(rate > 0)) return;
                            const factorNum = Number(form.getValues("conversionFactor"));
                            const factor = Number.isFinite(factorNum) && factorNum > 0 ? factorNum : 1;
                            let iqd = String(form.getValues("bigUnitPriceIqd") ?? "").trim();
                            let usd = String(form.getValues("bigUnitPriceUsd") ?? "").trim();
                            if (iqd === "" && usd === "") return;
                            if (iqd !== "" && usd === "") usd = convertByDinarRate(iqd, "IQD", rate);
                            if (usd !== "" && iqd === "") iqd = convertByDinarRate(usd, "USD", rate);
                            const iqdNum = parseFloat(iqd);
                            const usdNum = parseFloat(usd);
                            form.setValue("smallUnitPriceIqd", iqd !== "" && Number.isFinite(iqdNum) ? formatAmountInput(iqdNum / factor, "IQD") : "", { shouldDirty: true, shouldTouch: true });
                            form.setValue("smallUnitPriceUsd", usd !== "" && Number.isFinite(usdNum) ? formatAmountInput(usdNum / factor, "USD") : "", { shouldDirty: true, shouldTouch: true });
                          }, 0);
                        }
                      }}
                      className="data-[state=checked]:bg-emerald-600"
                    />
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
                      {t("Auto Sell FX")} · {autoSellFx ? t("Enabled") : t("Off")}
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 dark:bg-amber-950/20 px-2.5 py-1.5 h-10 shrink-0" data-testid="toggle-auto-wholesale-fx">
                    <Switch
                      checked={autoWholesaleFx}
                      onCheckedChange={(v) => {
                        setAutoWholesaleFx(v);
                        if (v) {
                          const bigIqd = String(form.getValues("bigUnitWholesalePriceIqd") ?? "").trim();
                          const bigUsd = String(form.getValues("bigUnitWholesalePriceUsd") ?? "").trim();
                          if (bigIqd) syncLinkedPrice(true, "IQD", "bigUnitWholesalePriceUsd", bigIqd);
                          else if (bigUsd) syncLinkedPrice(true, "USD", "bigUnitWholesalePriceIqd", bigUsd);
                          window.setTimeout(() => {
                            const rateRaw = String(form.getValues("dinarPerDollar") ?? "").trim();
                            const rate = parseFloat(rateRaw);
                            if (rateRaw === "" || !(rate > 0)) return;
                            const factorNum = Number(form.getValues("conversionFactor"));
                            const factor = Number.isFinite(factorNum) && factorNum > 0 ? factorNum : 1;
                            let iqd = String(form.getValues("bigUnitWholesalePriceIqd") ?? "").trim();
                            let usd = String(form.getValues("bigUnitWholesalePriceUsd") ?? "").trim();
                            if (iqd === "" && usd === "") return;
                            if (iqd !== "" && usd === "") usd = convertByDinarRate(iqd, "IQD", rate);
                            if (usd !== "" && iqd === "") iqd = convertByDinarRate(usd, "USD", rate);
                            const iqdNum = parseFloat(iqd);
                            const usdNum = parseFloat(usd);
                            form.setValue("smallUnitWholesalePriceIqd", iqd !== "" && Number.isFinite(iqdNum) ? formatAmountInput(iqdNum / factor, "IQD") : "", { shouldDirty: true, shouldTouch: true });
                            form.setValue("smallUnitWholesalePriceUsd", usd !== "" && Number.isFinite(usdNum) ? formatAmountInput(usdNum / factor, "USD") : "", { shouldDirty: true, shouldTouch: true });
                          }, 0);
                        }
                      }}
                      className="data-[state=checked]:bg-amber-600"
                    />
                    <span className="text-xs font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap">
                      {t("Auto Wholesale FX")} · {autoWholesaleFx ? t("Enabled") : t("Off")}
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 dark:bg-slate-900/40 px-2.5 py-1.5 h-10 shrink-0" data-testid="toggle-auto-cost-fx">
                    <Switch
                      checked={autoCostFx}
                      onCheckedChange={(v) => {
                        setAutoCostFx(v);
                        if (v) {
                          const bigIqd = String(form.getValues("bigUnitBuyPriceIqd") ?? "").trim();
                          const bigUsd = String(form.getValues("bigUnitBuyPriceUsd") ?? "").trim();
                          if (bigIqd) syncLinkedPrice(true, "IQD", "bigUnitBuyPriceUsd", bigIqd);
                          else if (bigUsd) syncLinkedPrice(true, "USD", "bigUnitBuyPriceIqd", bigUsd);
                          window.setTimeout(() => {
                            const rateRaw = String(form.getValues("dinarPerDollar") ?? "").trim();
                            const rate = parseFloat(rateRaw);
                            if (rateRaw === "" || !(rate > 0)) return;
                            const factorNum = Number(form.getValues("conversionFactor"));
                            const factor = Number.isFinite(factorNum) && factorNum > 0 ? factorNum : 1;
                            let iqd = String(form.getValues("bigUnitBuyPriceIqd") ?? "").trim();
                            let usd = String(form.getValues("bigUnitBuyPriceUsd") ?? "").trim();
                            if (iqd === "" && usd === "") return;
                            if (iqd !== "" && usd === "") usd = convertByDinarRate(iqd, "IQD", rate);
                            if (usd !== "" && iqd === "") iqd = convertByDinarRate(usd, "USD", rate);
                            const iqdNum = parseFloat(iqd);
                            const usdNum = parseFloat(usd);
                            form.setValue("smallUnitBuyPriceIqd", iqd !== "" && Number.isFinite(iqdNum) ? formatAmountInput(iqdNum / factor, "IQD") : "", { shouldDirty: true, shouldTouch: true });
                            form.setValue("smallUnitBuyPriceUsd", usd !== "" && Number.isFinite(usdNum) ? formatAmountInput(usdNum / factor, "USD") : "", { shouldDirty: true, shouldTouch: true });
                          }, 0);
                        }
                      }}
                      className="data-[state=checked]:bg-slate-700"
                    />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {t("Auto Cost FX")} · {autoCostFx ? t("Enabled") : t("Off")}
                    </span>
                  </label>
                  <Button type="submit" disabled={isSaving} className="ms-auto h-10 px-8 shrink-0 font-bold text-base bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700" data-testid="button-save-product">
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin me-2" /> : null}
                    {editingProduct ? t("Update") : t("Save")}
                  </Button>
                  <Button type="button" variant="outline" className="h-10 px-5 shrink-0" onClick={() => form.reset(buildDefaultFormValues())} data-testid="button-reset-form">
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* ── Table ── */}
        <Card className="border-border/50 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-20 h-20 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center mb-4">
                  <Package className="w-10 h-10 text-emerald-400" />
                </div>
                <h3 className="text-lg font-bold mb-1">{searchName || searchBarcode || categoryFilter || flagFilter ? t("No products found") : t("No products yet")}</h3>
                <p className="text-muted-foreground text-sm mb-4">{searchName || searchBarcode || categoryFilter || flagFilter ? t("Try a different search term") : t("Add a new product to get started.")}</p>
                {!searchName && !searchBarcode && !categoryFilter && !flagFilter && (
                  <Button onClick={openAddForm} className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600">
                    <Plus className="h-4 w-4" /> {t("Add Product")}
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="products-crud-table overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border/60">
                        <TableHead className="font-bold text-sm py-3 ps-4 w-[280px]">{t("Product")}</TableHead>
                        <TableHead className="font-bold text-sm">{t("Category / Group")}</TableHead>
                        <TableHead className="font-bold text-sm text-center">{t("Units")}</TableHead>
                        <TableHead className="font-bold text-sm text-end">{t("Sell Price")} (IQD)</TableHead>
                        <TableHead className="font-bold text-sm text-end">{t("Sell Price")} (USD)</TableHead>
                        <TableHead className="font-bold text-sm text-end">{t("Cost Price")}</TableHead>
                        <TableHead className="font-bold text-sm text-center">{t("Weight")}</TableHead>
                        <TableHead className="font-bold text-sm text-center w-[100px]">{t("Flags")}</TableHead>
                        <TableHead className="font-bold text-sm text-center w-[90px]">{t("Actions")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedData.map((product) => (
                        <TableRow
                          key={product.id}
                          data-testid={`row-product-${product.id}`}
                          className={`border-b border-border/40 transition-colors ${editingProduct?.id === product.id ? "bg-emerald-50/60 dark:bg-emerald-950/20" : "hover:bg-muted/30"}`}
                        >
                          {/* Name + Barcode */}
                          <TableCell className="ps-4 py-3">
                            <div className="flex items-center gap-2.5">
                              {product.image ? (
                                <img src={product.image} alt={product.name} className="w-9 h-9 rounded-lg object-cover border shrink-0" />
                              ) : (
                                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/40 dark:to-teal-900/40 flex items-center justify-center shrink-0 border border-emerald-200/50 dark:border-emerald-800/50">
                                  <Package className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="font-bold text-sm leading-tight truncate max-w-[240px]">{getProductName(product)}</div>
                                <div className="text-xs text-muted-foreground mt-0.5 tabular-nums">{product.barcode}</div>
                              </div>
                            </div>
                          </TableCell>

                          {/* Category + Group */}
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex items-center gap-1">
                                <Tag className="h-3 w-3 text-violet-500 shrink-0" />
                                <span className="text-xs font-bold text-violet-700 dark:text-violet-300">{product.category}</span>
                              </div>
                              {product.groupName && (
                                <div className="flex items-center gap-1">
                                  <Layers className="h-3 w-3 text-blue-400 shrink-0" />
                                  <span className="text-xs text-muted-foreground">{product.groupName}</span>
                                </div>
                              )}
                            </div>
                          </TableCell>

                          {/* Units */}
                          <TableCell className="text-center">
                            <div className="text-xs font-bold whitespace-nowrap">
                              1 {resolveUnitName(product.bigUnit, unitsList)}
                              <span className="text-muted-foreground mx-1 font-bold">=</span>
                              {product.conversionFactor} {resolveUnitName(product.smallUnit, unitsList)}
                            </div>
                          </TableCell>

                          {/* Sell Price IQD (big / small) */}
                          <TableCell className="text-end">
                            <div className="space-y-0.5">
                              <div className="text-xs font-bold tabular-nums">{formatNumber(product.bigUnitPriceIqd ?? 0, "IQD")} IQD</div>
                              <div className="text-xs font-bold text-muted-foreground tabular-nums">{formatNumber(product.smallUnitPriceIqd ?? 0, "IQD")} IQD</div>
                            </div>
                          </TableCell>

                          {/* Sell Price USD (big / small) */}
                          <TableCell className="text-end">
                            <div className="space-y-0.5">
                              <div className="text-xs font-bold tabular-nums">${formatNumber(product.bigUnitPriceUsd ?? 0, "USD")}</div>
                              <div className="text-xs font-bold text-muted-foreground tabular-nums">${formatNumber(product.smallUnitPriceUsd ?? 0, "USD")}</div>
                            </div>
                          </TableCell>

                          {/* Cost Price (big / small) — IQD + USD */}
                          <TableCell className="text-end">
                            <div className="space-y-0.5">
                              <div className="text-xs font-bold tabular-nums">
                                {formatNumber(product.bigUnitBuyPriceIqd ?? 0, "IQD")} IQD
                                <span className="text-muted-foreground mx-1">/</span>
                                ${formatNumber(product.bigUnitBuyPriceUsd ?? 0, "USD")}
                              </div>
                              <div className="text-xs font-bold text-muted-foreground tabular-nums">
                                {formatNumber(product.smallUnitBuyPriceIqd ?? 0, "IQD")} IQD
                                <span className="mx-1">/</span>
                                ${formatNumber(product.smallUnitBuyPriceUsd ?? 0, "USD")}
                              </div>
                            </div>
                          </TableCell>

                          {/* Weight */}
                          <TableCell className="text-center">
                            <span className="text-xs font-bold tabular-nums">{product.weight} kg</span>
                          </TableCell>

                          {/* Flags: favorite / hidden / hasScale */}
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${product.favorite ? "bg-yellow-100 dark:bg-yellow-900/40 text-yellow-600" : "text-muted-foreground/30"}`} data-testid={`badge-product-favorite-${product.id}`}>
                                    <Star className={`h-3.5 w-3.5 ${product.favorite ? "fill-yellow-500 text-yellow-500" : ""}`} />
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent side="top"><p>{t("Favorite")}</p></TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${product.hidden ? "bg-amber-100 dark:bg-amber-900/40 text-amber-600" : "text-muted-foreground/30"}`} data-testid={`badge-product-hidden-${product.id}`}>
                                    <EyeOff className="h-3.5 w-3.5" />
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent side="top"><p>{t("Hidden")}</p></TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${(product as any).hasScale ? "bg-blue-100 dark:bg-blue-900/40 text-blue-600" : "text-muted-foreground/30"}`} data-testid={`badge-product-scale-${product.id}`}>
                                    <Scale className="h-3.5 w-3.5" />
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent side="top"><p>{t("Has Scale")}</p></TooltipContent>
                              </Tooltip>
                            </div>
                          </TableCell>

                          {/* Actions */}
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-0.5">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => startEdit(product)} data-testid={`button-edit-product-${product.id}`}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" data-testid={`button-delete-product-${product.id}`}>
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>{t("Delete Product")}</AlertDialogTitle>
                                    <AlertDialogDescription>{t("Are you sure you want to delete this product?")} ({product.name})</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete(product.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid={`button-confirm-delete-product-${product.id}`}>
                                      {t("Delete")}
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
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-border/40">
                    <span className="text-sm text-muted-foreground">
                      {t("Page")} {safePage} / {totalPages}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg" disabled={safePage <= 1} onClick={() => setCurrentPage(safePage - 1)} data-testid="button-prev-page">
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                        const page = totalPages <= 7 ? i + 1 : safePage <= 4 ? i + 1 : safePage >= totalPages - 3 ? totalPages - 6 + i : safePage - 3 + i;
                        return (
                          <Button key={page} variant={page === safePage ? "default" : "outline"} size="sm" className={`h-8 w-8 p-0 rounded-lg ${page === safePage ? "bg-emerald-600 hover:bg-emerald-700 border-transparent" : ""}`} onClick={() => setCurrentPage(page)} data-testid={`button-page-${page}`}>
                            {page}
                          </Button>
                        );
                      })}
                      <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg" disabled={safePage >= totalPages} onClick={() => setCurrentPage(safePage + 1)} data-testid="button-next-page">
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
