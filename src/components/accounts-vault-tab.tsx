"use client";

import * as React from "react";
import {
  Briefcase,
  Building2,
  Check,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileKey2,
  FileText,
  KeyRound,
  Landmark,
  Link2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { FamilyMemberBadge, FamilyMemberSelect } from "@/components/family-member-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  api,
  type AccountDocumentMeta,
  type AccountRecord,
  type AccountType,
  type VaultStatus,
} from "@/lib/api";
import {
  DEFAULT_KDF_ITERATIONS,
  VAULT_ENCRYPTION_VERSION,
  createVaultVerifier,
  decryptBytes,
  decryptJson,
  deriveVaultKey,
  emptySecretPayload,
  encryptBytes,
  encryptJson,
  formatBytes,
  generateSaltBase64,
  generateStrongPassword,
  maskAccountNumber,
  verifyVaultKey,
  type AccountSecretPayload,
  type NomineeEntry,
  type NomineeRelation,
} from "@/lib/vault-crypto";

export const ACCOUNT_TYPES: AccountType[] = [
  "Demat",
  "Saving",
  "Current",
  "Fixed Deposit",
  "PPF",
  "NPS / Pension",
  "LIC Policy",
  "Insurance Policy",
  "Mutual Fund Folio",
  "Loan Account",
  "Credit Card",
  "EPF / PF",
  "Other",
];

const NOMINEE_RELATIONS: NomineeRelation[] = ["Spouse", "Child", "Parent", "Sibling", "Other"];

const MAX_DOC_BYTES = 5 * 1024 * 1024;
const AUTO_LOCK_MS = 10 * 60 * 1000;

function getAccountTypeLabels(accountType: AccountType): {
  numberLabel: string;
  numberPlaceholder: string;
  extraCodeLabel: string;
  extraCodePlaceholder: string;
  branchLabel: string;
  branchPlaceholder: string;
  institutionPlaceholder: string;
} {
  switch (accountType) {
    case "Demat":
      return {
        numberLabel: "BOID / Demat Account Number",
        numberPlaceholder: "12081600XXXXXXXX",
        extraCodeLabel: "DP ID / Depository (CDSL/NSDL)",
        extraCodePlaceholder: "CDSL · IN300XXX",
        branchLabel: "Trading Client Code (UCC)",
        branchPlaceholder: "AB1234",
        institutionPlaceholder: "Zerodha / Groww / HDFC Securities",
      };
    case "LIC Policy":
    case "Insurance Policy":
      return {
        numberLabel: "Policy Number",
        numberPlaceholder: "e.g., 912345678",
        extraCodeLabel: "Plan / Table & Term",
        extraCodePlaceholder: "e.g., Jeevan Anand 915 · 20 Yr",
        branchLabel: "Servicing Branch / Agent",
        branchPlaceholder: "e.g., Bandra Branch 902",
        institutionPlaceholder: "LIC of India / HDFC Life / ICICI Pru",
      };
    case "NPS / Pension":
      return {
        numberLabel: "PRAN / Pension Number",
        numberPlaceholder: "1100XXXXXXXX",
        extraCodeLabel: "CRA / PPO Number",
        extraCodePlaceholder: "Protean / KFintech",
        branchLabel: "Tier / Scheme",
        branchPlaceholder: "Tier-I Active Choice",
        institutionPlaceholder: "NPS Trust / EPFO Pension",
      };
    case "PPF":
    case "EPF / PF":
      return {
        numberLabel: accountType === "PPF" ? "PPF Account Number" : "UAN / PF Member ID",
        numberPlaceholder: accountType === "PPF" ? "e.g., 3012XXXXXXX" : "e.g., 1009XXXXXXXX",
        extraCodeLabel: "IFSC / Establishment Code",
        extraCodePlaceholder: accountType === "PPF" ? "SBIN0001234" : "MH/BAN/XXXXXXX",
        branchLabel: "Branch / Post Office",
        branchPlaceholder: "e.g., Bandra West",
        institutionPlaceholder: accountType === "PPF" ? "SBI / HDFC / India Post" : "EPFO",
      };
    case "Credit Card":
      return {
        numberLabel: "Card Number (encrypted)",
        numberPlaceholder: "Optional — or last 4 digits",
        extraCodeLabel: "Expiry / Billing Cycle",
        extraCodePlaceholder: "e.g., 08/29 · 15th",
        branchLabel: "Card Variant / Network",
        branchPlaceholder: "e.g., Infinia Metal · Visa",
        institutionPlaceholder: "HDFC Bank / ICICI / Amex",
      };
    case "Loan Account":
      return {
        numberLabel: "Loan Account Number (LAN)",
        numberPlaceholder: "e.g., HL0049XXXXXXX",
        extraCodeLabel: "IFSC / ECS Bank",
        extraCodePlaceholder: "HDFC0000123",
        branchLabel: "Branch / Sanction Ref",
        branchPlaceholder: "e.g., Mumbai Retail",
        institutionPlaceholder: "HDFC Bank / SBI / ICICI Bank",
      };
    default:
      return {
        numberLabel: "Account Number",
        numberPlaceholder: "e.g., 50100XXXXXXXXX",
        extraCodeLabel: "IFSC / Folio Code",
        extraCodePlaceholder: "HDFC0000240",
        branchLabel: "Branch / CIF / Customer ID",
        branchPlaceholder: "e.g., Bandra West",
        institutionPlaceholder: "HDFC Bank / ICICI / SBI",
      };
  }
}

function getAccountTypeIcon(type: AccountType) {
  switch (type) {
    case "Demat":
    case "Mutual Fund Folio":
      return Briefcase;
    case "LIC Policy":
    case "Insurance Policy":
      return FileKey2;
    case "Credit Card":
      return CreditCard;
    case "Saving":
    case "Current":
    case "Fixed Deposit":
      return Landmark;
    case "PPF":
    case "NPS / Pension":
    case "EPF / PF":
      return ShieldCheck;
    case "Loan Account":
      return Building2;
    default:
      return Wallet;
  }
}

