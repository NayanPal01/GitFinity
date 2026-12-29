BEGIN;

CREATE SCHEMA IF NOT EXISTS "gitfinity";

CREATE TABLE "gitfinity"."users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gitfinity"."profiles" (
    "user_id" UUID NOT NULL,
    "handle" VARCHAR(32) NOT NULL,
    "bio" VARCHAR(500) NOT NULL DEFAULT '',
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id"),
    CONSTRAINT "profiles_handle_format" CHECK ("handle" ~ '^[a-z0-9][a-z0-9_-]{2,31}$')
);

CREATE UNIQUE INDEX "profiles_handle_key" ON "gitfinity"."profiles"("handle");
ALTER TABLE "gitfinity"."profiles" ADD CONSTRAINT "profiles_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "gitfinity"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- No application role may see rows until authentication and policies are introduced.
ALTER TABLE "gitfinity"."users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "gitfinity"."profiles" ENABLE ROW LEVEL SECURITY;

COMMIT;
