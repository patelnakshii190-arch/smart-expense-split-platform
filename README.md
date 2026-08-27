# 💰 SplitSmart - Smart Expense Split & Group Payment Platform

SplitSmart is a full-stack, enterprise-grade web application built for groups of friends, housemates, travel partners, and teams to record shared expenses, calculate individual net balances, and minimize the total number of payment transactions required to settle all debts.

---

## 🚀 Features & Capabilities

- **🔐 Authentication & User Profiles**: Secure JWT-based registration and login with custom preferred currency selection.
- **🇮🇳 Default INR (₹) Currency**: Native Indian Rupee support with Indian locale number formatting (`en-IN`), plus multi-currency support for USD ($), EUR (€), GBP (£), AED (د.إ), SGD (S$), JPY (¥), CAD ($), and AUD ($).
- **👥 Group Workspace Management**: Create groups for Trips, Housemates, Events, Projects, or Custom events with instant **6-character Invite Codes**.
- **⚡ Multi-Mode Expense Split Engine**:
  - **Equal Split**: Evenly divides total expenses among all or selected members.
  - **Exact Amounts**: Specify custom dollar/rupee amounts per member.
  - **Percentage Split**: Assign percentage shares per member (validated to 100%).
  - **Shares/Ratios**: Split by weighted share units (e.g., 2 shares vs 1 share).
- **🧠 Min-Cash-Flow Debt Simplification Algorithm ($O(N \log N)$)**:
  - Automatically computes member net balances ($\text{Paid} - \text{Owed}$).
  - Minimizes $N(N-1)$ potential debt pairs down to at most $N-1$ direct payment transfers.
- **💳 Settlement Payment Tracker**: Record payments between members with prefilled 1-click **"Settle Up"** actions.
- **📊 Visual Analytics**: Category spending Donut Charts and Spender Leaderboard Bar Charts (powered by Recharts).
- **📥 CSV Export**: Export full group expense logs directly to CSV files for record-keeping.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React Icons, Recharts, React Router v6, Axios.
- **Backend**: Node.js, Express JS, JWT Authentication, Bcrypt password encryption.
- **Database**: Pure JavaScript JSON file-backed database engine with atomic file syncing.

---

## 📁 Directory Structure

```
Smart Expense Split & Group Payment Platform/
├── backend/
│   ├── src/
│   │   ├── middleware/     # JWT Auth middleware
│   │   ├── routes/         # Auth, Groups, Expenses, Settlements, Analytics APIs
│   │   ├── utils/          # Debt Simplification Engine (min cash-flow)
│   │   ├── db.js           # Database engine & persistence
│   │   └── server.js       # Express server entry point
│   ├── data.json           # Database storage file
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, Footer, Modals (Add Expense, Settle Up, Create/Join Group)
│   │   ├── context/        # AuthContext & Currency Provider
│   │   ├── pages/          # Login, Register, Dashboard, Group Detail, NotFound
│   │   ├── services/       # Axios API client
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── start.bat               # Windows 1-click startup script
└── README.md
```

---

## ⚡ Quick Start & Installation

### 1. Install Dependencies
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Run the Application

#### Start Backend Server (Port 5000):
```bash
cd backend
npm start
```

#### Start Frontend Web App (Port 3000):
```bash
cd frontend
npm run dev
```

Open your browser and navigate to **`http://localhost:3000`**.

---

## 📄 License
Licensed under the MIT License.
