BEGIN;

CREATE TABLE gitfinity.github_accounts (
  github_id bigint PRIMARY KEY CHECK (github_id > 0),
  user_id uuid NOT NULL UNIQUE REFERENCES gitfinity.users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  login varchar(100) NOT NULL
);
CREATE TABLE gitfinity.sessions (
  token_hash varchar(64) PRIMARY KEY CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid NOT NULL REFERENCES gitfinity.users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  expires_at timestamptz(3) NOT NULL
);
CREATE INDEX sessions_user_id_idx ON gitfinity.sessions(user_id);
CREATE INDEX sessions_expires_at_idx ON gitfinity.sessions(expires_at);

ALTER TABLE gitfinity.github_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE gitfinity.sessions ENABLE ROW LEVEL SECURITY;

-- Only the API verifies GitHub identity. Serialize simultaneous logins for the same ID.
CREATE FUNCTION gitfinity.start_session(provider_id bigint, provider_login text, new_hash text, old_hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE account uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(provider_id);
  SELECT user_id INTO account FROM gitfinity.github_accounts WHERE github_id = provider_id;
  IF account IS NULL THEN
    INSERT INTO gitfinity.users DEFAULT VALUES RETURNING id INTO account;
    INSERT INTO gitfinity.github_accounts VALUES (provider_id, account, provider_login);
  ELSE
    UPDATE gitfinity.github_accounts SET login = provider_login WHERE github_id = provider_id;
  END IF;
  DELETE FROM gitfinity.sessions WHERE token_hash = old_hash OR expires_at <= now();
  INSERT INTO gitfinity.sessions VALUES (new_hash, account, now() + interval '168 hours');
  RETURN true;
END;
$$;

CREATE FUNCTION gitfinity.session_user(digest text)
RETURNS TABLE(login varchar, handle varchar)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT a.login, p.handle FROM gitfinity.sessions s
    JOIN gitfinity.github_accounts a USING (user_id)
    LEFT JOIN gitfinity.profiles p USING (user_id)
    WHERE s.token_hash = digest AND s.expires_at > now()
$$;

CREATE FUNCTION gitfinity.claim_handle(digest text, requested text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE account uuid;
BEGIN
  SELECT user_id INTO account FROM gitfinity.sessions
    WHERE token_hash = digest AND expires_at > now() FOR UPDATE;
  IF account IS NULL THEN RETURN 'expired'; END IF;
  INSERT INTO gitfinity.profiles(user_id, handle) VALUES (account, requested)
    ON CONFLICT DO NOTHING;
  IF FOUND THEN RETURN 'created'; END IF;
  IF EXISTS (SELECT 1 FROM gitfinity.profiles WHERE user_id = account) THEN
    RETURN 'already_set';
  END IF;
  RETURN 'taken';
END;
$$;

CREATE FUNCTION gitfinity.end_session(digest text)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  WITH removed AS (DELETE FROM gitfinity.sessions WHERE token_hash = digest RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM removed)
$$;

REVOKE ALL ON FUNCTION gitfinity.start_session(bigint,text,text,text),
  gitfinity.session_user(text), gitfinity.claim_handle(text,text), gitfinity.end_session(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION gitfinity.start_session(bigint,text,text,text),
  gitfinity.session_user(text), gitfinity.claim_handle(text,text), gitfinity.end_session(text) TO gitfinity_api;
COMMIT;
