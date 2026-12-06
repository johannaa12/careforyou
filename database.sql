CREATE DATABASE IF NOT EXISTS campuscare;
USE campuscare;

CREATE TABLE IF NOT EXISTS services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  icon VARCHAR(30) DEFAULT '✚',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  service_id INT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  notes TEXT,
  status ENUM('Pending','Confirmed','Completed','Cancelled') DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_appointment_service FOREIGN KEY (service_id) REFERENCES services(id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  subject VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO services (name, description, icon)
SELECT * FROM (
  SELECT 'General Consultation', 'Talk with a healthcare professional about common health concerns and next steps.', '🩺'
  UNION ALL SELECT 'Health Screening', 'Routine checks that help you stay informed about your general wellbeing.', '🧪'
  UNION ALL SELECT 'Vaccination', 'Learn about available vaccinations and arrange a visit with the care team.', '💉'
  UNION ALL SELECT 'Wellness Guidance', 'Get practical guidance for healthy habits, prevention, and everyday wellbeing.', '🌿'
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM services);