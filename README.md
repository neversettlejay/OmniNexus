# OmniNexus Marketplace

Welcome to the **OmniNexus Marketplace** repository! This is a highly modular, enterprise-grade, microservice architecture natively spanning modern frontend web tooling, multiple specialized backend APIs, headless CMS delivery, and robust Relational Database scaffolding.

---

## 🏛️ System Architecture

OmniNexus separates its domain logic aggressively to leverage the native strengths of different enterprise languages:

### 1. The React Brain (Frontend)
- **Framework**: Vite + React
- **Purpose**: Acts as the master orchestrator. Instead of letting one backend render the HTML, React independently queries Laravel for Authentication, queries C# for Products and Cart calculations, and queries Drupal for Banners and Articles.
- **Port**: `5173`

### 2. Laravel Security & Auth (Backend 1)
- **Language**: PHP (Laravel 11)
- **Purpose**: Natively processes User Registration, secure JWT Token issuance, stateful Sessions, and Password encryption. All frontend requests seeking user isolation pass through here first.
- **Port**: `8000`

### 3. C# Commerce Engine (Backend 2)
- **Language**: .NET Core 8 (C#)
- **Purpose**: The absolute mathematical source of truth. Handles `Products`, heavy `Cart` value aggregation algorithms, calculates dynamic SOAP distance queries to `Purolator` for shipping tiers, and processes strict `Stripe PaymentIntents` for order finalization.
- **Port**: `5000`

### 4. Drupal Headless CMS (Content Data)
- **Framework**: Drupal 10 (PHP)
- **Purpose**: A pure "Data Bucket" content repository. React pings the `JSON:API` exposed by Drupal to fetch dynamically configured 'Homepage Banners' and long-form rich-text 'Articles' managed by non-technical marketing users.
- **Port**: `9000`

### 5. Dual Relational Databases
- **MSSQL (SQL Server 2022)**: Master Database storing Users (via Laravel mappings), Carts, Orders, and Products (Port `1433`).
- **MySQL (Version 8)**: Dedicated specifically to running the massive internal overhead required by the Drupal CMS architecture (Port `3306`).

---

## 🚀 How to Boot OmniNexus

We heavily utilize internal **Docker Networks** so the databases and APIs can perfectly detect each other without firewall blocks.

To start everything simultaneously, use the master script:

```bash
chmod +x start.sh
./start.sh
```
*(Alternatively natively run: `docker compose up --build -d`)*

### Live Environment Map
Once booted, your network maps seamlessly to the following URLs:

| Service | Protocol | Local URL |
| :--- | :--- | :--- |
| **React Storefront** | UI | [http://localhost:5173](http://localhost:5173) |
| **Laravel API** | API | [http://localhost:8000/api](http://localhost:8000/api) |
| **C# Commerce API** | API | [http://localhost:5000/api](http://localhost:5000/api) |
| **Drupal CMS Admin** | UI | [http://localhost:9000/admin/content](http://localhost:9000/admin/content) |

> [!TIP]
> **View Real-Time Logs:** To watch network requests bounce between your frontend and APIs live, run:
> `docker compose logs -f`

---

## ☁️ Third-Party Portals & Dashboards

Because OmniNexus interfaces deeply with modern financial and logistical tracking algorithms, you will regularly need to interact with external dashboards to verify testing behavior:

* **Stripe Dashboard (Payments Verification):**
  [https://dashboard.stripe.com/test/dashboard](https://dashboard.stripe.com/acct_1TIctU0wYbM7aasz/test/dashboard)
  > Use this to verify that $1200 React test purchases natively appear as processed and completely fulfilled internal transactions.

* **Purolator E-Ship Dashboard (Logistics):**
  [https://ship.purolator.com/developer/dashboard](https://ship.purolator.com/developer/dashboard)
  > Monitor XML SOAP usage, Sandbox configurations, and distance calculation failures.

* **Headless CMS Editor (Content):**
  [http://localhost:9000/admin/content](http://localhost:9000/admin/content)
  > Used exclusively for generating new Homepage Banners or full-page Articles. Changes here natively bypass the databases and instantly reflect inside the React App UI on refresh!
