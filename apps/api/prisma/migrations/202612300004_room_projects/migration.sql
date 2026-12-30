BEGIN;

CREATE TABLE gitfinity.profile_projects (
  user_id uuid NOT NULL REFERENCES gitfinity.profiles(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  slot smallint NOT NULL CHECK (slot BETWEEN 1 AND 3),
  title varchar(60) NOT NULL CHECK (btrim(title) <> ''),
  description varchar(300) NOT NULL CHECK (btrim(description) <> ''),
  repository varchar(500) NOT NULL CHECK (repository = '' OR repository LIKE 'https://%'),
  demo varchar(500) NOT NULL CHECK (demo = '' OR demo LIKE 'https://%'),
  PRIMARY KEY (user_id, slot)
);

ALTER TABLE gitfinity.profile_projects ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION gitfinity.read_profile(digest text, requested text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT jsonb_build_object(
    'handle', p.handle, 'displayName', p.display_name, 'profession', p.profession,
    'location', p.location, 'bio', p.bio, 'availability', p.availability,
    'skills', p.skills, 'website', p.website, 'linkedin', p.linkedin, 'avatar', p.avatar,
    'projects', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'title', pr.title, 'description', pr.description, 'repository', pr.repository, 'demo', pr.demo
      ) ORDER BY pr.slot)
      FROM gitfinity.profile_projects pr WHERE pr.user_id = p.user_id
    ), '[]'::jsonb),
    'github', CASE WHEN p.show_github THEN a.login END
  ) || CASE WHEN digest IS NULL THEN '{}'::jsonb
    ELSE jsonb_build_object('revision', p.revision, 'isPublic', p.is_public) END
  FROM gitfinity.profiles p
  JOIN gitfinity.github_accounts a USING (user_id)
  WHERE CASE WHEN digest IS NULL THEN p.is_public AND p.handle = requested
    ELSE p.user_id = (SELECT user_id FROM gitfinity.sessions WHERE token_hash = digest AND expires_at > now()) END
$$;

CREATE OR REPLACE FUNCTION gitfinity.edit_profile(digest text, expected uuid, changes jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE owner_id uuid;
BEGIN
  SELECT user_id INTO owner_id FROM gitfinity.sessions
    WHERE token_hash = digest AND expires_at > now() FOR UPDATE;
  IF owner_id IS NULL THEN RETURN NULL; END IF;

  UPDATE gitfinity.profiles SET
    display_name = coalesce(changes->>'displayName', display_name),
    profession = coalesce(changes->>'profession', profession),
    bio = coalesce(changes->>'bio', bio),
    location = coalesce(changes->>'location', location),
    availability = coalesce(changes->>'availability', availability),
    skills = CASE WHEN changes ? 'skills' THEN ARRAY(SELECT jsonb_array_elements_text(changes->'skills')) ELSE skills END,
    website = coalesce(changes->>'website', website),
    linkedin = coalesce(changes->>'linkedin', linkedin),
    show_github = coalesce((changes->>'showGithub')::boolean, show_github),
    avatar = coalesce(changes->'avatar', avatar),
    is_public = coalesce((changes->>'isPublic')::boolean, is_public),
    updated_at = now(), revision = gen_random_uuid()
  WHERE user_id = owner_id AND revision = expected;
  IF NOT FOUND THEN RETURN '{"error":"conflict"}'::jsonb; END IF;
  -- The profile revision above serializes all edits, including reorders and removals.
  IF changes ? 'projects' THEN
    DELETE FROM gitfinity.profile_projects WHERE user_id = owner_id;
    INSERT INTO gitfinity.profile_projects(user_id, slot, title, description, repository, demo)
      SELECT owner_id, n, item->>'title', item->>'description', item->>'repository', item->>'demo'
      FROM jsonb_array_elements(changes->'projects') WITH ORDINALITY AS items(item, n);
  END IF;
  RETURN gitfinity.read_profile(digest, NULL);
END;
$$;

REVOKE ALL ON FUNCTION gitfinity.read_profile(text,text), gitfinity.edit_profile(text,uuid,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION gitfinity.read_profile(text,text), gitfinity.edit_profile(text,uuid,jsonb) TO gitfinity_api;
COMMIT;
