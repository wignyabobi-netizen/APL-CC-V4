var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// electron/main.ts
var import_node_crypto4 = __toESM(require("node:crypto"), 1);
var import_node_fs6 = __toESM(require("node:fs"), 1);
var import_node_path6 = __toESM(require("node:path"), 1);
var import_electron2 = require("electron");

// electron/bridgeManager.ts
var import_node_crypto = __toESM(require("node:crypto"), 1);
var import_node_fs2 = __toESM(require("node:fs"), 1);
var import_node_path2 = __toESM(require("node:path"), 1);
var import_electron = require("electron");

// electron/protocol.ts
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var APP_PROTOCOL_SCHEME = "app";
var APP_PROTOCOL_HOST = "apl-cc";
var APP_ORIGIN = `${APP_PROTOCOL_SCHEME}://${APP_PROTOCOL_HOST}`;
var MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".cjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8"
};
function getMimeType(filePath) {
  const ext = import_node_path.default.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || "application/octet-stream";
}
function resolveAppAssetPath(distDir, requestUrl) {
  let parsed;
  try {
    parsed = new URL(requestUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== `${APP_PROTOCOL_SCHEME}:` || parsed.host !== APP_PROTOCOL_HOST) {
    return null;
  }
  let decodedPathname;
  try {
    decodedPathname = decodeURIComponent(parsed.pathname);
  } catch {
    return null;
  }
  if (decodedPathname.includes("\0") || decodedPathname.includes("\\")) {
    return null;
  }
  const normalizedRoot = import_node_path.default.resolve(distDir);
  const relPath = decodedPathname.replace(/^\/+/, "");
  const candidate = import_node_path.default.resolve(normalizedRoot, relPath || "index.html");
  if (candidate !== normalizedRoot && !candidate.startsWith(normalizedRoot + import_node_path.default.sep)) {
    return null;
  }
  let rootReal = normalizedRoot;
  try {
    rootReal = import_node_fs.default.realpathSync(normalizedRoot);
  } catch {
  }
  if (import_node_fs.default.existsSync(candidate) && import_node_fs.default.statSync(candidate).isFile()) {
    const candidateReal = import_node_fs.default.realpathSync(candidate);
    if (candidateReal !== rootReal && !candidateReal.startsWith(rootReal + import_node_path.default.sep)) {
      return null;
    }
    return candidateReal;
  }
  if (!import_node_path.default.extname(relPath)) {
    const fallback = import_node_path.default.join(normalizedRoot, "index.html");
    if (import_node_fs.default.existsSync(fallback) && import_node_fs.default.statSync(fallback).isFile()) {
      return import_node_fs.default.realpathSync(fallback);
    }
  }
  return null;
}
function isTrustedRendererUrl(url, devServerUrl) {
  if (!url) return false;
  if (url.startsWith(`${APP_ORIGIN}/`) || url === APP_ORIGIN) {
    return true;
  }
  if (devServerUrl) {
    try {
      const target = new URL(url);
      const dev = new URL(devServerUrl);
      return target.origin === dev.origin;
    } catch {
      return false;
    }
  }
  return false;
}
function buildContentSecurityPolicy(bridgeOrigin, devServerUrl) {
  const connectSources = /* @__PURE__ */ new Set([
    "'self'",
    APP_ORIGIN,
    bridgeOrigin,
    bridgeOrigin.replace(/^http:/i, "ws:"),
    "https://api.github.com"
  ]);
  const scriptSources = /* @__PURE__ */ new Set(["'self'"]);
  const styleSources = /* @__PURE__ */ new Set(["'self'", "'unsafe-inline'"]);
  if (devServerUrl) {
    try {
      const dev = new URL(devServerUrl);
      connectSources.add(dev.origin);
      connectSources.add(dev.origin.replace(/^http:/i, "ws:"));
      scriptSources.add("'unsafe-inline'");
    } catch {
    }
  }
  return [
    "default-src 'self'",
    `script-src ${Array.from(scriptSources).join(" ")}`,
    `style-src ${Array.from(styleSources).join(" ")}`,
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${Array.from(connectSources).join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join("; ");
}

// electron/bridgeManager.ts
var ManagedBridgeManager = class {
  constructor(options) {
    this.proc = null;
    this.running = false;
    this.userDataDir = options.userDataDir;
    this.bridgeEntryPath = options.bridgeEntryPath;
    this.port = options.port || 47120;
    this.devServerUrl = options.devServerUrl;
    this.logDir = import_node_path2.default.join(this.userDataDir, "logs");
    this.lockFile = import_node_path2.default.join(this.userDataDir, "bridge.lock");
    this.safeStorageAvailable = Boolean(options.safeStorageAvailable);
    this.authError = options.authError || null;
    this.token = options.initialToken && options.initialToken.trim().length >= 16 ? options.initialToken.trim() : import_node_crypto.default.randomBytes(32).toString("hex");
    this.sessionToken = import_node_crypto.default.randomBytes(32).toString("hex");
  }
  getToken() {
    return this.token;
  }
  getSessionToken() {
    return this.sessionToken;
  }
  getLogDir() {
    return this.logDir;
  }
  getInfo() {
    return {
      url: `http://127.0.0.1:${this.port}`,
      managed: true,
      running: this.running && this.proc !== null,
      port: this.port,
      safeStorageAvailable: this.safeStorageAvailable,
      authError: this.authError
    };
  }
  async start() {
    if (this.proc && this.running) {
      return { ok: true };
    }
    if (!import_node_fs2.default.existsSync(this.bridgeEntryPath)) {
      return { ok: false, error: `Local Bridge entrypoint missing: ${this.bridgeEntryPath}` };
    }
    import_node_fs2.default.mkdirSync(this.logDir, { recursive: true });
    const allowedOrigins = [APP_ORIGIN];
    if (this.devServerUrl) {
      try {
        allowedOrigins.push(new URL(this.devServerUrl).origin);
      } catch {
      }
    }
    const childEnv = {
      ...process.env,
      CLAUDE_BRIDGE_PORT: String(this.port),
      CLAUDE_BRIDGE_TOKEN: this.token,
      CLAUDE_BRIDGE_SESSION_TOKEN: this.sessionToken,
      CLAUDE_BRIDGE_LOG_DIR: this.logDir,
      CLAUDE_BRIDGE_LOCK_FILE: this.lockFile,
      ALLOWED_ORIGINS: allowedOrigins.join(","),
      // Force default UltraCode/effort max unless user overrides per-session; never silently downgrade from parent env
      CLAUDE_CODE_EFFORT_LEVEL: "max"
    };
    return new Promise((resolve) => {
      let settled = false;
      const finish = (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(res);
      };
      const timer = setTimeout(() => {
        void this.probeHealth().then((healthy) => {
          this.running = healthy;
          finish(healthy ? { ok: true } : { ok: false, error: "Timed out waiting for Local Bridge." });
        });
      }, 1e4);
      try {
        const child = import_electron.utilityProcess.fork(this.bridgeEntryPath, [], {
          env: childEnv,
          serviceName: "APL-CC Local Bridge",
          stdio: "pipe",
          cwd: import_node_path2.default.dirname(this.bridgeEntryPath)
        });
        this.proc = child;
        child.on("message", (msg) => {
          const data = msg;
          if (data?.type === "bridge:ready") {
            this.running = true;
            finish({ ok: true });
          } else if (data?.type === "bridge:error") {
            this.running = false;
            finish({ ok: false, error: data.message || "Local Bridge failed to start." });
          }
        });
        child.on("exit", () => {
          this.running = false;
          if (this.proc === child) {
            this.proc = null;
          }
          finish({ ok: false, error: "Local Bridge exited before becoming ready." });
        });
      } catch (err) {
        this.running = false;
        this.proc = null;
        finish({
          ok: false,
          error: err instanceof Error ? err.message : "Failed to fork Local Bridge."
        });
      }
    });
  }
  async probeHealth() {
    try {
      const res = await fetch(`http://127.0.0.1:${this.port}/health`);
      return res.ok;
    } catch {
      return false;
    }
  }
  async stop() {
    const child = this.proc;
    this.running = false;
    if (!child) return;
    await new Promise((resolve) => {
      let done = false;
      const complete = () => {
        if (done) return;
        done = true;
        clearTimeout(killTimer);
        if (this.proc === child) this.proc = null;
        resolve();
      };
      child.once("exit", complete);
      try {
        child.postMessage({ type: "bridge:shutdown" });
      } catch {
      }
      const killTimer = setTimeout(() => {
        try {
          child.kill();
        } catch {
        }
        complete();
      }, 3e3);
    });
  }
  async restart() {
    await this.stop();
    return this.start();
  }
};
function resolveBridgeEntryPath() {
  if (import_electron.app.isPackaged) {
    return import_node_path2.default.join(process.resourcesPath, "local-bridge", "bridge.js");
  }
  return import_node_path2.default.resolve(import_electron.app.getAppPath(), "local-bridge", "bridge.js");
}

// electron/migration.ts
var import_node_crypto2 = __toESM(require("node:crypto"), 1);
var import_node_fs3 = __toESM(require("node:fs"), 1);
var import_node_path3 = __toESM(require("node:path"), 1);
var ALLOWED_PAYLOAD_KEYS = ["language", "settings", "conversations", "customAgents", "agentMapDoc"];
function stripSecretsDeep(payload) {
  const sanitized = {};
  for (const key of ALLOWED_PAYLOAD_KEYS) {
    if (!(key in payload) || payload[key] === void 0) continue;
    if (key === "settings" && payload.settings && typeof payload.settings === "object" && !Array.isArray(payload.settings)) {
      const copy = { ...payload.settings };
      copy.bridgeToken = "";
      copy.freeLlmApiKey = "";
      sanitized.settings = copy;
    } else {
      sanitized[key] = payload[key];
    }
  }
  return sanitized;
}
function migrateWebDataToDesktop(options) {
  const { userDataDir, payload, simulateWriteFailure } = options;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, error: "Payload migrasi tidak valid." };
  }
  const sanitized = stripSecretsDeep(payload);
  const migratedKeys = Object.keys(sanitized).length;
  if (migratedKeys === 0) {
    return { ok: false, error: "Tidak ada data valid untuk dimigrasi." };
  }
  const dataDir = import_node_path3.default.join(userDataDir, "studio-data");
  const backupsDir = import_node_path3.default.join(userDataDir, "migration-backups");
  const markerPath = import_node_path3.default.join(dataDir, "migration-marker.json");
  const bundlePath = import_node_path3.default.join(dataDir, "web-migrated-bundle.json");
  const serialized = JSON.stringify(
    {
      schemaVersion: 1,
      app: "APL-CC-V3",
      secretsExcluded: true,
      migratedAt: (/* @__PURE__ */ new Date()).toISOString(),
      ...sanitized
    },
    null,
    2
  );
  const checksum = import_node_crypto2.default.createHash("sha256").update(JSON.stringify(sanitized)).digest("hex");
  import_node_fs3.default.mkdirSync(dataDir, { recursive: true });
  import_node_fs3.default.mkdirSync(backupsDir, { recursive: true });
  if (import_node_fs3.default.existsSync(markerPath)) {
    try {
      const existingMarker = JSON.parse(import_node_fs3.default.readFileSync(markerPath, "utf8"));
      if (existingMarker.checksum === checksum && import_node_fs3.default.existsSync(bundlePath)) {
        return {
          ok: true,
          alreadyMigrated: true,
          migratedKeys: existingMarker.migratedKeys ?? migratedKeys,
          checksum
        };
      }
    } catch {
    }
  }
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
  const backupPath = import_node_path3.default.join(backupsDir, `backup-${stamp}.json`);
  const previousBundle = import_node_fs3.default.existsSync(bundlePath) ? import_node_fs3.default.readFileSync(bundlePath, "utf8") : null;
  const previousMarker = import_node_fs3.default.existsSync(markerPath) ? import_node_fs3.default.readFileSync(markerPath, "utf8") : null;
  import_node_fs3.default.writeFileSync(
    backupPath,
    JSON.stringify(
      {
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        hadPreviousBundle: previousBundle !== null,
        previousBundle,
        previousMarker
      },
      null,
      2
    ),
    { encoding: "utf8", mode: 384 }
  );
  try {
    const tmpBundle = `${bundlePath}.tmp`;
    import_node_fs3.default.writeFileSync(tmpBundle, serialized, { encoding: "utf8", mode: 384 });
    import_node_fs3.default.renameSync(tmpBundle, bundlePath);
    if (simulateWriteFailure) {
      throw new Error("Simulated migration write failure");
    }
    const verified = JSON.parse(import_node_fs3.default.readFileSync(bundlePath, "utf8"));
    const verifiedSanitized = stripSecretsDeep(verified);
    const verifiedChecksum = import_node_crypto2.default.createHash("sha256").update(JSON.stringify(verifiedSanitized)).digest("hex");
    if (verifiedChecksum !== checksum || Object.keys(verifiedSanitized).length !== migratedKeys) {
      throw new Error("Verifikasi checksum migrasi gagal.");
    }
    const tmpMarker = `${markerPath}.tmp`;
    import_node_fs3.default.writeFileSync(
      tmpMarker,
      JSON.stringify(
        {
          schemaVersion: 1,
          checksum,
          migratedKeys,
          backupPath,
          migratedAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        null,
        2
      ),
      { encoding: "utf8", mode: 384 }
    );
    import_node_fs3.default.renameSync(tmpMarker, markerPath);
    return { ok: true, alreadyMigrated: false, backupPath, migratedKeys, checksum };
  } catch (err) {
    try {
      if (previousBundle !== null) {
        import_node_fs3.default.writeFileSync(bundlePath, previousBundle, "utf8");
      } else if (import_node_fs3.default.existsSync(bundlePath)) {
        import_node_fs3.default.unlinkSync(bundlePath);
      }
      if (previousMarker !== null) {
        import_node_fs3.default.writeFileSync(markerPath, previousMarker, "utf8");
      } else if (import_node_fs3.default.existsSync(markerPath)) {
        import_node_fs3.default.unlinkSync(markerPath);
      }
    } catch {
    }
    return {
      ok: false,
      backupPath,
      error: err instanceof Error ? err.message : "Migrasi gagal dan dibatalkan."
    };
  }
}

// electron/secrets.ts
var import_node_crypto3 = __toESM(require("node:crypto"), 1);
var import_node_fs4 = __toESM(require("node:fs"), 1);
var import_node_path4 = __toESM(require("node:path"), 1);
var ALLOWED_KEYS = /* @__PURE__ */ new Set(["bridgeToken", "freeLlmApiKey"]);
function isAllowedSecretKey(key) {
  return ALLOWED_KEYS.has(key);
}
var DesktopSecretStore = class {
  constructor(userDataDir, safeStorage2) {
    this.filePath = import_node_path4.default.join(userDataDir, "secrets.enc.json");
    this.safeStorage = safeStorage2;
  }
  getFilePath() {
    return this.filePath;
  }
  async isAvailableAsync() {
    try {
      return Boolean(this.safeStorage && this.safeStorage.isEncryptionAvailable());
    } catch {
      return false;
    }
  }
  isAvailable() {
    try {
      return Boolean(this.safeStorage && this.safeStorage.isEncryptionAvailable());
    } catch {
      return false;
    }
  }
  getStorageBackend() {
    try {
      if (typeof this.safeStorage?.getSelectedStorageBackend === "function") {
        return this.safeStorage.getSelectedStorageBackend() || null;
      }
    } catch {
    }
    return this.isAvailable() ? "os-safe-storage" : null;
  }
  async readMap() {
    try {
      if (!import_node_fs4.default.existsSync(this.filePath)) return {};
      const raw = await import_node_fs4.default.promises.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
      return parsed;
    } catch {
      return {};
    }
  }
  async writeMap(map) {
    await import_node_fs4.default.promises.mkdir(import_node_path4.default.dirname(this.filePath), { recursive: true });
    const tmpPath = `${this.filePath}.tmp-${process.pid}-${import_node_crypto3.default.randomBytes(4).toString("hex")}`;
    await import_node_fs4.default.promises.writeFile(tmpPath, JSON.stringify(map, null, 2), {
      encoding: "utf8",
      mode: 384
    });
    await import_node_fs4.default.promises.rename(tmpPath, this.filePath);
    try {
      await import_node_fs4.default.promises.chmod(this.filePath, 384);
    } catch {
    }
  }
  async get(key) {
    if (!isAllowedSecretKey(key)) return null;
    if (!await this.isAvailableAsync()) return null;
    const map = await this.readMap();
    const encoded = map[key];
    if (typeof encoded !== "string" || !encoded) return null;
    try {
      return this.safeStorage.decryptString(Buffer.from(encoded, "base64"));
    } catch {
      return null;
    }
  }
  async set(key, value) {
    if (!isAllowedSecretKey(key)) {
      return { ok: false, error: "Unsupported secret key." };
    }
    if (!await this.isAvailableAsync()) {
      return {
        ok: false,
        error: "Enkripsi OS (safeStorage) tidak tersedia; penyimpanan plaintext ditolak."
      };
    }
    const trimmed = typeof value === "string" ? value.trim() : "";
    const map = await this.readMap();
    if (!trimmed) {
      delete map[key];
    } else {
      const encrypted = this.safeStorage.encryptString(trimmed);
      map[key] = encrypted.toString("base64");
    }
    await this.writeMap(map);
    return { ok: true };
  }
  async has(key) {
    if (!isAllowedSecretKey(key)) return false;
    const val = await this.get(key);
    return Boolean(val && val.length > 0);
  }
  async delete(key) {
    if (!isAllowedSecretKey(key)) return false;
    const map = await this.readMap();
    if (!(key in map)) return true;
    delete map[key];
    await this.writeMap(map);
    return true;
  }
};
async function migrateLegacyPlaintextToken(userDataDir, store) {
  const legacyPath = import_node_path4.default.join(userDataDir, "bridge-token");
  const legacyExists = import_node_fs4.default.existsSync(legacyPath);
  if (!await store.isAvailableAsync()) {
    if (legacyExists) {
      return {
        migrated: false,
        error: "Enkripsi OS (safeStorage) tidak tersedia; token legacy tidak dapat dimigrasikan secara aman dan file plaintext tidak dibuat."
      };
    }
    return {
      migrated: false,
      error: "Enkripsi OS (safeStorage) tidak tersedia; token permanen tidak dapat disimpan secara aman."
    };
  }
  const existingEncrypted = await store.get("bridgeToken");
  if (!legacyExists) {
    return existingEncrypted ? { migrated: false, alreadyEncrypted: true, verified: true } : { migrated: false, alreadyClean: true };
  }
  let legacyToken = "";
  try {
    legacyToken = (await import_node_fs4.default.promises.readFile(legacyPath, "utf8")).trim();
  } catch (err) {
    return {
      migrated: false,
      error: err instanceof Error ? err.message : "Gagal membaca file token legacy."
    };
  }
  if (legacyToken.length < 16) {
    if (existingEncrypted) {
      try {
        await import_node_fs4.default.promises.unlink(legacyPath);
      } catch {
      }
      return { migrated: false, alreadyEncrypted: true, verified: true, legacyRemoved: true };
    }
    return {
      migrated: false,
      error: "File token legacy tidak valid; menolak menurunkan keamanan penyimpanan."
    };
  }
  const targetToken = existingEncrypted || legacyToken;
  if (!existingEncrypted) {
    const saveRes = await store.set("bridgeToken", targetToken);
    if (!saveRes.ok) {
      return {
        migrated: false,
        error: saveRes.error || "Gagal menyimpan token terenkripsi ke safeStorage."
      };
    }
  }
  const verified = await store.get("bridgeToken");
  if (verified !== targetToken) {
    return {
      migrated: false,
      verified: false,
      error: "Verifikasi dekripsi safeStorage gagal; file legacy dipertahankan tanpa penurunan keamanan."
    };
  }
  try {
    await import_node_fs4.default.promises.unlink(legacyPath);
  } catch (err) {
    return {
      migrated: true,
      verified: true,
      legacyRemoved: false,
      error: err instanceof Error ? err.message : "Gagal menghapus file token legacy setelah migrasi."
    };
  }
  return {
    migrated: !existingEncrypted,
    alreadyEncrypted: Boolean(existingEncrypted),
    verified: true,
    legacyRemoved: true
  };
}

// electron/updater.ts
var DEFAULT_UPDATE_REPO = "wignyabobi-netizen/APL-CC-V3";
function compareSemver(a, b) {
  const clean = (v) => {
    const raw = String(v || "0").trim().replace(/^v/i, "");
    const [core, pre] = raw.split("-", 2);
    const nums = core.split(".").map((n) => Number.parseInt(n, 10) || 0);
    return { nums, pre: pre || "" };
  };
  const pa = clean(a);
  const pb = clean(b);
  const len = Math.max(pa.nums.length, pb.nums.length, 3);
  for (let i = 0; i < len; i += 1) {
    const diff = (pa.nums[i] || 0) - (pb.nums[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  if (!pa.pre && pb.pre) return 1;
  if (pa.pre && !pb.pre) return -1;
  if (pa.pre !== pb.pre) return pa.pre > pb.pre ? 1 : -1;
  return 0;
}
async function checkGithubReleaseUpdate(options) {
  const currentVersion = options.currentVersion || "3.0.0";
  const repo = options.repo || DEFAULT_UPDATE_REPO;
  const includePrerelease = Boolean(options.includePrerelease);
  const timeoutMs = options.timeoutMs ?? 6e3;
  const fetchFn = options.fetchImpl ?? fetch;
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
    return { ok: false, currentVersion, error: "Invalid repository slug." };
  }
  const endpoint = `https://api.github.com/repos/${repo}/releases/latest`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(endpoint, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": `APL-CC-V3/${currentVersion}`
      },
      signal: controller.signal
    });
    if (!res.ok) {
      return { ok: false, currentVersion, error: `GitHub API returned HTTP ${res.status}` };
    }
    const data = await res.json();
    if (data.draft) {
      return { ok: false, currentVersion, error: "Latest release is a draft." };
    }
    const latestVersion = String(data.tag_name || "").trim().replace(/^v/i, "");
    if (!latestVersion) {
      return { ok: false, currentVersion, error: "Latest release tag missing." };
    }
    const isPrerelease = Boolean(data.prerelease || /-/.test(latestVersion));
    const expectedRepoPrefix = `https://github.com/${repo}/`;
    const releaseUrl = typeof data.html_url === "string" && data.html_url.startsWith(expectedRepoPrefix) ? data.html_url : `https://github.com/${repo}/releases`;
    const newer = compareSemver(latestVersion, currentVersion) > 0;
    const prereleaseSkipped = Boolean(isPrerelease && !includePrerelease);
    return {
      ok: true,
      currentVersion,
      latestVersion,
      updateAvailable: prereleaseSkipped ? false : newer,
      isPrerelease,
      prereleaseSkipped,
      releaseUrl,
      releaseNotes: typeof data.body === "string" ? data.body.slice(0, 4e3) : "",
      publishedAt: typeof data.published_at === "string" ? data.published_at : void 0
    };
  } catch (err) {
    return {
      ok: false,
      currentVersion,
      error: err instanceof Error ? err.message : "Update check failed."
    };
  } finally {
    clearTimeout(timer);
  }
}

// electron/windowState.ts
var import_node_fs5 = __toESM(require("node:fs"), 1);
var import_node_path5 = __toESM(require("node:path"), 1);
var DEFAULT_WIDTH = 1280;
var DEFAULT_HEIGHT = 820;
var MIN_WIDTH = 760;
var MIN_HEIGHT = 540;
function getWindowStatePath(userDataDir) {
  return import_node_path5.default.join(userDataDir, "window-state.json");
}
function clampWindowBounds(saved, displays) {
  const width = typeof saved?.width === "number" && Number.isFinite(saved.width) ? Math.max(MIN_WIDTH, Math.round(saved.width)) : DEFAULT_WIDTH;
  const height = typeof saved?.height === "number" && Number.isFinite(saved.height) ? Math.max(MIN_HEIGHT, Math.round(saved.height)) : DEFAULT_HEIGHT;
  const isMaximized = Boolean(saved?.isMaximized);
  if (typeof saved?.x !== "number" || typeof saved?.y !== "number" || !Number.isFinite(saved.x) || !Number.isFinite(saved.y) || displays.length === 0) {
    return { width, height, isMaximized };
  }
  const visibleOnAny = displays.some((d) => {
    const overlapX = Math.min(saved.x + width, d.x + d.width) - Math.max(saved.x, d.x);
    const overlapY = Math.min(saved.y + height, d.y + d.height) - Math.max(saved.y, d.y);
    return overlapX >= 100 && overlapY >= 80;
  });
  if (!visibleOnAny) {
    const primary = displays[0];
    return {
      width: Math.min(width, primary.width),
      height: Math.min(height, primary.height),
      isMaximized: false
    };
  }
  return {
    x: Math.round(saved.x),
    y: Math.round(saved.y),
    width,
    height,
    isMaximized
  };
}
function loadWindowState(userDataDir, displays) {
  try {
    const raw = import_node_fs5.default.readFileSync(getWindowStatePath(userDataDir), "utf8");
    const parsed = JSON.parse(raw);
    return clampWindowBounds(parsed, displays);
  } catch {
    return clampWindowBounds(null, displays);
  }
}
function saveWindowState(userDataDir, bounds) {
  try {
    import_node_fs5.default.mkdirSync(userDataDir, { recursive: true });
    const filePath = getWindowStatePath(userDataDir);
    const tmpPath = `${filePath}.tmp`;
    import_node_fs5.default.writeFileSync(tmpPath, JSON.stringify(bounds, null, 2), "utf8");
    import_node_fs5.default.renameSync(tmpPath, filePath);
  } catch {
  }
}

// electron/main.ts
var DEV_SERVER_URL = !import_electron2.app.isPackaged ? process.env.APL_CC_DEV_URL || "" : "";
var APP_VERSION = import_electron2.app.getVersion() || "3.0.0";
var BRIDGE_PORT = Number(process.env.CLAUDE_BRIDGE_PORT || 47120);
var MAX_PICKED_FILE_BYTES = 2 * 1024 * 1024;
var MAX_INLINE_TEXT_CHARS = 32e3;
var TEXT_EXTENSIONS = /* @__PURE__ */ new Set([
  ".txt",
  ".md",
  ".markdown",
  ".json",
  ".yaml",
  ".yml",
  ".toml",
  ".xml",
  ".csv",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".c",
  ".cpp",
  ".h",
  ".hpp",
  ".cs",
  ".rb",
  ".php",
  ".sh",
  ".ps1",
  ".bat",
  ".sql",
  ".html",
  ".css",
  ".scss",
  ".log",
  ".diff",
  ".patch"
]);
process.env.APL_CC_APP_VERSION = APP_VERSION;
import_electron2.protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_PROTOCOL_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true
    }
  }
]);
var mainWindow = null;
var bridgeManager = null;
var secretStore = null;
var safeStorageError = null;
var isQuitting = false;
var gotLock = import_electron2.app.requestSingleInstanceLock();
if (!gotLock) {
  import_electron2.app.quit();
} else {
  import_electron2.app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
}
function assertTrustedSender(event) {
  if (mainWindow && !mainWindow.isDestroyed() && event.sender !== mainWindow.webContents) {
    throw new Error("Rejected IPC call from unexpected webContents.");
  }
  const frameUrl = event.senderFrame?.url;
  if (!isTrustedRendererUrl(frameUrl, DEV_SERVER_URL || void 0)) {
    throw new Error("Rejected IPC call from untrusted renderer frame.");
  }
}
function sendMenuAction(action) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("apl:menu:action", action);
  }
}
function buildNativeMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...isMac ? [
      {
        label: import_electron2.app.name,
        submenu: [
          { label: "Tentang APL-CC-V3", click: () => sendMenuAction("open-about") },
          { type: "separator" },
          { role: "quit" }
        ]
      }
    ] : [],
    {
      label: "File",
      submenu: [
        { label: "Chat Baru", accelerator: "CmdOrCtrl+N", click: () => sendMenuAction("new-chat") },
        { label: "Ekspor Chat Aktif (Markdown)", click: () => sendMenuAction("export-markdown") },
        { type: "separator" },
        { label: "Pengaturan", accelerator: "CmdOrCtrl+,", click: () => sendMenuAction("open-settings") },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" }
      ]
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" }
      ]
    },
    {
      label: "Tampilan",
      submenu: [
        {
          label: "Palet Perintah",
          accelerator: "CmdOrCtrl+K",
          click: () => sendMenuAction("command-palette")
        },
        { label: "Tampilkan / Sembunyikan Sidebar", click: () => sendMenuAction("toggle-sidebar") },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
        ...!import_electron2.app.isPackaged ? [{ type: "separator" }, { role: "toggleDevTools" }] : []
      ]
    },
    {
      label: "Bantuan",
      submenu: [
        { label: "Diagnostik Koneksi", click: () => sendMenuAction("open-diagnostics") },
        { label: "Periksa Pembaruan...", click: () => sendMenuAction("check-updates") },
        { type: "separator" },
        { label: "Tentang APL-CC-V3", click: () => sendMenuAction("open-about") }
      ]
    }
  ];
  import_electron2.Menu.setApplicationMenu(import_electron2.Menu.buildFromTemplate(template));
}
function registerAppProtocol() {
  const distDir = import_node_path6.default.resolve(import_electron2.app.getAppPath(), "dist");
  import_electron2.protocol.handle(APP_PROTOCOL_SCHEME, async (request) => {
    const resolved = resolveAppAssetPath(distDir, request.url);
    if (!resolved) {
      return new Response("Forbidden", { status: 403 });
    }
    try {
      const data = await import_node_fs6.default.promises.readFile(resolved);
      return new Response(data, {
        status: 200,
        headers: {
          "Content-Type": getMimeType(resolved),
          "X-Content-Type-Options": "nosniff"
        }
      });
    } catch {
      return new Response("Not Found", { status: 404 });
    }
  });
}
function installSecurityHeaders() {
  const bridgeOrigin = `http://127.0.0.1:${BRIDGE_PORT}`;
  const csp = buildContentSecurityPolicy(bridgeOrigin, DEV_SERVER_URL || void 0);
  import_electron2.session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });
  import_electron2.session.defaultSession.setPermissionCheckHandler(() => false);
  import_electron2.session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const url = details.url || "";
    const isRendererResponse = isTrustedRendererUrl(url, DEV_SERVER_URL || void 0);
    if (!isRendererResponse) {
      callback({ responseHeaders: details.responseHeaders });
      return;
    }
    const headers = { ...details.responseHeaders || {} };
    headers["Content-Security-Policy"] = [csp];
    headers["X-Content-Type-Options"] = ["nosniff"];
    callback({ responseHeaders: headers });
  });
}
function redactText(raw, secrets) {
  let out = raw;
  for (const secret of secrets) {
    if (secret && secret.length >= 8) {
      out = out.split(secret).join("[REDACTED]");
    }
  }
  return out.replace(/Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, "Bearer [REDACTED]");
}
function registerIpcHandlers() {
  import_electron2.ipcMain.handle("apl:bridge:getInfo", (event) => {
    assertTrustedSender(event);
    return bridgeManager?.getInfo() ?? {
      url: `http://127.0.0.1:${BRIDGE_PORT}`,
      managed: true,
      running: false,
      port: BRIDGE_PORT,
      safeStorageAvailable: secretStore?.isAvailable() ?? false,
      authError: safeStorageError
    };
  });
  import_electron2.ipcMain.handle("apl:bridge:getToken", (event) => {
    assertTrustedSender(event);
    return bridgeManager?.getSessionToken() ?? null;
  });
  import_electron2.ipcMain.handle("apl:bridge:restart", async (event) => {
    assertTrustedSender(event);
    if (!bridgeManager) return { ok: false, error: "Bridge manager unavailable." };
    return bridgeManager.restart();
  });
  import_electron2.ipcMain.handle("apl:secrets:isAvailable", async (event) => {
    assertTrustedSender(event);
    return await secretStore?.isAvailableAsync() ?? false;
  });
  import_electron2.ipcMain.handle("apl:secrets:status", async (event) => {
    assertTrustedSender(event);
    const available = await secretStore?.isAvailableAsync() ?? false;
    return {
      available,
      backend: secretStore?.getStorageBackend() ?? null,
      hasBridgeToken: available ? await secretStore?.has("bridgeToken") : false,
      hasFreeLlmApiKey: available ? await secretStore?.has("freeLlmApiKey") : false,
      error: safeStorageError
    };
  });
  import_electron2.ipcMain.handle("apl:secrets:get", async (event, key) => {
    assertTrustedSender(event);
    if (typeof key !== "string" || !secretStore) return null;
    if (key === "bridgeToken") return null;
    return secretStore.get(key);
  });
  import_electron2.ipcMain.handle("apl:secrets:set", async (event, key, value) => {
    assertTrustedSender(event);
    if (typeof key !== "string" || typeof value !== "string" || !secretStore) {
      return { ok: false, error: "Invalid secret arguments." };
    }
    return secretStore.set(key, value);
  });
  import_electron2.ipcMain.handle("apl:secrets:delete", async (event, key) => {
    assertTrustedSender(event);
    if (typeof key !== "string" || !secretStore) return false;
    return secretStore.delete(key);
  });
  import_electron2.ipcMain.handle(
    "apl:dialog:pickLocalFiles",
    async (event, options) => {
      assertTrustedSender(event);
      if (!mainWindow) return [];
      const properties = ["openFile"];
      if (options?.multiple) properties.push("multiSelections");
      const result = await import_electron2.dialog.showOpenDialog(mainWindow, { properties });
      if (result.canceled || result.filePaths.length === 0) return [];
      const picked = [];
      for (const filePath of result.filePaths.slice(0, 5)) {
        if (typeof filePath !== "string" || filePath.includes("\0")) continue;
        try {
          const resolvedPath = await import_node_fs6.default.promises.realpath(filePath);
          const stat = await import_node_fs6.default.promises.stat(resolvedPath);
          if (!stat.isFile() || stat.size > MAX_PICKED_FILE_BYTES) continue;
          const name = import_node_path6.default.basename(resolvedPath);
          const ext = import_node_path6.default.extname(name).toLowerCase();
          const mimeType = getMimeType(name);
          let textContent;
          if (TEXT_EXTENSIONS.has(ext) || name.toLowerCase().endsWith(".env.example")) {
            const raw = await import_node_fs6.default.promises.readFile(resolvedPath, "utf8");
            textContent = raw.slice(0, MAX_INLINE_TEXT_CHARS);
          }
          picked.push({ name, path: resolvedPath, size: stat.size, mimeType, textContent });
        } catch {
        }
      }
      return picked;
    }
  );
  import_electron2.ipcMain.handle("apl:logs:exportRedacted", async (event, extraLines) => {
    assertTrustedSender(event);
    if (!mainWindow) return { ok: false, error: "Window unavailable." };
    const saveRes = await import_electron2.dialog.showSaveDialog(mainWindow, {
      defaultPath: `apl-cc-v3-diagnostics-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.log`,
      filters: [{ name: "Log files", extensions: ["log", "txt"] }]
    });
    if (saveRes.canceled || !saveRes.filePath || saveRes.filePath.includes("\0")) {
      return { ok: false, error: "Cancelled." };
    }
    const secretsToMask = [
      bridgeManager?.getToken() || "",
      bridgeManager?.getSessionToken() || ""
    ];
    const apiKey = await secretStore?.get("freeLlmApiKey");
    if (apiKey) secretsToMask.push(apiKey);
    const chunks = [
      `APL-CC-V3 Desktop Diagnostics (${APP_VERSION})`,
      `Platform: ${process.platform} ${process.arch} \xB7 Electron ${process.versions.electron}`,
      `Exported: ${(/* @__PURE__ */ new Date()).toISOString()}`,
      ""
    ];
    if (Array.isArray(extraLines)) {
      for (const line of extraLines) {
        if (typeof line === "string") chunks.push(line);
      }
    }
    const logDir = bridgeManager?.getLogDir();
    if (logDir && import_node_fs6.default.existsSync(logDir)) {
      const files = import_node_fs6.default.readdirSync(logDir).filter((f) => f.endsWith(".log")).sort().slice(-2);
      for (const file of files) {
        try {
          chunks.push("", `--- ${file} ---`);
          chunks.push(import_node_fs6.default.readFileSync(import_node_path6.default.join(logDir, file), "utf8"));
        } catch {
        }
      }
    }
    const safeOutput = redactText(chunks.join("\n"), secretsToMask);
    await import_node_fs6.default.promises.writeFile(saveRes.filePath, safeOutput, "utf8");
    return { ok: true, savedPath: saveRes.filePath };
  });
  import_electron2.ipcMain.handle("apl:migration:migrateFromWeb", (event, payload) => {
    assertTrustedSender(event);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return { ok: false, error: "Invalid migration payload." };
    }
    return migrateWebDataToDesktop({
      userDataDir: import_electron2.app.getPath("userData"),
      payload
    });
  });
  import_electron2.ipcMain.handle("apl:updater:checkForUpdates", async (event) => {
    assertTrustedSender(event);
    return checkGithubReleaseUpdate({ currentVersion: APP_VERSION });
  });
  import_electron2.ipcMain.handle("apl:shell:openExternal", async (event, rawUrl) => {
    assertTrustedSender(event);
    if (typeof rawUrl !== "string" || rawUrl.includes("\0")) return false;
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
      await import_electron2.shell.openExternal(parsed.toString());
      return true;
    } catch {
      return false;
    }
  });
}
function createMainWindow() {
  const userDataDir = import_electron2.app.getPath("userData");
  const displays = import_electron2.screen.getAllDisplays().map((d) => d.workArea);
  const bounds = loadWindowState(userDataDir, displays);
  const win = new import_electron2.BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    minWidth: 760,
    minHeight: 540,
    title: "Claude Code Studio",
    backgroundColor: "#0B0B0D",
    show: false,
    webPreferences: {
      preload: import_node_path6.default.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      devTools: !import_electron2.app.isPackaged
    }
  });
  mainWindow = win;
  if (bounds.isMaximized) win.maximize();
  win.once("ready-to-show", () => {
    win.show();
  });
  const persistBounds = () => {
    if (win.isDestroyed()) return;
    const normal = win.isMaximized() ? win.getNormalBounds() : win.getBounds();
    saveWindowState(userDataDir, {
      x: normal.x,
      y: normal.y,
      width: normal.width,
      height: normal.height,
      isMaximized: win.isMaximized()
    });
  };
  win.on("resize", persistBounds);
  win.on("move", persistBounds);
  win.on("close", persistBounds);
  win.webContents.on("will-attach-webview", (event) => {
    event.preventDefault();
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "https:") {
        void import_electron2.shell.openExternal(parsed.toString());
      }
    } catch {
    }
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, targetUrl) => {
    if (!isTrustedRendererUrl(targetUrl, DEV_SERVER_URL || void 0)) {
      event.preventDefault();
    }
  });
  win.webContents.on("render-process-gone", async (_event, details) => {
    if (isQuitting || win.isDestroyed()) return;
    const choice = await import_electron2.dialog.showMessageBox(win, {
      type: "error",
      title: "Renderer Stopped",
      message: `Jendela aplikasi berhenti secara tak terduga (${details.reason}).`,
      buttons: ["Muat Ulang", "Keluar"],
      defaultId: 0
    });
    if (choice.response === 0) {
      void win.loadURL(DEV_SERVER_URL || `${APP_ORIGIN}/`);
    } else {
      import_electron2.app.quit();
    }
  });
  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });
  const startUrl = DEV_SERVER_URL || `${APP_ORIGIN}/`;
  void win.loadURL(startUrl);
}
import_electron2.app.whenReady().then(async () => {
  const userDataDir = import_electron2.app.getPath("userData");
  secretStore = new DesktopSecretStore(userDataDir, import_electron2.safeStorage);
  const migrationRes = await migrateLegacyPlaintextToken(userDataDir, secretStore);
  const safeAvailable = await secretStore.isAvailableAsync();
  let storedToken = null;
  if (safeAvailable) {
    storedToken = await secretStore.get("bridgeToken");
    if (!storedToken) {
      const generated = import_node_crypto4.default.randomBytes(32).toString("hex");
      const saveRes = await secretStore.set("bridgeToken", generated);
      if (saveRes.ok) {
        storedToken = await secretStore.get("bridgeToken");
      } else {
        safeStorageError = saveRes.error || "Gagal menyimpan token ke safeStorage OS.";
      }
    }
  } else {
    safeStorageError = migrationRes.error || "Enkripsi OS (safeStorage) tidak tersedia; menggunakan token sesi sementara di memori tanpa fallback plaintext.";
  }
  bridgeManager = new ManagedBridgeManager({
    userDataDir,
    bridgeEntryPath: resolveBridgeEntryPath(),
    port: BRIDGE_PORT,
    devServerUrl: DEV_SERVER_URL || void 0,
    initialToken: storedToken,
    safeStorageAvailable: safeAvailable,
    authError: safeStorageError
  });
  registerAppProtocol();
  installSecurityHeaders();
  registerIpcHandlers();
  buildNativeMenu();
  await bridgeManager.start();
  createMainWindow();
  import_electron2.app.on("activate", () => {
    if (import_electron2.BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});
import_electron2.app.on("before-quit", async (event) => {
  if (isQuitting) return;
  isQuitting = true;
  if (bridgeManager) {
    event.preventDefault();
    await bridgeManager.stop();
    import_electron2.app.quit();
  }
});
import_electron2.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    import_electron2.app.quit();
  }
});
//# sourceMappingURL=main.cjs.map
