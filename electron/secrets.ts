import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type AllowedSecretKey = 'bridgeToken' | 'freeLlmApiKey';

export interface SafeStorageLike {
  isEncryptionAvailable: () => boolean;
  encryptString: (plainText: string) => Buffer;
  decryptString: (encrypted: Buffer) => string;
  getSelectedStorageBackend?: () => string;
}

export interface LegacyTokenMigrationResult {
  migrated: boolean;
  alreadyEncrypted?: boolean;
  alreadyClean?: boolean;
  verified?: boolean;
  legacyRemoved?: boolean;
  error?: string;
}

const ALLOWED_KEYS = new Set<string>(['bridgeToken', 'freeLlmApiKey']);

export function isAllowedSecretKey(key: string): key is AllowedSecretKey {
  return ALLOWED_KEYS.has(key);
}

/**
 * OS-encrypted secret store backed by Electron safeStorage.
 * Refuses to fall back to plaintext disk storage when OS encryption is unavailable.
 */
export class DesktopSecretStore {
  private readonly filePath: string;
  private readonly safeStorage: SafeStorageLike;

  constructor(userDataDir: string, safeStorage: SafeStorageLike) {
    this.filePath = path.join(userDataDir, 'secrets.enc.json');
    this.safeStorage = safeStorage;
  }

  getFilePath(): string {
    return this.filePath;
  }

  async isAvailableAsync(): Promise<boolean> {
    try {
      return Boolean(this.safeStorage && this.safeStorage.isEncryptionAvailable());
    } catch {
      return false;
    }
  }

  isAvailable(): boolean {
    try {
      return Boolean(this.safeStorage && this.safeStorage.isEncryptionAvailable());
    } catch {
      return false;
    }
  }

  getStorageBackend(): string | null {
    try {
      if (typeof this.safeStorage?.getSelectedStorageBackend === 'function') {
        return this.safeStorage.getSelectedStorageBackend() || null;
      }
    } catch {
      // ignore
    }
    return this.isAvailable() ? 'os-safe-storage' : null;
  }

  private async readMap(): Promise<Record<string, string>> {
    try {
      if (!fs.existsSync(this.filePath)) return {};
      const raw = await fs.promises.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      return parsed as Record<string, string>;
    } catch {
      return {};
    }
  }

  private async writeMap(map: Record<string, string>): Promise<void> {
    await fs.promises.mkdir(path.dirname(this.filePath), { recursive: true });
    const tmpPath = `${this.filePath}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
    await fs.promises.writeFile(tmpPath, JSON.stringify(map, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
    await fs.promises.rename(tmpPath, this.filePath);
    try {
      await fs.promises.chmod(this.filePath, 0o600);
    } catch {
      // Ignore chmod on Windows
    }
  }

  async get(key: string): Promise<string | null> {
    if (!isAllowedSecretKey(key)) return null;
    if (!(await this.isAvailableAsync())) return null;
    const map = await this.readMap();
    const encoded = map[key];
    if (typeof encoded !== 'string' || !encoded) return null;
    try {
      return this.safeStorage.decryptString(Buffer.from(encoded, 'base64'));
    } catch {
      return null;
    }
  }

  async set(key: string, value: string): Promise<{ ok: boolean; error?: string }> {
    if (!isAllowedSecretKey(key)) {
      return { ok: false, error: 'Unsupported secret key.' };
    }
    if (!(await this.isAvailableAsync())) {
      return {
        ok: false,
        error: 'Enkripsi OS (safeStorage) tidak tersedia; penyimpanan plaintext ditolak.',
      };
    }
    const trimmed = typeof value === 'string' ? value.trim() : '';
    const map = await this.readMap();
    if (!trimmed) {
      delete map[key];
    } else {
      const encrypted = this.safeStorage.encryptString(trimmed);
      map[key] = encrypted.toString('base64');
    }
    await this.writeMap(map);
    return { ok: true };
  }

  async has(key: string): Promise<boolean> {
    if (!isAllowedSecretKey(key)) return false;
    const val = await this.get(key);
    return Boolean(val && val.length > 0);
  }

  async delete(key: string): Promise<boolean> {
    if (!isAllowedSecretKey(key)) return false;
    const map = await this.readMap();
    if (!(key in map)) return true;
    delete map[key];
    await this.writeMap(map);
    return true;
  }
}

/**
 * Migrates any legacy plaintext `userData/bridge-token` file into Electron safeStorage
 * idempotently. Verifies round-trip decryption before deleting the legacy plaintext file.
 * Never creates plaintext fallbacks if safeStorage is unavailable.
 */
export async function migrateLegacyPlaintextToken(
  userDataDir: string,
  store: DesktopSecretStore
): Promise<LegacyTokenMigrationResult> {
  const legacyPath = path.join(userDataDir, 'bridge-token');
  const legacyExists = fs.existsSync(legacyPath);

  if (!(await store.isAvailableAsync())) {
    if (legacyExists) {
      return {
        migrated: false,
        error:
          'Enkripsi OS (safeStorage) tidak tersedia; token legacy tidak dapat dimigrasikan secara aman dan file plaintext tidak dibuat.',
      };
    }
    return {
      migrated: false,
      error:
        'Enkripsi OS (safeStorage) tidak tersedia; token permanen tidak dapat disimpan secara aman.',
    };
  }

  const existingEncrypted = await store.get('bridgeToken');
  if (!legacyExists) {
    return existingEncrypted
      ? { migrated: false, alreadyEncrypted: true, verified: true }
      : { migrated: false, alreadyClean: true };
  }

  let legacyToken = '';
  try {
    legacyToken = (await fs.promises.readFile(legacyPath, 'utf8')).trim();
  } catch (err) {
    return {
      migrated: false,
      error: err instanceof Error ? err.message : 'Gagal membaca file token legacy.',
    };
  }

  if (legacyToken.length < 16) {
    // Invalid/corrupt legacy token: remove only if encrypted token already exists; otherwise leave error clear
    if (existingEncrypted) {
      try {
        await fs.promises.unlink(legacyPath);
      } catch {
        // ignore
      }
      return { migrated: false, alreadyEncrypted: true, verified: true, legacyRemoved: true };
    }
    return {
      migrated: false,
      error: 'File token legacy tidak valid; menolak menurunkan keamanan penyimpanan.',
    };
  }

  const targetToken = existingEncrypted || legacyToken;
  if (!existingEncrypted) {
    const saveRes = await store.set('bridgeToken', targetToken);
    if (!saveRes.ok) {
      return {
        migrated: false,
        error: saveRes.error || 'Gagal menyimpan token terenkripsi ke safeStorage.',
      };
    }
  }

  // Mandatory round-trip verification before deleting plaintext file
  const verified = await store.get('bridgeToken');
  if (verified !== targetToken) {
    return {
      migrated: false,
      verified: false,
      error: 'Verifikasi dekripsi safeStorage gagal; file legacy dipertahankan tanpa penurunan keamanan.',
    };
  }

  try {
    await fs.promises.unlink(legacyPath);
  } catch (err) {
    return {
      migrated: true,
      verified: true,
      legacyRemoved: false,
      error: err instanceof Error ? err.message : 'Gagal menghapus file token legacy setelah migrasi.',
    };
  }

  return {
    migrated: !existingEncrypted,
    alreadyEncrypted: Boolean(existingEncrypted),
    verified: true,
    legacyRemoved: true,
  };
}
