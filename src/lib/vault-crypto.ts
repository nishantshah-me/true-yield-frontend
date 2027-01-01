/**
 * Client-side zero-knowledge encryption helpers using the browser Web Crypto API.
 * Mirrors Bitwarden's model: PBKDF2-SHA256 key derivation + AES-256-GCM authenticated encryption.
 * Plaintext secrets, nominee details, and attached documents never leave the browser unencrypted.
 */

export const VAULT_ENCRYPTION_VERSION = "aes-gcm-v1";
export const DEFAULT_KDF_ITERATIONS = 210_000;
const VERIFIER_PLAINTEXT = "TRUEYIELD_VAULT_OK_V1";

export type NomineeRelation = "Spouse" | "Child" | "Parent" | "Sibling" | "Other";

export interface NomineeEntry {
  name: string;
  relation: NomineeRelation;
  share_pct: number;
  contact?: string;
  dob?: string;
  guardian_name?: string;
}

export interface AccountSecretPayload {
  account_number: string;
  ifsc_or_dp_id: string;
  branch_or_code: string;
  username: string;
  password: string;
  secondary_secret: string; // MPIN / TPIN / Transaction Password / CVV hint
  nominees: NomineeEntry[];
  notes: string;
}

function getSubtle(): SubtleCrypto {
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    throw new Error("Web Crypto API is unavailable in this browser context (requires HTTPS or localhost).");
  }
  return window.crypto.subtle;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateSaltBase64(byteLength = 16): string {
  const salt = new Uint8Array(byteLength);
  window.crypto.getRandomValues(salt);
  return bytesToBase64(salt);
}

export async function deriveVaultKey(
  masterPassword: string,
  saltBase64: string,
  iterations = DEFAULT_KDF_ITERATIONS
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const encoder = new TextEncoder();
  const passwordKey = await subtle.importKey(
    "raw",
    encoder.encode(masterPassword),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  const saltBytes = base64ToBytes(saltBase64);
  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    passwordKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptBytes(
  key: CryptoKey,
  plaintext: Uint8Array
): Promise<{ ciphertext: string; iv: string }> {
  const subtle = getSubtle();
  const iv = new Uint8Array(12);
  window.crypto.getRandomValues(iv);
  const encrypted = await subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    plaintext as BufferSource
  );
  return {
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    iv: bytesToBase64(iv),
  };
}

export async function decryptBytes(
  key: CryptoKey,
  ciphertextBase64: string,
  ivBase64: string
): Promise<Uint8Array> {
  const subtle = getSubtle();
  const cipherBytes = base64ToBytes(ciphertextBase64);
  const ivBytes = base64ToBytes(ivBase64);
  const decrypted = await subtle.decrypt(
    { name: "AES-GCM", iv: ivBytes as BufferSource },
    key,
    cipherBytes as BufferSource
  );
  return new Uint8Array(decrypted);
}

export async function encryptJson<T>(
  key: CryptoKey,
  payload: T
): Promise<{ ciphertext: string; iv: string }> {
  const encoder = new TextEncoder();
  return encryptBytes(key, encoder.encode(JSON.stringify(payload)));
}

export async function decryptJson<T>(
  key: CryptoKey,
  ciphertextBase64: string,
  ivBase64: string
): Promise<T> {
  const decrypted = await decryptBytes(key, ciphertextBase64, ivBase64);
  const decoder = new TextDecoder();
  return JSON.parse(decoder.decode(decrypted)) as T;
}

export async function createVaultVerifier(
  key: CryptoKey
): Promise<{ verifier: string; iv: string }> {
  const encoder = new TextEncoder();
  const { ciphertext, iv } = await encryptBytes(key, encoder.encode(VERIFIER_PLAINTEXT));
  return { verifier: ciphertext, iv };
}

export async function verifyVaultKey(
  key: CryptoKey,
  verifierBase64: string,
  ivBase64: string
): Promise<boolean> {
  try {
    const decrypted = await decryptBytes(key, verifierBase64, ivBase64);
    const decoder = new TextDecoder();
    return decoder.decode(decrypted) === VERIFIER_PLAINTEXT;
  } catch {
    return false;
  }
}

export function maskAccountNumber(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, "");
  if (!cleaned) return "";
  if (cleaned.length <= 4) return `••••${cleaned}`;
  return `••••${cleaned.slice(-4)}`;
}

export function generateStrongPassword(length = 20): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%^&*-_=+";
  const all = upper + lower + digits + symbols;
  const pick = (pool: string) => {
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    return pool[buf[0] % pool.length];
  };
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }
  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function emptySecretPayload(): AccountSecretPayload {
  return {
    account_number: "",
    ifsc_or_dp_id: "",
    branch_or_code: "",
    username: "",
    password: "",
    secondary_secret: "",
    nominees: [],
    notes: "",
  };
}
