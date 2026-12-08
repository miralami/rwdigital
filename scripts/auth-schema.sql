-- Better Auth tables (emailAndPassword + admin plugin), dialek PostgreSQL (Supabase).
-- Berbasis: npx @better-auth/cli generate --config src/lib/server/auth.ts
-- Terapkan dengan: npm run db:auth  (atau otomatis lewat npm run db:setup)
-- Selaraskan dengan src/lib/server/auth.ts bila plugin berubah.
-- Kolom camelCase WAJIB diberi tanda kutip: Postgres melipat nama tanpa kutip
-- menjadi huruf kecil, sedangkan Better Auth mengacunya persis seperti di bawah.

create table if not exists "user" (
  "id" varchar(36) not null primary key,
  "name" varchar(255) not null,
  "email" varchar(255) not null unique,
  "emailVerified" boolean not null default false,
  "image" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  "role" varchar(255),
  "banned" boolean default false,
  "banReason" text,
  "banExpires" timestamptz
);

create table if not exists "session" (
  "id" varchar(36) not null primary key,
  "expiresAt" timestamptz not null,
  "token" varchar(255) not null unique,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" varchar(36) not null references "user" ("id") on delete cascade,
  "impersonatedBy" text
);

create table if not exists "account" (
  "id" varchar(36) not null primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" varchar(36) not null references "user" ("id") on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  "scope" text,
  "password" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists "verification" (
  "id" varchar(36) not null primary key,
  "identifier" varchar(255) not null,
  "value" text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create index if not exists "session_userId_idx" on "session" ("userId");
create index if not exists "account_userId_idx" on "account" ("userId");
create index if not exists "verification_identifier_idx" on "verification" ("identifier");

-- Supabase membuka schema `public` lewat API PostgREST. Aplikasi ini tidak
-- memakai PostgREST (semua akses lewat koneksi Postgres di server), jadi RLS
-- dinyalakan tanpa policy: anon key tidak bisa membaca satu baris pun.
alter table "user" enable row level security;
alter table "session" enable row level security;
alter table "account" enable row level security;
alter table "verification" enable row level security;
