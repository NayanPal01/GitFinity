BEGIN;

ALTER TABLE gitfinity.profiles
  ADD COLUMN display_name varchar(64) NOT NULL DEFAULT '',
  ADD COLUMN profession varchar(80) NOT NULL DEFAULT '',
  ADD COLUMN location varchar(80) NOT NULL DEFAULT '',
  ADD COLUMN availability varchar(40) NOT NULL DEFAULT '',
  ADD COLUMN skills text[] NOT NULL DEFAULT '{}' CHECK (cardinality(skills) <= 12),
  ADD COLUMN website varchar(500) NOT NULL DEFAULT '',
  ADD COLUMN linkedin varchar(500) NOT NULL DEFAULT '',
  ADD COLUMN show_github boolean NOT NULL DEFAULT false,
  ADD COLUMN avatar jsonb,
  ADD COLUMN revision uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT profile_avatar_valid CHECK (
    avatar IS NULL OR (
      avatar ?& ARRAY['style','hair','hoodie','skin'] AND
      (avatar - ARRAY['style','hair','hoodie','skin']) = '{}'::jsonb AND
      avatar->'style' IN ('0','1','2','3') AND avatar->'hair' IN ('0','1','2','3','4','5') AND
      avatar->'skin' IN ('0','1','2','3','4','5') AND avatar->'hoodie' IN ('0','1','2','3','4','5')
    )
  );

-- A NULL digest selects visitor mode. Never serialize a whole profile or account row.
CREATE FUNCTION gitfinity.read_profile(digest text, requested text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT jsonb_build_object(
    'handle', p.handle, 'displayName', p.display_name, 'profession', p.profession,
    'location', p.location, 'bio', p.bio, 'availability', p.availability,
    'skills', p.skills, 'website', p.website, 'linkedin', p.linkedin, 'avatar', p.avatar,
    'github', CASE WHEN p.show_github THEN a.login END
  ) || CASE WHEN digest IS NULL THEN '{}'::jsonb
    ELSE jsonb_build_object('revision', p.revision, 'isPublic', p.is_public) END
  FROM gitfinity.profiles p
  JOIN gitfinity.github_accounts a USING (user_id)
  WHERE CASE WHEN digest IS NULL THEN p.is_public AND p.handle = requested
    ELSE p.user_id = (SELECT user_id FROM gitfinity.sessions WHERE token_hash = digest AND expires_at > now()) END
$$;

CREATE FUNCTION gitfinity.edit_profile(digest text, expected uuid, changes jsonb)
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
  RETURN gitfinity.read_profile(digest, NULL);
END;
$$;

REVOKE ALL ON FUNCTION gitfinity.read_profile(text,text), gitfinity.edit_profile(text,uuid,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION gitfinity.read_profile(text,text), gitfinity.edit_profile(text,uuid,jsonb) TO gitfinity_api;
COMMIT;
