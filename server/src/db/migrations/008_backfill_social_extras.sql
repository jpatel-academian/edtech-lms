-- DATA migration (the previous files changed structure; this one only fixes existing rows).

-- Give every existing user a username.
UPDATE users SET username = generate_username(name) WHERE username IS NULL;

-- Re-save every post so the sync trigger extracts its hashtags and mentions.
UPDATE posts SET title = title;
