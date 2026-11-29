-- Cronella — esquema inicial (EP 01)
-- Dados ficam vinculados a uma sessão de demonstração anônima.

CREATE TABLE demo_sessions (
    id            UUID PRIMARY KEY,
    created_at    TIMESTAMPTZ NOT NULL,
    last_seen_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_demo_sessions_last_seen ON demo_sessions (last_seen_at);

CREATE TABLE products (
    id            UUID PRIMARY KEY,
    session_id    UUID NOT NULL REFERENCES demo_sessions (id) ON DELETE CASCADE,
    name          VARCHAR(80)  NOT NULL,
    brand         VARCHAR(60),
    category      VARCHAR(20)  NOT NULL CHECK (category IN ('HYDRATION', 'NUTRITION', 'RECONSTRUCTION')),
    instructions  VARCHAR(600),
    photo_key     VARCHAR(80),
    photo_type    VARCHAR(30),
    created_at    TIMESTAMPTZ NOT NULL,
    updated_at    TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_products_session ON products (session_id, created_at);

CREATE TABLE routine_plans (
    id            UUID PRIMARY KEY,
    session_id    UUID NOT NULL UNIQUE REFERENCES demo_sessions (id) ON DELETE CASCADE,
    start_date    DATE NOT NULL,
    weeks         SMALLINT NOT NULL CHECK (weeks BETWEEN 1 AND 8),
    created_at    TIMESTAMPTZ NOT NULL,
    updated_at    TIMESTAMPTZ NOT NULL
);

CREATE TABLE wash_days (
    plan_id       UUID NOT NULL REFERENCES routine_plans (id) ON DELETE CASCADE,
    day_of_week   SMALLINT NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    PRIMARY KEY (plan_id, day_of_week)
);

CREATE TABLE routine_sessions (
    id            UUID PRIMARY KEY,
    plan_id       UUID NOT NULL REFERENCES routine_plans (id) ON DELETE CASCADE,
    session_date  DATE NOT NULL,
    category      VARCHAR(20) CHECK (category IN ('HYDRATION', 'NUTRITION', 'RECONSTRUCTION')),
    product_id    UUID REFERENCES products (id) ON DELETE SET NULL,
    reason        VARCHAR(200) NOT NULL,
    manual        BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at  TIMESTAMPTZ,
    UNIQUE (plan_id, session_date)
);

CREATE INDEX idx_routine_sessions_plan_date ON routine_sessions (plan_id, session_date);
