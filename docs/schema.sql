-- Serviette bleue — schéma MySQL (phase 2, à importer via phpMyAdmin sur IONOS)
-- Ébauche : reprend exactement la structure de data/seed.json.
-- Moteur InnoDB, encodage utf8mb4 (accents et émojis dans les notes).

SET NAMES utf8mb4;

-- Abonnés de l'application (comptes)
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(190) NOT NULL UNIQUE,
  name          VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,           -- password_hash() PHP
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Proches (chaque proche appartient à un abonné)
CREATE TABLE people (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id  INT UNSIGNED NOT NULL,
  name      VARCHAR(100) NOT NULL,
  relation  VARCHAR(100) NOT NULL DEFAULT '',
  category  ENUM('famille','amis','collegues','autres') NOT NULL DEFAULT 'amis',
  color     CHAR(7) NOT NULL DEFAULT '#3FC1C9',
  notes     TEXT,
  user_id   INT UNSIGNED NULL,                     -- si le proche est lui-même abonné (pour lui cacher ses idées)
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)  REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Couples et groupes
CREATE TABLE `groups` (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id  INT UNSIGNED NOT NULL,
  name      VARCHAR(100) NOT NULL,
  kind      ENUM('couple','groupe') NOT NULL DEFAULT 'couple',
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE group_members (
  group_id  INT UNSIGNED NOT NULL,
  person_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (group_id, person_id),
  FOREIGN KEY (group_id)  REFERENCES `groups`(id) ON DELETE CASCADE,
  FOREIGN KEY (person_id) REFERENCES people(id)   ON DELETE CASCADE
) ENGINE=InnoDB;

-- Dates (anniversaires, fêtes, dates perso) d'un proche OU d'un groupe
CREATE TABLE dates (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  person_id   INT UNSIGNED NULL,
  group_id    INT UNSIGNED NULL,
  label       VARCHAR(100) NOT NULL,
  kind        ENUM('anniversaire','fete','custom') NOT NULL DEFAULT 'anniversaire',
  day         TINYINT UNSIGNED NOT NULL,
  month       TINYINT UNSIGNED NOT NULL,
  year        SMALLINT UNSIGNED NULL,
  recurring   BOOLEAN NOT NULL DEFAULT TRUE,
  remind_days SMALLINT UNSIGNED NOT NULL DEFAULT 14,
  FOREIGN KEY (person_id) REFERENCES people(id)   ON DELETE CASCADE,
  FOREIGN KEY (group_id)  REFERENCES `groups`(id) ON DELETE CASCADE,
  CHECK (person_id IS NOT NULL OR group_id IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Idées de cadeaux (une idée peut viser plusieurs proches)
CREATE TABLE ideas (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id   INT UNSIGNED NOT NULL,
  title      VARCHAR(200) NOT NULL,
  price      DECIMAL(8,2) NULL,
  url        VARCHAR(500) NOT NULL DEFAULT '',
  note       TEXT,
  created_at DATE NOT NULL,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE idea_recipients (
  idea_id   INT UNSIGNED NOT NULL,
  person_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (idea_id, person_id),
  FOREIGN KEY (idea_id)   REFERENCES ideas(id)  ON DELETE CASCADE,
  FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Cadeaux offerts (plusieurs destinataires = cadeau commun / de couple)
CREATE TABLE gifts (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id   INT UNSIGNED NOT NULL,
  title      VARCHAR(200) NOT NULL,
  given_on   DATE NOT NULL,
  occasion   VARCHAR(60) NOT NULL DEFAULT '',
  price      DECIMAL(8,2) NULL,
  given_with VARCHAR(200) NOT NULL DEFAULT '',     -- co-offrants
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE gift_recipients (
  gift_id   INT UNSIGNED NOT NULL,
  person_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (gift_id, person_id),
  FOREIGN KEY (gift_id)   REFERENCES gifts(id)  ON DELETE CASCADE,
  FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Partage : un abonné donne accès (tout ou partie) à un autre abonné
CREATE TABLE shares (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id      INT UNSIGNED NOT NULL,              -- celui qui partage
  member_email  VARCHAR(190) NOT NULL,              -- invité (compte créé ou non)
  member_id     INT UNSIGNED NULL,                  -- rempli quand l'invitation est acceptée
  member_name   VARCHAR(100) NOT NULL,
  role          ENUM('lecture','edition') NOT NULL DEFAULT 'lecture',
  inc_ideas     BOOLEAN NOT NULL DEFAULT TRUE,
  inc_gifts     BOOLEAN NOT NULL DEFAULT FALSE,
  inc_dates     BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (owner_id)  REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE share_people (
  share_id  INT UNSIGNED NOT NULL,
  person_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (share_id, person_id),
  FOREIGN KEY (share_id)  REFERENCES shares(id) ON DELETE CASCADE,
  FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE share_groups (
  share_id INT UNSIGNED NOT NULL,
  group_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (share_id, group_id),
  FOREIGN KEY (share_id) REFERENCES shares(id)   ON DELETE CASCADE,
  FOREIGN KEY (group_id) REFERENCES `groups`(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Règle d'or à appliquer dans l'API PHP (pas seulement dans l'interface) :
-- une idée n'est JAMAIS renvoyée à un abonné qui figure parmi ses destinataires
-- (people.user_id = abonné connecté).
