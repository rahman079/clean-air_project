# API Reference — AI Clean City Co-Pilot

Base URL: `http://localhost:5000/api`
Auth: `Authorization: Bearer <JWT>` header on all protected routes.
All responses: `{ "success": boolean, "data"?: any, "message"?: string }`

## Auth
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a citizen account |
| POST | `/auth/login` | Public | Log in, returns JWT + user |
| GET | `/auth/me` | Authenticated | Current user profile |
| PUT | `/auth/me` | Authenticated | Update name/phone/avatar |

## Complaints
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/complaints` | Citizen | multipart/form-data: `image`, `latitude`, `longitude`, `description?`, `addressText?`. Runs AI vision + duplicate detection. |
| GET | `/complaints/mine` | Citizen | Own complaint history |
| GET | `/complaints` | Officer/Admin | All complaints, filters: `status`, `category`, `wardId`, `severity` |
| GET | `/complaints/:id` | Authenticated | Single complaint + images |
| PATCH | `/complaints/:id/status` | Officer/Admin | Body: `{ status }` — pending/under_review/team_assigned/resolved/rejected |

## Predictions
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/predictions` | Authenticated | Latest next-day risk predictions per ward/category |
| POST | `/predictions/run` | Officer/Admin | Regenerate predictions on demand |

## Dashboard
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/dashboard/summary` | Officer/Admin | Complaint counts, high-risk zones, recent complaints |
| GET | `/dashboard/heatmap` | Authenticated | Complaint + prediction points for map rendering |

## Notifications
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/notifications` | Authenticated | Own notifications (latest 50) |
| PATCH | `/notifications/:id/read` | Authenticated | Mark one as read |
| PATCH | `/notifications/read-all` | Authenticated | Mark all as read |

## Analytics (Officer/Admin only)
| Method | Route | Description |
|---|---|---|
| GET | `/analytics/daily-complaints` | Last 30 days, per day |
| GET | `/analytics/weekly-trends` | Last 12 weeks, per category |
| GET | `/analytics/resolution-time` | Avg resolution hours per ward |
| GET | `/analytics/ward-performance` | Total/resolved/resolution rate per ward |
| GET | `/analytics/prediction-accuracy` | Predicted vs actual complaint counts |
| GET | `/analytics/pollution-trend` | Smoke-category reports over time |

## Admin (Admin only)
| Method | Route | Description |
|---|---|---|
| GET | `/admin/users` | List all users |
| PATCH | `/admin/users/:id/active` | Enable/disable a user |
| GET | `/admin/teams` | List cleaning teams |
| POST | `/admin/teams` | Create a cleaning team |
| GET | `/admin/reports/complaints.csv` | Download CSV report |

## Route Optimization (Officer/Admin)
| Method | Route | Description |
|---|---|---|
| POST | `/routes/optimize` | Body: `{ teamIds?: number[] }` — returns optimized stop order + distance/fuel estimate per team |
| POST | `/routes/assign` | Body: `{ teamId, complaintIds: number[] }` — commits a route as assignments |
