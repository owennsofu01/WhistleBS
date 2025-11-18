Sure! Based on your previous setup with **users, officers, departments, and reports**, here’s a clean **PostgreSQL schema** for your WhistleBS backend. I’ll include the foreign key relationships and status history.

---

### **1️⃣ Departments Table**

```sql
CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);
```

---

### **2️⃣ Users Table**

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin','officer'))
);
```

---

### **3️⃣ Officers Table**

```sql
CREATE TABLE officers (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    department_id INT NOT NULL REFERENCES departments(id) ON DELETE SET NULL,
    is_available BOOLEAN DEFAULT TRUE
);
```

> **Explanation**: Each officer is linked to a user and belongs to a department. `is_available` helps assign reports.

---

### **4️⃣ Reports Table**

```sql
CREATE TABLE reports (
    id SERIAL PRIMARY KEY,
   
    description TEXT NOT NULL,
    category VARCHAR(100),
    anonymous BOOLEAN DEFAULT FALSE,
    name VARCHAR(100),          -- complainant name if not anonymous
    email VARCHAR(100),         -- complainant email if not anonymous
    person_involved VARCHAR(100),
    tracking_number VARCHAR(50) NOT NULL UNIQUE,
    assigned_officer_id INT REFERENCES officers(id) ON DELETE SET NULL,
    department_id INT REFERENCES departments(id) ON DELETE SET NULL,
    status VARCHAR(50) DEFAULT 'Submitted',
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

### **5️⃣ Files Table** (Evidence for reports)

```sql
CREATE TABLE report_files (
    id SERIAL PRIMARY KEY,
    report_id INT REFERENCES reports(id) ON DELETE CASCADE,
    name VARCHAR(255),
    type VARCHAR(50), -- image, audio, video
    url TEXT
);
```

---

### **6️⃣ Status History Table**

```sql
CREATE TABLE status_history (
    id SERIAL PRIMARY KEY,
    report_id INT REFERENCES reports(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL,
    updated_by INT REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### **Relationships Summary**

* **Users → Officers**: 1-to-1 (officer info stored separately).
* **Departments → Officers**: 1-to-many (each officer belongs to a department).
* **Officers → Reports**: 1-to-many (assigned officer handles many reports).
* **Reports → Files**: 1-to-many (a report can have multiple evidence files).
* **Reports → Status History**: 1-to-many (track all updates to a report).

---

If you want, I can also **write the queries to insert an admin, sample departments, and officers** so you can test immediately.

Do you want me to do that?