function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) return trimmed;
  return `https://${trimmed}`;
}

interface AccountFormState {
  label: string;
  account_type: AccountType;
  institution: string;
  holder_name: string;
  portal_url: string;
  family_member_id: number | null;
  secret: AccountSecretPayload;
}

const DEFAULT_FORM: AccountFormState = {
  label: "",
  account_type: "Saving",
  institution: "",
  holder_name: "",
  portal_url: "",
  family_member_id: null,
  secret: emptySecretPayload(),
};

interface PendingFile {
  id: string;
  file: File;
}

export function AccountsVaultTab() {
  const [status, setStatus] = React.useState<VaultStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = React.useState(true);
  const [vaultKey, setVaultKey] = React.useState<CryptoKey | null>(null);
  const [accounts, setAccounts] = React.useState<AccountRecord[]>([]);
  const [decryptedMap, setDecryptedMap] = React.useState<Record<number, AccountSecretPayload>>({});
  const [loadingAccounts, setLoadingAccounts] = React.useState(false);

  // Setup / Unlock state
  const [masterInput, setMasterInput] = React.useState("");
  const [confirmInput, setConfirmInput] = React.useState("");
  const [showMaster, setShowMaster] = React.useState(false);
  const [authBusy, setAuthBusy] = React.useState(false);

  // Filter / Search / UI state
  const [typeFilter, setTypeFilter] = React.useState<"All" | AccountType>("All");
  const [search, setSearch] = React.useState("");
  const [revealedIds, setRevealedIds] = React.useState<Set<number>>(new Set());
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  // Add / Edit Account sheet
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingAccount, setEditingAccount] = React.useState<AccountRecord | null>(null);
  const [form, setForm] = React.useState<AccountFormState>(DEFAULT_FORM);
  const [showFormPassword, setShowFormPassword] = React.useState(false);
  const [showFormSecondary, setShowFormSecondary] = React.useState(false);
  const [pendingFiles, setPendingFiles] = React.useState<PendingFile[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [uploadingDoc, setUploadingDoc] = React.useState(false);
  const [downloadingDocId, setDownloadingDocId] = React.useState<number | null>(null);

  // Change master password modal
  const [rotateOpen, setRotateOpen] = React.useState(false);
  const [newMaster, setNewMaster] = React.useState("");
  const [newMasterConfirm, setNewMasterConfirm] = React.useState("");
  const [rotating, setRotating] = React.useState(false);

  const lockVault = React.useCallback((reason?: string) => {
    setVaultKey(null);
    setDecryptedMap({});
    setRevealedIds(new Set());
    setSheetOpen(false);
    setEditingAccount(null);
    setRotateOpen(false);
    if (reason) toast.info(reason);
  }, []);

  // Auto-lock timer after inactivity while unlocked
  React.useEffect(() => {
    if (!vaultKey) return;
    let timer = window.setTimeout(
      () => lockVault("Vault auto-locked after 10 minutes of inactivity."),
      AUTO_LOCK_MS
    );
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(
        () => lockVault("Vault auto-locked after 10 minutes of inactivity."),
        AUTO_LOCK_MS
      );
    };
    const events = ["pointerdown", "keydown", "scroll"];
    events.forEach((evt) => window.addEventListener(evt, reset, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, reset));
    };
  }, [vaultKey, lockVault]);

  // Clear key on unmount
  React.useEffect(() => {
    return () => {
      setVaultKey(null);
      setDecryptedMap({});
    };
  }, []);

  const loadVaultStatus = React.useCallback(async () => {
    try {
      const s = await api.getVaultStatus();
      setStatus(s);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load vault status");
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  React.useEffect(() => {
    void loadVaultStatus();
  }, [loadVaultStatus]);

  const decryptAllAccounts = React.useCallback(async (key: CryptoKey, rows: AccountRecord[]) => {
    const next: Record<number, AccountSecretPayload> = {};
    for (const row of rows) {
      if (!row.encrypted_payload || !row.payload_iv) {
        next[row.id] = emptySecretPayload();
        continue;
      }
      try {
        const parsed = await decryptJson<Partial<AccountSecretPayload>>(
          key,
          row.encrypted_payload,
          row.payload_iv
        );
        next[row.id] = {
          ...emptySecretPayload(),
          ...parsed,
          nominees: Array.isArray(parsed.nominees) ? parsed.nominees : [],
        };
      } catch {
        next[row.id] = emptySecretPayload();
      }
    }
    setDecryptedMap(next);
  }, []);

  const refreshAccounts = React.useCallback(
    async (key?: CryptoKey | null) => {
      setLoadingAccounts(true);
      try {
        const rows = await api.listAccounts();
        setAccounts(rows);
        const activeKey = key ?? vaultKey;
        if (activeKey) {
          await decryptAllAccounts(activeKey, rows);
        }
        return rows;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load accounts");
        return [];
      } finally {
        setLoadingAccounts(false);
      }
    },
    [vaultKey, decryptAllAccounts]
  );

  const handleSetupVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (masterInput.length < 8) {
      toast.error("Use a master password of at least 8 characters.");
      return;
    }
    if (masterInput !== confirmInput) {
      toast.error("Master passwords do not match.");
      return;
    }
    setAuthBusy(true);
    try {
      const salt = generateSaltBase64(16);
      const key = await deriveVaultKey(masterInput, salt, DEFAULT_KDF_ITERATIONS);
      const { verifier, iv } = await createVaultVerifier(key);
      const updatedStatus = await api.setupVault({
        vault_salt: salt,
        vault_verifier: verifier,
        vault_verifier_iv: iv,
        vault_kdf_iterations: DEFAULT_KDF_ITERATIONS,
      });
      setStatus(updatedStatus);
      setVaultKey(key);
      setMasterInput("");
      setConfirmInput("");
      await refreshAccounts(key);
      toast.success("Encrypted vault initialized and unlocked!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to initialize vault");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUnlockVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!status?.vault_salt || !status.vault_verifier || !status.vault_verifier_iv) return;
    if (!masterInput) return;
    setAuthBusy(true);
    try {
      const key = await deriveVaultKey(
        masterInput,
        status.vault_salt,
        status.vault_kdf_iterations || DEFAULT_KDF_ITERATIONS
      );
      const valid = await verifyVaultKey(key, status.vault_verifier, status.vault_verifier_iv);
      if (!valid) {
        toast.error("Incorrect vault master password.");
        return;
      }
      setVaultKey(key);
      setMasterInput("");
      await refreshAccounts(key);
      toast.success("Vault unlocked");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to unlock vault");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCopy = async (label: string, value: string, keyId: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(keyId);
      toast.success(`${label} copied to clipboard`);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === keyId ? null : prev));
      }, 1800);
    } catch {
      toast.error("Unable to access clipboard.");
    }
  };

  const toggleReveal = (accountId: number) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(accountId)) next.delete(accountId);
      else next.add(accountId);
      return next;
    });
  };

  const openAddSheet = (presetType?: AccountType) => {
    setEditingAccount(null);
    setPendingFiles([]);
    setShowFormPassword(false);
    setShowFormSecondary(false);
    setForm({
      ...DEFAULT_FORM,
      account_type: presetType ?? (typeFilter !== "All" ? typeFilter : "Saving"),
      secret: emptySecretPayload(),
    });
    setSheetOpen(true);
  };

  const openEditSheet = (acc: AccountRecord) => {
    const secret = decryptedMap[acc.id] ?? emptySecretPayload();
    setEditingAccount(acc);
    setPendingFiles([]);
    setShowFormPassword(false);
    setShowFormSecondary(false);
    setForm({
      label: acc.label,
      account_type: acc.account_type,
      institution: acc.institution,
      holder_name: acc.holder_name,
      portal_url: acc.portal_url,
      family_member_id: acc.family_member_id ?? null,
      secret: {
        ...emptySecretPayload(),
        ...secret,
        nominees: secret.nominees.map((n) => ({ ...n })),
      },
    });
    setSheetOpen(true);
  };

  const updateSecret = <K extends keyof AccountSecretPayload>(
    field: K,
    value: AccountSecretPayload[K]
  ) => {
    setForm((prev) => ({
      ...prev,
      secret: { ...prev.secret, [field]: value },
    }));
  };

  const addNomineeRow = () => {
    setForm((prev) => {
      const existingTotal = prev.secret.nominees.reduce((s, n) => s + (Number(n.share_pct) || 0), 0);
      const remaining = Math.max(0, 100 - existingTotal);
      const entry: NomineeEntry = {
        name: "",
        relation: "Spouse",
        share_pct: prev.secret.nominees.length === 0 ? 100 : remaining,
        contact: "",
        dob: "",
        guardian_name: "",
      };
      return {
        ...prev,
        secret: { ...prev.secret, nominees: [...prev.secret.nominees, entry] },
      };
    });
  };

  const updateNomineeRow = (index: number, patch: Partial<NomineeEntry>) => {
    setForm((prev) => ({
      ...prev,
      secret: {
        ...prev.secret,
        nominees: prev.secret.nominees.map((row, idx) =>
          idx === index ? { ...row, ...patch } : row
        ),
      },
    }));
  };

  const removeNomineeRow = (index: number) => {
    setForm((prev) => ({
      ...prev,
      secret: {
        ...prev.secret,
        nominees: prev.secret.nominees.filter((_, idx) => idx !== index),
      },
    }));
  };

  const handleQueueFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const valid: PendingFile[] = [];
    for (const file of Array.from(fileList)) {
      if (file.size > MAX_DOC_BYTES) {
        toast.error(`"${file.name}" exceeds the 5 MB encrypted upload limit.`);
        continue;
      }
      valid.push({ id: `${file.name}-${Date.now()}-${Math.random()}`, file });
    }
    if (valid.length > 0) {
      setPendingFiles((prev) => [...prev, ...valid]);
    }
  };

  const uploadEncryptedFile = async (accountId: number, file: File) => {
    if (!vaultKey) throw new Error("Vault is locked.");
    const buffer = await file.arrayBuffer();
    const { ciphertext, iv } = await encryptBytes(vaultKey, new Uint8Array(buffer));
    return api.uploadAccountDocument(accountId, {
      filename: file.name,
      mime_type: file.type || "application/octet-stream",
      file_size_bytes: file.size,
      encrypted_data: ciphertext,
      data_iv: iv,
      encryption_version: VAULT_ENCRYPTION_VERSION,
    });
  };

  const handleUploadImmediateDoc = async (fileList: FileList | null) => {
    if (!editingAccount || !fileList || fileList.length === 0) return;
    setUploadingDoc(true);
    try {
      for (const file of Array.from(fileList)) {
        if (file.size > MAX_DOC_BYTES) {
          toast.error(`"${file.name}" exceeds the 5 MB encrypted upload limit.`);
          continue;
        }
        await uploadEncryptedFile(editingAccount.id, file);
      }
      const rows = await refreshAccounts();
      const updated = rows.find((r) => r.id === editingAccount.id);
      if (updated) setEditingAccount(updated);
      toast.success("Encrypted document attached");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Document upload failed");
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDownloadDoc = async (doc: AccountDocumentMeta) => {
    if (!vaultKey) {
      toast.error("Unlock vault to decrypt documents.");
      return;
    }
    setDownloadingDocId(doc.id);
    try {
      const payload = await api.downloadAccountDocument(doc.account_id, doc.id);
      const plainBytes = await decryptBytes(vaultKey, payload.encrypted_data, payload.data_iv);
      const blob = new Blob([plainBytes as BlobPart], { type: payload.mime_type });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = payload.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Decrypted "${payload.filename}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to decrypt document");
    } finally {
      setDownloadingDocId(null);
    }
  };

  const handleDeleteDoc = async (doc: AccountDocumentMeta) => {
    try {
      await api.deleteAccountDocument(doc.account_id, doc.id);
      const rows = await refreshAccounts();
      if (editingAccount && editingAccount.id === doc.account_id) {
        const updated = rows.find((r) => r.id === doc.account_id);
        if (updated) setEditingAccount(updated);
      }
      toast.success("Document removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete document");
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultKey) {
      toast.error("Vault is locked.");
      return;
    }
    if (!form.label.trim()) {
      toast.error("Enter a display name for this account.");
      return;
    }
    const cleanedNominees = form.secret.nominees
      .map((n) => ({
        ...n,
        name: n.name.trim(),
        contact: n.contact?.trim() ?? "",
        dob: n.dob?.trim() ?? "",
        guardian_name: n.guardian_name?.trim() ?? "",
        share_pct: Number(n.share_pct) || 0,
      }))
      .filter((n) => n.name.length > 0);

    const shareTotal = cleanedNominees.reduce((s, n) => s + n.share_pct, 0);
    if (cleanedNominees.length > 0 && Math.abs(shareTotal - 100) > 0.01) {
      toast.error(`Nominee shares currently add up to ${shareTotal}%. Adjust to total 100%.`);
      return;
    }

    const secretToEncrypt: AccountSecretPayload = {
      account_number: form.secret.account_number.trim(),
      ifsc_or_dp_id: form.secret.ifsc_or_dp_id.trim(),
      branch_or_code: form.secret.branch_or_code.trim(),
      username: form.secret.username.trim(),
      password: form.secret.password,
      secondary_secret: form.secret.secondary_secret,
      nominees: cleanedNominees,
      notes: form.secret.notes.trim(),
    };

    const hasCredentials = Boolean(secretToEncrypt.username || secretToEncrypt.password);
    const hasNominee = cleanedNominees.length > 0;
    const maskedNumber = maskAccountNumber(secretToEncrypt.account_number);

    setSaving(true);
    try {
      const { ciphertext, iv } = await encryptJson(vaultKey, secretToEncrypt);
      let saved: AccountRecord;
      if (editingAccount) {
        saved = await api.updateAccount(editingAccount.id, {
          label: form.label.trim(),
          account_type: form.account_type,
          institution: form.institution.trim(),
          holder_name: form.holder_name.trim(),
          masked_number: maskedNumber,
          portal_url: form.portal_url.trim(),
          encrypted_payload: ciphertext,
          payload_iv: iv,
          encryption_version: VAULT_ENCRYPTION_VERSION,
          has_credentials: hasCredentials,
          has_nominee: hasNominee,
          family_member_id: form.family_member_id,
        });
      } else {
        saved = await api.createAccount({
          label: form.label.trim(),
          account_type: form.account_type,
          institution: form.institution.trim(),
          holder_name: form.holder_name.trim(),
          masked_number: maskedNumber,
          portal_url: form.portal_url.trim(),
          encrypted_payload: ciphertext,
          payload_iv: iv,
          encryption_version: VAULT_ENCRYPTION_VERSION,
          has_credentials: hasCredentials,
          has_nominee: hasNominee,
          family_member_id: form.family_member_id,
        });
      }

      if (pendingFiles.length > 0) {
        for (const pf of pendingFiles) {
          await uploadEncryptedFile(saved.id, pf.file);
        }
      }

      await refreshAccounts();
      await loadVaultStatus();
      setSheetOpen(false);
      setPendingFiles([]);
      toast.success(
        editingAccount
          ? `"${saved.label}" updated & re-encrypted`
          : `"${saved.label}" saved securely in your vault`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save account");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (acc: AccountRecord) => {
    const linkNote =
      acc.linked_total_count > 0
        ? ` Its ${acc.linked_total_count} linked asset/loan record(s) will remain intact (unlinked).`
        : "";
    if (!window.confirm(`Delete "${acc.label}" and its attached encrypted documents?${linkNote}`)) {
      return;
    }
    try {
      await api.deleteAccount(acc.id);
      await refreshAccounts();
      await loadVaultStatus();
      toast.success(`Deleted "${acc.label}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete account");
    }
  };

  const handleRotatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultKey) return;
    if (newMaster.length < 8) {
      toast.error("New master password must be at least 8 characters.");
      return;
    }
    if (newMaster !== newMasterConfirm) {
      toast.error("New master passwords do not match.");
      return;
    }
    setRotating(true);
    try {
      const salt = generateSaltBase64(16);
      const nextKey = await deriveVaultKey(newMaster, salt, DEFAULT_KDF_ITERATIONS);
      const { verifier, iv: verifierIv } = await createVaultVerifier(nextKey);

      const reAccounts = [];
      const reDocs = [];
      for (const acc of accounts) {
        const plain = decryptedMap[acc.id] ?? emptySecretPayload();
        const enc = await encryptJson(nextKey, plain);
        reAccounts.push({
          id: acc.id,
          encrypted_payload: enc.ciphertext,
          payload_iv: enc.iv,
          encryption_version: VAULT_ENCRYPTION_VERSION,
        });
        for (const doc of acc.documents) {
          const docPayload = await api.downloadAccountDocument(acc.id, doc.id);
          const rawBytes = await decryptBytes(vaultKey, docPayload.encrypted_data, docPayload.data_iv);
          const reEncDoc = await encryptBytes(nextKey, rawBytes);
          reDocs.push({
            id: doc.id,
            account_id: acc.id,
            encrypted_data: reEncDoc.ciphertext,
            data_iv: reEncDoc.iv,
            encryption_version: VAULT_ENCRYPTION_VERSION,
          });
        }
      }

      const updatedStatus = await api.rotateVault({
        vault_salt: salt,
        vault_verifier: verifier,
        vault_verifier_iv: verifierIv,
        vault_kdf_iterations: DEFAULT_KDF_ITERATIONS,
        accounts: reAccounts,
        documents: reDocs,
      });

      setStatus(updatedStatus);
      setVaultKey(nextKey);
      setNewMaster("");
      setNewMasterConfirm("");
      setRotateOpen(false);
      await refreshAccounts(nextKey);
      toast.success("Master password rotated and all accounts & documents re-encrypted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to change master password");
    } finally {
      setRotating(false);
    }
  };

  const filteredAccounts = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (typeFilter !== "All" && acc.account_type !== typeFilter) return false;
      if (!q) return true;
      const secret = decryptedMap[acc.id];
      const nomineeText = (secret?.nominees ?? []).map((n) => n.name).join(" ");
      const hay = [
        acc.label,
        acc.account_type,
        acc.institution,
        acc.holder_name,
        acc.masked_number,
        secret?.username ?? "",
        secret?.account_number ?? "",
        nomineeText,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [accounts, typeFilter, search, decryptedMap]);

  const countsByType = React.useMemo(() => {
    const map = new Map<string, number>();
    map.set("All", accounts.length);
    for (const acc of accounts) {
      map.set(acc.account_type, (map.get(acc.account_type) ?? 0) + 1);
    }
    return map;
  }, [accounts]);

  const missingNomineeCount = React.useMemo(
    () => accounts.filter((a) => !a.has_nominee).length,
    [accounts]
  );

  const typeLabels = getAccountTypeLabels(form.account_type);
  const nomineeShareTotal = form.secret.nominees.reduce((s, n) => s + (Number(n.share_pct) || 0), 0);

  if (loadingStatus) {
    return (
      <Card className="shadow-xs">
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          Checking encrypted vault status...
        </CardContent>
      </Card>
    );
  }

  // State 1: Vault not initialized yet
  if (!status?.initialized) {
    return (
      <Card className="border-primary/20 shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-5 text-primary" />
            Set Up Encrypted Accounts Vault
          </CardTitle>
          <CardDescription>
            Store Demat, Saving, Current, PPF, LIC Policy numbers, Pension/PRAN numbers, nominees,
            login credentials, and attached policy PDFs with Bitwarden-style AES-256-GCM encryption.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-amber-600/30 bg-amber-50/60 p-3.5 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            <strong>Zero-knowledge encryption:</strong> Your vault master password derives the
            encryption key locally in your browser (PBKDF2-SHA256 + AES-256-GCM). It is never sent
            to or stored on the server. Keep it safe—a forgotten master password cannot be reset.
          </div>
          <form onSubmit={handleSetupVault} className="max-w-md space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="vault-new-master">Vault Master Password</Label>
              <div className="relative">
                <Input
                  id="vault-new-master"
                  type={showMaster ? "text" : "password"}
                  minLength={8}
                  required
                  placeholder="Create a strong master password (min 8 chars)"
                  value={masterInput}
                  onChange={(e) => setMasterInput(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowMaster((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Toggle master password visibility"
                >
                  {showMaster ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vault-confirm-master">Confirm Master Password</Label>
              <Input
                id="vault-confirm-master"
                type={showMaster ? "text" : "password"}
                minLength={8}
                required
                placeholder="Re-enter master password"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={authBusy}>
              <KeyRound className="size-4" />
              {authBusy ? "Creating Encrypted Vault..." : "Initialize & Unlock Vault"}
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  // State 2: Vault initialized but locked
  if (!vaultKey) {
    return (
      <Card className="border-primary/20 shadow-xs">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="size-5 text-primary" />
                Encrypted Accounts Vault is Locked
              </CardTitle>
              <CardDescription>
                Enter your vault master password to decrypt account numbers, usernames, passwords,
                nominees, and attached documents.
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono text-xs">
              {status.account_count} {status.account_count === 1 ? "account" : "accounts"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUnlockVault} className="max-w-md space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="vault-unlock-master">Master Password</Label>
              <div className="relative">
                <Input
                  id="vault-unlock-master"
                  type={showMaster ? "text" : "password"}
                  required
                  placeholder="Enter your vault master password"
                  value={masterInput}
                  onChange={(e) => setMasterInput(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowMaster((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Toggle master password visibility"
                >
                  {showMaster ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" disabled={authBusy}>
              <Unlock className="size-4" />
              {authBusy ? "Decrypting..." : "Unlock Vault"}
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  // State 3: Unlocked vault workspace
  return (
    <div className="space-y-4">
      <Card className="border-primary/20 shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Unlock className="size-4 text-emerald-600" />
                Encrypted Accounts &amp; Credentials Vault
              </CardTitle>
              <CardDescription>
                Manage Demat, Saving, Current, PPF, LIC Policies, Pension/PRAN, nominees, logins,
                and encrypted documents. Link any asset or loan to these accounts.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRotateOpen(true)}
              >
                <KeyRound className="size-3.5" />
                Change Password
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => lockVault("Vault locked.")}
              >
                <Lock className="size-3.5" />
                Lock
              </Button>
              <Button type="button" size="sm" onClick={() => openAddSheet()}>
                <Plus className="size-4" />
                Add Account
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Quick stats */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="secondary" className="gap-1.5 font-normal">
              <ShieldCheck className="size-3.5 text-emerald-600" />
              AES-256-GCM Encrypted
            </Badge>
            <Badge variant="outline" className="font-mono font-normal">
              {accounts.length} {accounts.length === 1 ? "Account" : "Accounts"}
            </Badge>
            {accounts.length > 0 && missingNomineeCount > 0 && (
              <Badge
                variant="outline"
                className="border-amber-600/40 bg-amber-50/70 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
              >
                {missingNomineeCount} missing nominee
              </Badge>
            )}
          </div>

          {/* Search & type filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by label, institution, username, number, or nominee..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["All", ...ACCOUNT_TYPES] as const).map((t) => {
              const count = countsByType.get(t) ?? 0;
              if (t !== "All" && count === 0) return null;
              const active = typeFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-accent"
                  }`}
                >
                  {t} <span className="ml-1 font-mono opacity-75">{count}</span>
                </button>
              );
            })}
          </div>

          {loadingAccounts ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Decrypting accounts...
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {accounts.length === 0 ? "No accounts saved yet" : "No matching accounts"}
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                  Add your Demat, Saving, Current, PPF, LIC Policy (with PDF docs), Pension/PRAN,
                  and nominee details. You can then link every asset and loan to its account.
                </p>
              </div>
              {accounts.length === 0 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {(["Demat", "Saving", "PPF", "LIC Policy", "NPS / Pension"] as AccountType[]).map(
                    (preset) => (
                      <Button
                        key={preset}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openAddSheet(preset)}
                      >
                        <Plus className="size-3.5" />
                        {preset}
                      </Button>
                    )
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAccounts.map((acc) => {
                const Icon = getAccountTypeIcon(acc.account_type);
                const secret = decryptedMap[acc.id] ?? emptySecretPayload();
                const isRevealed = revealedIds.has(acc.id);
                const portalHref = normalizeUrl(acc.portal_url);

                return (
                  <div
                    key={acc.id}
                    className="rounded-xl border bg-card p-4 transition-colors hover:border-primary/30"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                          <Icon className="size-5" />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-foreground">{acc.label}</p>
                            <Badge variant="outline" className="text-[10px]">
                              {acc.account_type}
                            </Badge>
                            {acc.has_nominee ? (
                              <Badge
                                variant="outline"
                                className="gap-1 border-emerald-600/30 bg-emerald-50/70 text-[10px] text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                              >
                                <UserCheck className="size-3" />
                                Nominee Set
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="border-amber-600/30 bg-amber-50/70 text-[10px] text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                              >
                                No Nominee
                              </Badge>
                            )}
                            {acc.linked_total_count > 0 && (
                              <Badge variant="secondary" className="gap-1 text-[10px]">
                                <Link2 className="size-3" />
                                {acc.linked_total_count} linked
                              </Badge>
                            )}
                            {acc.documents.length > 0 && (
                              <Badge variant="secondary" className="gap-1 text-[10px]">
                                <FileText className="size-3" />
                                {acc.documents.length}{" "}
                                {acc.documents.length === 1 ? "doc" : "docs"}
                              </Badge>
                            )}
                            <FamilyMemberBadge member={acc.family_member} />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {[acc.institution, acc.holder_name, acc.masked_number]
                              .filter(Boolean)
                              .join(" · ") || "No metadata"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {portalHref && (
                          <Button asChild type="button" variant="ghost" size="icon" title="Open portal">
                            <a href={portalHref} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="size-4 text-muted-foreground" />
                            </a>
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditSheet(acc)}
                          aria-label={`Edit ${acc.label}`}
                        >
                          <Pencil className="size-4 text-muted-foreground" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteAccount(acc)}
                          aria-label={`Delete ${acc.label}`}
                        >
                          <Trash2 className="size-4 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>

                    {/* Bitwarden-style decrypted quick-copy strip */}
                    <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border bg-muted/25 p-3 text-xs sm:grid-cols-3">
                      <div className="flex items-center justify-between gap-2 rounded-md bg-card px-2.5 py-1.5">
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            {getAccountTypeLabels(acc.account_type).numberLabel}
                          </p>
                          <p className="truncate font-mono font-medium">
                            {secret.account_number
                              ? isRevealed
                                ? secret.account_number
                                : acc.masked_number || "••••••••"
                              : "—"}
                          </p>
                        </div>
                        {secret.account_number && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0"
                            onClick={() =>
                              handleCopy("Account number", secret.account_number, `num-${acc.id}`)
                            }
                            aria-label="Copy account number"
                          >
                            {copiedKey === `num-${acc.id}` ? (
                              <Check className="size-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </Button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-md bg-card px-2.5 py-1.5">
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            Username / Login ID
                          </p>
                          <p className="truncate font-mono font-medium">
                            {secret.username || "—"}
                          </p>
                        </div>
                        {secret.username && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0"
                            onClick={() =>
                              handleCopy("Username", secret.username, `user-${acc.id}`)
                            }
                            aria-label="Copy username"
                          >
                            {copiedKey === `user-${acc.id}` ? (
                              <Check className="size-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </Button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-md bg-card px-2.5 py-1.5">
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            Password
                          </p>
                          <p className="truncate font-mono font-medium">
                            {secret.password
                              ? isRevealed
                                ? secret.password
                                : "••••••••••••"
                              : "—"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center">
                          {(secret.password || secret.account_number) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              onClick={() => toggleReveal(acc.id)}
                              aria-label={isRevealed ? "Hide secrets" : "Reveal secrets"}
                            >
                              {isRevealed ? (
                                <EyeOff className="size-3.5" />
                              ) : (
                                <Eye className="size-3.5" />
                              )}
                            </Button>
                          )}
                          {secret.password && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              onClick={() =>
                                handleCopy("Password", secret.password, `pw-${acc.id}`)
                              }
                              aria-label="Copy password"
                            >
                              {copiedKey === `pw-${acc.id}` ? (
                                <Check className="size-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="size-3.5" />
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Nominee summary + docs strip */}
                    {(secret.nominees.length > 0 || acc.documents.length > 0) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                        {secret.nominees.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                            <Users className="size-3.5 shrink-0" />
                            <span className="font-medium text-foreground">Nominee:</span>
                            {secret.nominees.map((n, idx) => (
                              <span key={`${acc.id}-nom-${idx}`}>
                                {n.name} ({n.relation}, {n.share_pct}%)
                                {idx < secret.nominees.length - 1 ? "," : ""}
                              </span>
                            ))}
                          </div>
                        )}
                        {acc.documents.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {acc.documents.map((doc) => (
                              <button
                                key={doc.id}
                                type="button"
                                onClick={() => handleDownloadDoc(doc)}
                                disabled={downloadingDocId === doc.id}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border bg-background px-2 py-0.5 text-[11px] font-medium hover:bg-accent"
                                title={`Decrypt and download ${doc.filename}`}
                              >
                                <Download className="size-3" />
                                <span className="max-w-[160px] truncate">{doc.filename}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Account Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-6 sm:max-w-xl">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>
              {editingAccount ? `Edit ${editingAccount.label}` : "Add Encrypted Account"}
            </SheetTitle>
            <SheetDescription>
              Numbers, login credentials, nominees, notes, and attached documents are encrypted with
              AES-256-GCM before leaving your browser.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSaveAccount} className="space-y-4">
            {/* Metadata */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="acc-type">Account Type</Label>
                <select
                  id="acc-type"
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                  value={form.account_type}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, account_type: e.target.value as AccountType }))
                  }
                >
                  {ACCOUNT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="acc-label">Account Display Name</Label>
                <Input
                  id="acc-label"
                  required
                  placeholder={`e.g., Primary ${form.account_type}`}
                  value={form.label}
                  onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="acc-institution">Bank / Broker / Insurer</Label>
                <Input
                  id="acc-institution"
                  placeholder={typeLabels.institutionPlaceholder}
                  value={form.institution}
                  onChange={(e) => setForm((prev) => ({ ...prev, institution: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="acc-holder">Account Holder Name</Label>
                <Input
                  id="acc-holder"
                  placeholder="e.g., Rohan Mehta"
                  value={form.holder_name}
                  onChange={(e) => setForm((prev) => ({ ...prev, holder_name: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="acc-portal">Portal Login URL (optional)</Label>
              <Input
                id="acc-portal"
                placeholder="https://kite.zerodha.com"
                value={form.portal_url}
                onChange={(e) => setForm((prev) => ({ ...prev, portal_url: e.target.value }))}
              />
            </div>

            <FamilyMemberSelect
              id="acc-family-member"
              value={form.family_member_id}
              onChange={(memberId, member) =>
                setForm((prev) => ({
                  ...prev,
                  family_member_id: memberId,
                  holder_name:
                    !prev.holder_name.trim() && member ? member.full_name : prev.holder_name,
                }))
              }
              helperText="Assign this linked account to a family member or keep it under Self."
            />

            {/* Encrypted Account Identifiers */}
            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Lock className="size-3.5 text-primary" />
                Encrypted Account Identifiers
              </p>
              <div className="space-y-1">
                <Label htmlFor="acc-number">{typeLabels.numberLabel}</Label>
                <Input
                  id="acc-number"
                  className="font-mono"
                  placeholder={typeLabels.numberPlaceholder}
                  value={form.secret.account_number}
                  onChange={(e) => updateSecret("account_number", e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">
                  Only the last 4 characters ({maskAccountNumber(form.secret.account_number) || "none"})
                  are shown unencrypted for linking dropdowns.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="acc-extra-code">{typeLabels.extraCodeLabel}</Label>
                  <Input
                    id="acc-extra-code"
                    className="font-mono"
                    placeholder={typeLabels.extraCodePlaceholder}
                    value={form.secret.ifsc_or_dp_id}
                    onChange={(e) => updateSecret("ifsc_or_dp_id", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="acc-branch">{typeLabels.branchLabel}</Label>
                  <Input
                    id="acc-branch"
                    placeholder={typeLabels.branchPlaceholder}
                    value={form.secret.branch_or_code}
                    onChange={(e) => updateSecret("branch_or_code", e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Bitwarden-style Login Credentials */}
            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <KeyRound className="size-3.5 text-primary" />
                Login Credentials (Encrypted)
              </p>
              <div className="space-y-1">
                <Label htmlFor="acc-username">Username / Email / Customer ID</Label>
                <Input
                  id="acc-username"
                  autoComplete="off"
                  className="font-mono"
                  placeholder="Login ID"
                  value={form.secret.username}
                  onChange={(e) => updateSecret("username", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="acc-password">Password</Label>
                  <button
                    type="button"
                    onClick={() => {
                      updateSecret("password", generateStrongPassword(20));
                      setShowFormPassword(true);
                      toast.success("Generated strong 20-character password");
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <RefreshCw className="size-3" />
                    Generate strong password
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="acc-password"
                    type={showFormPassword ? "text" : "password"}
                    autoComplete="new-password"
                    className="pr-10 font-mono"
                    placeholder="Login password"
                    value={form.secret.password}
                    onChange={(e) => updateSecret("password", e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label="Toggle password visibility"
                  >
                    {showFormPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="acc-secondary">MPIN / TPIN / Transaction Password (optional)</Label>
                <div className="relative">
                  <Input
                    id="acc-secondary"
                    type={showFormSecondary ? "text" : "password"}
                    autoComplete="new-password"
                    className="pr-10 font-mono"
                    placeholder="e.g., TPIN, 2FA backup code, or tx password"
                    value={form.secret.secondary_secret}
                    onChange={(e) => updateSecret("secondary_secret", e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormSecondary((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label="Toggle secondary secret visibility"
                  >
                    {showFormSecondary ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Nominee(s) Section */}
            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Users className="size-3.5 text-primary" />
                    Nominee Details (Encrypted)
                  </p>
                  {form.secret.nominees.length > 0 && (
                    <p
                      className={`mt-0.5 text-[11px] font-medium ${
                        Math.abs(nomineeShareTotal - 100) < 0.01
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      Total share allocated: {nomineeShareTotal}%
                    </p>
                  )}
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addNomineeRow}>
                  <Plus className="size-3.5" />
                  Add Nominee
                </Button>
              </div>

              {form.secret.nominees.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No nominee added yet. Record nominee name, relationship, share %, contact, DOB,
                  and guardian (if minor).
                </p>
              ) : (
                <div className="space-y-3">
                  {form.secret.nominees.map((nom, idx) => (
                    <div key={`nom-${idx}`} className="space-y-2 rounded-lg border bg-card p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">Nominee #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => removeNomineeRow(idx)}
                          aria-label={`Remove nominee ${idx + 1}`}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div className="space-y-1 sm:col-span-2">
                          <Label className="text-[11px]">Full Name</Label>
                          <Input
                            placeholder="Nominee full name"
                            value={nom.name}
                            onChange={(e) => updateNomineeRow(idx, { name: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">Share (%)</Label>
                          <Input
                            type="number"
                            min={1}
                            max={100}
                            className="font-mono"
                            value={nom.share_pct}
                            onChange={(e) =>
                              updateNomineeRow(idx, { share_pct: Number(e.target.value) })
                            }
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div className="space-y-1">
                          <Label className="text-[11px]">Relationship</Label>
                          <select
                            className="flex h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                            value={nom.relation}
                            onChange={(e) =>
                              updateNomineeRow(idx, {
                                relation: e.target.value as NomineeRelation,
                              })
                            }
                          >
                            {NOMINEE_RELATIONS.map((rel) => (
                              <option key={rel} value={rel}>
                                {rel}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">Contact (optional)</Label>
                          <Input
                            placeholder="+91 ..."
                            value={nom.contact ?? ""}
                            onChange={(e) => updateNomineeRow(idx, { contact: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">DOB (optional)</Label>
                          <Input
                            type="date"
                            value={nom.dob ?? ""}
                            onChange={(e) => updateNomineeRow(idx, { dob: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Guardian Name (if minor, optional)</Label>
                        <Input
                          placeholder="Guardian full name"
                          value={nom.guardian_name ?? ""}
                          onChange={(e) =>
                            updateNomineeRow(idx, { guardian_name: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Encrypted Document Attachments */}
            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <FileText className="size-3.5 text-primary" />
                  Attached Documents (Encrypted, max 5 MB)
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-card px-2.5 py-1 text-xs font-medium hover:bg-accent">
                  <Upload className="size-3.5" />
                  <span>{uploadingDoc ? "Encrypting..." : "Attach File"}</span>
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    disabled={uploadingDoc}
                    onChange={(e) => {
                      if (editingAccount) {
                        void handleUploadImmediateDoc(e.target.files);
                      } else {
                        handleQueueFiles(e.target.files);
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Ideal for LIC policy PDFs, PPF passbooks, demat CMR copies, NPS PRAN cards, or loan
                sanction letters. Encrypted in-browser before upload.
              </p>

              {editingAccount && editingAccount.documents.length > 0 && (
                <div className="space-y-1.5">
                  {editingAccount.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-2 rounded-md border bg-card px-2.5 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{doc.filename}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatBytes(doc.file_size_bytes)} · Encrypted
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => handleDownloadDoc(doc)}
                          disabled={downloadingDocId === doc.id}
                          aria-label={`Download ${doc.filename}`}
                        >
                          <Download className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => handleDeleteDoc(doc)}
                          aria-label={`Delete ${doc.filename}`}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!editingAccount && pendingFiles.length > 0 && (
                <div className="space-y-1.5">
                  {pendingFiles.map((pf) => (
                    <div
                      key={pf.id}
                      className="flex items-center justify-between gap-2 rounded-md border bg-card px-2.5 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{pf.file.name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatBytes(pf.file.size)} · Will encrypt on save
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        onClick={() =>
                          setPendingFiles((prev) => prev.filter((item) => item.id !== pf.id))
                        }
                      >
                        <Trash2 className="size-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="acc-notes">Secure Notes (encrypted)</Label>
              <Textarea
                id="acc-notes"
                rows={3}
                placeholder="Maturity date, premium due dates, security questions, RM contact, etc."
                value={form.secret.notes}
                onChange={(e) => updateSecret("notes", e.target.value)}
              />
            </div>

            <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                <Lock className="size-3.5" />
                {saving
                  ? "Encrypting & Saving..."
                  : editingAccount
                    ? "Save Encrypted Changes"
                    : "Encrypt & Save Account"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Rotate Master Password Dialog */}
      <Dialog open={rotateOpen} onOpenChange={setRotateOpen}>
        <DialogHeader>
          <DialogTitle>Change Vault Master Password</DialogTitle>
          <DialogDescription>
            All {accounts.length} account(s) and their attached documents will be decrypted in
            memory and re-encrypted under the new password atomically.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleRotatePassword} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="rotate-new">New Master Password</Label>
            <Input
              id="rotate-new"
              type="password"
              minLength={8}
              required
              value={newMaster}
              onChange={(e) => setNewMaster(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rotate-confirm">Confirm New Master Password</Label>
            <Input
              id="rotate-confirm"
              type="password"
              minLength={8}
              required
              value={newMasterConfirm}
              onChange={(e) => setNewMasterConfirm(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setRotateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={rotating}>
              {rotating ? "Re-encrypting..." : "Update Master Password"}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
