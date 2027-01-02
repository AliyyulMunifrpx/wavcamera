#!/usr/bin/env bash
# deploy-wav.sh - deploy WAV Camera (backend + frontend) ke VPS.
# Jalankan dari Git Bash di root repo (folder yang berisi backend/ dan frontend/):
#   bash deploy-wav.sh             -> deploy biasa
#   bash deploy-wav.sh --db-ok     -> pakai ini kalau ada migrasi Prisma baru DAN
#                                     migrasinya sudah kamu terapkan ke database produksi
#
# Urutan (berhenti di langkah mana pun yang gagal):
#   0. Cek awal      : git bersih, sudah push, .env.production aman, perubahan berisiko
#   1. Build FE      : di laptop. Gagal di sini = VPS belum disentuh sama sekali
#   2. Upload build  : ke VPS (belum dipasang)
#   3. Update BE     : di VPS, cek kesehatan, rollback otomatis kalau gagal
#   4. Pasang FE     : di VPS, cek kesehatan, rollback otomatis kalau gagal
set -euo pipefail

# ------------------------------------------------------------ Pengaturan WAV
VPS="deploy@38.101.58.130"
PORT=20132

BE_DIR="apps/wavcamera"            # repo di VPS (relatif terhadap home)
BE_PM2="wav"                       # nama proses PM2 backend
BE_PORT=3501

FE_DIR="apps/wav-fe/frontend"      # folder frontend di VPS (relatif terhadap home)
FE_PM2="wav-fe"                    # nama proses PM2 frontend
FE_PORT=4001

API_URL="https://api.wavcamera.id"
SITE_URL="https://wavcamera.id"
# ---------------------------------------------------------------------------

SSH_OPTS="-p $PORT -o ServerAliveInterval=30 -o ConnectTimeout=20"
SCP_OPTS="-P $PORT -o ServerAliveInterval=30 -o ConnectTimeout=20"

ssh_() { ssh $SSH_OPTS "$VPS" "$@"; }
die()  { echo; echo "XX BERHENTI: $*"; exit 1; }

DB_OK=0
if [ "${1:-}" = "--db-ok" ]; then DB_OK=1; fi

cd "$(dirname "$0")"
[ -d backend ] && [ -d frontend ] || die "jalankan dari root repo (harus ada folder backend dan frontend)"

# ---------------------------------------------------------------- 0. Cek awal
echo "==> [0/4] Cek awal"

[ "$(git rev-parse --abbrev-ref HEAD)" = "main" ] || die "kamu tidak di branch main"
[ -z "$(git status --porcelain --untracked-files=no)" ] || die "ada perubahan yang belum di-commit"
git fetch origin -q
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || die "lokal beda dengan origin/main. Push (atau pull) dulu"

[ -f frontend/.env.production ] || die "frontend/.env.production tidak ada"
if grep -qi "localhost" frontend/.env.production; then
  die "frontend/.env.production masih menunjuk ke localhost"
fi

NEW="$(git rev-parse HEAD)"
OLD="$(ssh_ "cd ~/$BE_DIR && git rev-parse HEAD")"
echo "    VPS sekarang di : ${OLD:0:7}"
echo "    Akan deploy     : ${NEW:0:7}"

if [ "$OLD" != "$NEW" ]; then
  git cat-file -e "$OLD^{commit}" 2>/dev/null || die "commit VPS ($OLD) tidak dikenal di lokal. Samakan dulu riwayat git-nya"

  # Perubahan database
  DBCHG="$(git diff --name-only "$OLD" "$NEW" -- backend/prisma || true)"
  if [ -n "$DBCHG" ] && [ "$DB_OK" -ne 1 ]; then
    echo "$DBCHG" | sed 's/^/    - /'
    die "ada perubahan Prisma/database. Terapkan migrasinya ke DB produksi dulu, lalu jalankan: bash deploy-wav.sh --db-ok"
  fi

  # Kunci .env yang dipakai kode tapi tidak ada di .env VPS
  USED="$(grep -rhoE 'process\.env\.[A-Za-z0-9_]+' backend/src 2>/dev/null | sed 's/process\.env\.//' | sort -u || true)"
  HAVE="$(ssh_ "cut -d= -f1 ~/$BE_DIR/backend/.env | sed 's/^export //' | grep -E '^[A-Za-z0-9_]+\$' | sort -u" || true)"
  MISSING="$(comm -23 <(echo "$USED") <(echo "$HAVE") || true)"
  if [ -n "$MISSING" ]; then
    echo
    echo "    Variabel ini dipakai kode tapi TIDAK ada di backend/.env VPS:"
    echo "$MISSING" | sed 's/^/      - /'
    echo "    (kalau memang opsional/punya nilai bawaan, aman diabaikan)"
    read -r -p "    Lanjut deploy? (y/N) " ans
    [ "$ans" = "y" ] || die "dibatalkan. Tambahkan variabelnya di VPS dulu: nano ~/$BE_DIR/backend/.env"
  fi
fi

