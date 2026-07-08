-- ============================================================
-- AI Clean City Co-Pilot — MySQL Schema
-- Target: MySQL 8+ / Aiven MySQL
-- ============================================================

CREATE DATABASE IF NOT EXISTS clean_city_copilot
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE clean_city_copilot;

-- ------------------------------------------------------------
-- USERS  (citizens, officers, admins)
-- ------------------------------------------------------------
CREATE TABLE users (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(120)  NOT NULL,
  email           VARCHAR(160)  NOT NULL UNIQUE,
  password_hash   VARCHAR(255)  NOT NULL,
  phone           VARCHAR(20)   NULL,
  role            ENUM('citizen','officer','admin') NOT NULL DEFAULT 'citizen',
  ward_id         INT UNSIGNED  NULL,
  avatar_url      VARCHAR(500)  NULL,
  is_active       TINYINT(1)    NOT NULL DEFAULT 1,
  created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                 ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_ward (ward_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- WARDS  (city administrative zones, used by prediction engine)
-- ------------------------------------------------------------
CREATE TABLE wards (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(120) NOT NULL,
  city            VARCHAR(120) NOT NULL,
  population      INT UNSIGNED NULL,
  center_lat      DECIMAL(10,7) NULL,
  center_lng      DECIMAL(10,7) NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

ALTER TABLE users
  ADD CONSTRAINT fk_users_ward FOREIGN KEY (ward_id) REFERENCES wards(id)
  ON DELETE SET NULL;

-- ------------------------------------------------------------
-- COMPLAINTS
-- ------------------------------------------------------------
CREATE TABLE complaints (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id           BIGINT UNSIGNED NOT NULL,
  ward_id           INT UNSIGNED NULL,
  category          ENUM('garbage','plastic_waste','smoke','broken_road',
                          'waterlogging','illegal_dumping','other') NOT NULL,
  description       TEXT NULL,
  ai_confidence     DECIMAL(5,2) NULL,          -- e.g. 97.00 (%)
  ai_severity       ENUM('low','medium','high','critical') NULL,
  status            ENUM('pending','under_review','team_assigned',
                          'resolved','rejected') NOT NULL DEFAULT 'pending',
  is_duplicate_of   BIGINT UNSIGNED NULL,        -- points to original complaint
  is_fake           TINYINT(1) NOT NULL DEFAULT 0,
  support_count     INT UNSIGNED NOT NULL DEFAULT 0,
  latitude          DECIMAL(10,7) NOT NULL,
  longitude         DECIMAL(10,7) NOT NULL,
  address_text      VARCHAR(255) NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                               ON UPDATE CURRENT_TIMESTAMP,
  resolved_at       DATETIME NULL,
  CONSTRAINT fk_complaints_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_complaints_ward FOREIGN KEY (ward_id) REFERENCES wards(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_complaints_duplicate FOREIGN KEY (is_duplicate_of)
    REFERENCES complaints(id) ON DELETE SET NULL,
  INDEX idx_complaints_status (status),
  INDEX idx_complaints_category (category),
  INDEX idx_complaints_ward (ward_id),
  INDEX idx_complaints_location (latitude, longitude),
  INDEX idx_complaints_created (created_at)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- COMPLAINT IMAGES  (one complaint can have multiple images)
-- ------------------------------------------------------------
CREATE TABLE complaint_images (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  complaint_id    BIGINT UNSIGNED NOT NULL,
  image_url       VARCHAR(500) NOT NULL,        -- Cloudinary URL
  image_hash      VARCHAR(64)  NULL,            -- perceptual hash for duplicate/fake detection
  is_primary      TINYINT(1) NOT NULL DEFAULT 1,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_images_complaint FOREIGN KEY (complaint_id)
    REFERENCES complaints(id) ON DELETE CASCADE,
  INDEX idx_images_hash (image_hash)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- COMPLAINT SUPPORT  (citizens "supporting" an existing/duplicate complaint)
-- ------------------------------------------------------------
CREATE TABLE complaint_support (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  complaint_id    BIGINT UNSIGNED NOT NULL,
  user_id         BIGINT UNSIGNED NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_support_complaint FOREIGN KEY (complaint_id)
    REFERENCES complaints(id) ON DELETE CASCADE,
  CONSTRAINT fk_support_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_support_once (complaint_id, user_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- PREDICTIONS  (AI prediction engine output per ward/category)
-- ------------------------------------------------------------
CREATE TABLE predictions (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ward_id           INT UNSIGNED NOT NULL,
  category          ENUM('garbage_overflow','illegal_dumping',
                          'high_pollution','road_damage') NOT NULL,
  probability        DECIMAL(5,2) NOT NULL,     -- 0.00 - 100.00
  risk_level        ENUM('low','medium','high','critical') NOT NULL,
  factors_json       JSON NULL,                  -- weather, festival, trend inputs used
  predicted_for_date DATE NOT NULL,
  created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_predictions_ward FOREIGN KEY (ward_id) REFERENCES wards(id)
    ON DELETE CASCADE,
  INDEX idx_predictions_ward_date (ward_id, predicted_for_date),
  INDEX idx_predictions_risk (risk_level)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- CLEANING TEAMS
-- ------------------------------------------------------------
CREATE TABLE cleaning_teams (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(120) NOT NULL,
  vehicle_number  VARCHAR(30)  NULL,
  capacity_kg     INT UNSIGNED NULL,
  ward_id         INT UNSIGNED NULL,
  current_lat     DECIMAL(10,7) NULL,
  current_lng     DECIMAL(10,7) NULL,
  status          ENUM('idle','on_route','offline') NOT NULL DEFAULT 'idle',
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_teams_ward FOREIGN KEY (ward_id) REFERENCES wards(id)
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- ASSIGNMENTS  (team <-> complaint, drives route optimization)
-- ------------------------------------------------------------
CREATE TABLE assignments (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  team_id         INT UNSIGNED NOT NULL,
  complaint_id    BIGINT UNSIGNED NOT NULL,
  assigned_by     BIGINT UNSIGNED NOT NULL,     -- officer/admin user id
  route_order     INT UNSIGNED NULL,            -- sequence within the optimized route
  status          ENUM('assigned','in_progress','completed','cancelled')
                   NOT NULL DEFAULT 'assigned',
  assigned_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at    DATETIME NULL,
  CONSTRAINT fk_assign_team FOREIGN KEY (team_id) REFERENCES cleaning_teams(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_assign_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_assign_user FOREIGN KEY (assigned_by) REFERENCES users(id)
    ON DELETE CASCADE,
  INDEX idx_assign_status (status)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- NOTIFICATIONS
-- ------------------------------------------------------------
CREATE TABLE notifications (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         BIGINT UNSIGNED NOT NULL,
  title           VARCHAR(160) NOT NULL,
  message         VARCHAR(500) NOT NULL,
  type            ENUM('complaint_submitted','under_review','team_assigned',
                        'resolved','high_risk_alert','overflow_prediction',
                        'new_complaint') NOT NULL,
  related_complaint_id BIGINT UNSIGNED NULL,
  is_read         TINYINT(1) NOT NULL DEFAULT 0,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_notif_complaint FOREIGN KEY (related_complaint_id)
    REFERENCES complaints(id) ON DELETE SET NULL,
  INDEX idx_notif_user_read (user_id, is_read)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- AUDIT LOGS
-- ------------------------------------------------------------
CREATE TABLE audit_logs (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_user_id   BIGINT UNSIGNED NULL,
  action          VARCHAR(120) NOT NULL,        -- e.g. 'complaint.status.update'
  entity_type     VARCHAR(60)  NOT NULL,        -- 'complaint','user','team'...
  entity_id       BIGINT UNSIGNED NULL,
  meta_json       JSON NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_user FOREIGN KEY (actor_user_id) REFERENCES users(id)
    ON DELETE SET NULL,
  INDEX idx_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB;
