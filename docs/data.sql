-- +goose Up
-- Table: whistleblowing_cases
CREATE TABLE IF NOT EXISTS whistleblowing_cases (
    case_id VARCHAR(36) NOT NULL PRIMARY KEY,
    reporter_token VARCHAR(64) NOT NULL,
    status ENUM('New', 'Acknowledged', 'Investigating', 'Closed') NOT NULL DEFAULT 'New',
    category VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cms_user_id INT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table: case_reports (Stores ENCRYPTED content)
CREATE TABLE IF NOT EXISTS case_reports (
    report_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    case_id VARCHAR(36) NOT NULL,
    encrypted_narrative TEXT NOT NULL,
    FOREIGN KEY (case_id) REFERENCES whistleblowing_cases(case_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table: cms_users
CREATE TABLE IF NOT EXISTS cms_users (
    user_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'Investigator') NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- +goose Down
DROP TABLE IF EXISTS case_reports;
DROP TABLE IF EXISTS whistleblowing_cases;
DROP TABLE IF EXISTS cms_users;