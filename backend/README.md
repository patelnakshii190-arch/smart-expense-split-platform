# SplitSmart Backend API

Express JS REST API server for user auth, group management, expense calculation, debt simplification, and settlement tracking.

## API Endpoints

### Auth
- `POST /api/auth/register` - Register user (`name`, `email`, `password`, `currency`)
- `POST /api/auth/login` - Login (`email`, `password`)
- `GET /api/auth/me` - Get current user profile (requires Bearer token)

### Groups
- `GET /api/groups` - Get all groups for current user
- `POST /api/groups` - Create new group
- `POST /api/groups/join` - Join group via 6-character invite code
- `GET /api/groups/:id` - Get group details, member list, expenses, settlements, and debt simplification

### Expenses & Splits
- `POST /api/expenses/group/:groupId` - Create shared expense (Equal, Exact, Percent, Shares split modes)
- `DELETE /api/expenses/:id` - Delete expense

### Settlements
- `POST /api/settlements/group/:groupId` - Record settlement payment between two members

### Analytics & CSV Export
- `GET /api/analytics/group/:groupId` - Category and spender breakdowns
- `GET /api/analytics/group/:groupId/export` - Export group expense log as CSV
