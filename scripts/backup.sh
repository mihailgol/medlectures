#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${MEDLECTURES_APP_DIR:-/var/www/medlectures}"
BACKUP_DIR="${MEDLECTURES_BACKUPS_DIR:-/var/backups/medlectures}"
DATA_DIR="${MEDLECTURES_DATA_DIR:-${APP_DIR}/server/data}"
UPLOADS_DIR="${MEDLECTURES_UPLOADS_DIR:-${APP_DIR}/server/uploads}"
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
ARCHIVE_NAME="medlectures_backup_${TIMESTAMP}.tar.gz"

mkdir -p "$BACKUP_DIR"

TMP_WORK_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_WORK_DIR"' EXIT

TAR_ARGS=(-C "$(dirname "$DATA_DIR")" "$(basename "$DATA_DIR")" -C "$(dirname "$UPLOADS_DIR")" "$(basename "$UPLOADS_DIR")")
if [ -f "${APP_DIR}/.env" ]; then
  TAR_ARGS+=(-C "$APP_DIR" .env)
fi
if [ -r /etc/nginx/sites-enabled/default ]; then
  cp /etc/nginx/sites-enabled/default "${TMP_WORK_DIR}/nginx_default.conf"
  TAR_ARGS+=(-C "$TMP_WORK_DIR" nginx_default.conf)
fi

tar -czf "${BACKUP_DIR}/${ARCHIVE_NAME}" "${TAR_ARGS[@]}"

find "$BACKUP_DIR" -type f -name "medlectures_backup_*.tar.gz" -mtime +14 -delete

# Load optional remote sync target from .env
REMOTE_TARGET="${BACKUP_REMOTE_TARGET:-}"
if [ -z "$REMOTE_TARGET" ] && [ -f "${APP_DIR}/.env" ]; then
  REMOTE_TARGET=$(grep -E '^BACKUP_REMOTE_TARGET=' "${APP_DIR}/.env" | head -n1 | cut -d= -f2- | tr -d "\"'\r" || true)
fi

REMOTE_SYNC_STATUS="skipped"
if [ -n "$REMOTE_TARGET" ] && command -v rclone >/dev/null 2>&1; then
  DATA_ARCHIVE_NAME="medlectures_data_${TIMESTAMP}.tar.gz"
  DATA_TAR_ARGS=(-C "$(dirname "$DATA_DIR")" "$(basename "$DATA_DIR")")
  if [ -f "${APP_DIR}/.env" ]; then
    DATA_TAR_ARGS+=(-C "$APP_DIR" .env)
  fi
  if [ -f "${TMP_WORK_DIR}/nginx_default.conf" ]; then
    DATA_TAR_ARGS+=(-C "$TMP_WORK_DIR" nginx_default.conf)
  fi
  tar -czf "${TMP_WORK_DIR}/${DATA_ARCHIVE_NAME}" "${DATA_TAR_ARGS[@]}"

  RCLONE_FLAGS=(--disable-http2 --tpslimit 2 --transfers 1 --timeout 600s --contimeout 30s --retries 3 --low-level-retries 5)
  SYNC_OK=true

  if ! rclone copy "${TMP_WORK_DIR}/${DATA_ARCHIVE_NAME}" "${REMOTE_TARGET}/daily/" "${RCLONE_FLAGS[@]}"; then
    echo "[$(date)] WARNING: Off-site daily data archive sync failed (non-fatal)" >&2
    SYNC_OK=false
  fi
  rm -f "${TMP_WORK_DIR}/${DATA_ARCHIVE_NAME}"

  if ! rclone copy "$UPLOADS_DIR" "${REMOTE_TARGET}/uploads/" "${RCLONE_FLAGS[@]}" --ignore-existing; then
    echo "[$(date)] WARNING: Off-site uploads sync failed (non-fatal)" >&2
    SYNC_OK=false
  fi

  if [ "$SYNC_OK" = true ]; then
    REMOTE_SYNC_STATUS="success"
  else
    REMOTE_SYNC_STATUS="warning"
  fi
fi

# Update backup_status.json atomically so admin dashboard reflects cron backups
if command -v node >/dev/null 2>&1 && [ -d "$DATA_DIR" ]; then
  ARCHIVE_BYTES=$(wc -c < "${BACKUP_DIR}/${ARCHIVE_NAME}" | tr -d ' ')
  node -e '
    const fs = require("fs");
    const path = require("path");
    const crypto = require("crypto");
    const dataDir = process.argv[1];
    const archiveName = process.argv[2];
    const sizeBytes = Number(process.argv[3]) || 0;
    const remoteSyncStatus = process.argv[4];
    const statusPath = path.join(dataDir, "backup_status.json");
    let status = { lastBackup: null, lastVerification: null, history: [] };
    try {
      if (fs.existsSync(statusPath)) status = JSON.parse(fs.readFileSync(statusPath, "utf8"));
    } catch {}
    const nowIso = new Date().toISOString();
    const msk = new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    }).format(new Date());
    const rec = {
      filename: archiveName,
      sizeBytes,
      createdAt: nowIso,
      createdAtMsk: msk,
      status: remoteSyncStatus === "warning" ? "warning" : "success",
      remoteSyncStatus,
      actor: "cron_daily"
    };
    status.lastBackup = rec;
    status.history = [rec, ...(Array.isArray(status.history) ? status.history : [])].slice(0, 30);
    const tmp = statusPath + ".tmp." + Date.now() + "_" + crypto.randomBytes(6).toString("hex");
    fs.writeFileSync(tmp, JSON.stringify(status, null, 2), "utf8");
    fs.renameSync(tmp, statusPath);
  ' "$DATA_DIR" "$ARCHIVE_NAME" "$ARCHIVE_BYTES" "$REMOTE_SYNC_STATUS" || true
fi

echo "[$(date)] Backup completed: ${ARCHIVE_NAME} ($(du -sh "${BACKUP_DIR}/${ARCHIVE_NAME}" | cut -f1), remote=${REMOTE_SYNC_STATUS})"