# ---------------------------------------------------------------- 1. Build FE
echo "==> [1/4] Build frontend di laptop"
( cd frontend && npm ci && CI=1 npm run build )

FILES=".next package.json package-lock.json"
for f in public next.config.mjs next.config.js next.config.ts; do
  if [ -e "frontend/$f" ]; then FILES="$FILES $f"; fi
done
rm -f wav-build.tgz
( cd frontend && tar --exclude=".next/cache" -czf ../wav-build.tgz $FILES )
ls -lh wav-build.tgz

# ---------------------------------------------------------------- 2. Upload
echo "==> [2/4] Upload build ke VPS"
ssh_ 'mkdir -p ~/deploy-tmp'
scp $SCP_OPTS wav-build.tgz "$VPS:deploy-tmp/wav-build.tgz"
rm -f wav-build.tgz

# ---------------------------------------------------------------- 3. Backend
echo "==> [3/4] Update backend di VPS"
ssh_ "BE_DIR=$BE_DIR BE_PM2=$BE_PM2 BE_PORT=$BE_PORT bash -s" <<'EOF'
set -Eeo pipefail
export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use default >/dev/null

prisma_generate() { if [ -f prisma/schema.prisma ]; then npx prisma generate; fi; }

cd "$HOME/$BE_DIR"
PREV="$(git rev-parse HEAD)"
DEPS_CHANGED=0

# Kembalikan kode ke versi sebelumnya kalau ada langkah yang gagal di bawah ini
rollback() {
  set +e
  echo "!! Backend gagal. Rollback ke ${PREV:0:7}"
  cd "$HOME/$BE_DIR"
  git reset --hard "$PREV"
  cd backend
  if [ "$DEPS_CHANGED" = "1" ]; then npm ci --no-audit --no-fund; prisma_generate; fi
  pm2 restart "$BE_PM2" --update-env >/dev/null
  exit 1
}
trap rollback ERR

git fetch origin -q
# Install ulang dependensi HANYA kalau memang berubah (lebih cepat dan lebih aman)
if ! git diff --quiet "$PREV" origin/main -- backend/package.json backend/package-lock.json backend/prisma; then
  DEPS_CHANGED=1
fi

git reset --hard origin/main
cd backend
if [ "$DEPS_CHANGED" = "1" ]; then
  echo "    package.json/prisma berubah: npm ci + prisma generate"
  npm ci --no-audit --no-fund
  prisma_generate
fi
pm2 restart "$BE_PM2" --update-env >/dev/null
sleep 6

code="$(curl -s -o /dev/null -m 10 -w '%{http_code}' "http://localhost:$BE_PORT" || true)"
code="${code:-000}"
if [ "$code" = "000" ] || [ "$code" -ge 500 ]; then
  echo "!! Backend tidak sehat (HTTP $code)"
  rollback
fi
trap - ERR
echo "    Backend OK (HTTP $code)"
EOF

# ---------------------------------------------------------------- 4. Frontend
echo "==> [4/4] Pasang frontend di VPS"
ssh_ "FE_DIR=$FE_DIR FE_PM2=$FE_PM2 FE_PORT=$FE_PORT bash -s" <<'EOF'
set -Eeo pipefail
export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use default >/dev/null

cd "$HOME/$FE_DIR"
rm -rf ~/next-wav-bak ~/wav-lock-prev
cp package-lock.json ~/wav-lock-prev 2>/dev/null || true
mv .next ~/next-wav-bak

# Kembalikan build sebelumnya kalau ada langkah yang gagal di bawah ini
rollback() {
  set +e
  echo "!! Frontend gagal. Rollback ke build sebelumnya"
  cd "$HOME/$FE_DIR"
  rm -rf .next
  mv ~/next-wav-bak .next
  pm2 restart "$FE_PM2" >/dev/null
  exit 1
}
trap rollback ERR

tar -xzf ~/deploy-tmp/wav-build.tgz
# Install ulang dependensi HANYA kalau package-lock.json berubah
if ! cmp -s package-lock.json ~/wav-lock-prev; then
  echo "    package-lock.json berubah: npm ci"
  npm ci --omit=dev --no-audit --no-fund
fi
pm2 restart "$FE_PM2" >/dev/null
sleep 6

code="$(curl -s -o /dev/null -m 10 -w '%{http_code}' "http://localhost:$FE_PORT" || true)"
code="${code:-000}"
if [ "$code" != "200" ]; then
  echo "!! Frontend tidak sehat (HTTP $code)"
  rollback
fi
trap - ERR
echo "    Frontend OK (HTTP $code)"
pm2 save >/dev/null
EOF

# ---------------------------------------------------------------- Cek akhir
echo
echo "==> Cek dari luar"
echo "    $API_URL -> $(curl -s -o /dev/null -m 15 -w '%{http_code}' "$API_URL" || echo gagal) (normal: 401)"
echo "    $SITE_URL -> $(curl -s -o /dev/null -m 15 -w '%{http_code}' "$SITE_URL" || echo gagal) (normal: 200)"
echo
echo "Selesai. Buka situs di incognito (Ctrl+F5) dan tes fitur yang baru diubah."