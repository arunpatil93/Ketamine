# Anaesthesia Flow - Product Requirements Document

## Original Problem Statement
Build a full-stack application called "Anaesthesia Flow" for managing anaesthesia records with:
- Create, Read, Update, and Delete anaesthesia records
- Record fields: Serial Number, Hospital Name, Patient Details (Name, Age, Gender), Date, Time In, Time Out, Procedure Done, Anaesthesia Given, ASA Grade, Charges, Currency, and Remarks
- Simple password protection for login
- Dashboard with key statistics and recent cases
- Monthly reports with analytics and PDF export
- Auto-incrementing serial numbers based on IST timezone

## Tech Stack
- **Frontend:** React, Tailwind CSS, Shadcn UI, Recharts
- **Backend:** FastAPI (Python)
- **Database:** MongoDB
- **PDF Generation:** reportlab library
- **Timezone Handling:** pytz library

## Core Features Implemented

### Authentication
- Simple password-based login (password: admin123)
- Session management with token

### Records Management (CRUD)
- Create new anaesthesia records
- View all records in a sortable table
- Edit existing records
- Delete records with confirmation
- Dual layout forms (Columnar and Tabular)

### Dashboard
- Total Records count
- Total Charges sum
- This Month Cases count
- This Month Charges sum
- Recent Records table
- **NEW:** Add New Record button with form dialog

### Reports
- Monthly report generation
- Hospital-wise statistics
- Charts and visualizations
- PDF export functionality

### Serial Number Logic (Updated)
- Auto-incrementing based on procedure DATE (not creation time)
- When adding a record for a past date, serial numbers are recalculated
- When deleting a record, all serial numbers are recalculated to maintain sequence

### Hospital Auto-Suggest (NEW)
- Dropdown shows previously used hospital names
- Works in both Dashboard and Records page
- Type-ahead filtering functionality

## API Endpoints
- `POST /api/auth/login` - User authentication
- `GET /api/records` - List all records
- `POST /api/records` - Create new record
- `PUT /api/records/{id}` - Update record
- `DELETE /api/records/{id}` - Delete record
- `GET /api/hospitals` - Get unique hospital names for auto-suggest
- `POST /api/records/recalculate-serial-numbers` - Recalculate all serial numbers
- `GET /api/reports/monthly` - Get monthly report data
- `GET /api/reports/export-pdf` - Export report as PDF

## Database Schema
```
records: {
  id: str (UUID),
  serial_number: int,
  hospital_name: str,
  patient: {
    name: str,
    age: int,
    gender: str
  },
  date: str (YYYY-MM-DD),
  time_in: str,
  time_out: str,
  procedure: str,
  anaesthesia_given: str,
  asa_grade: str,
  charges: float,
  currency: str,
  remark: str,
  created_at: datetime
}
```

## Deployment
- **Production URL:** https://medical-records-app-7.emergent.host
- **Preview URL:** https://medical-records-app-7.preview.emergentagent.com

## Completed Tasks (Current Session)
1. ✅ Fixed serial number logic to use procedure date instead of creation time
2. ✅ Added "Add New Record" button and form dialog to Dashboard
3. ✅ Implemented hospital name auto-suggest dropdown
4. ✅ Explained Android app conversion process (requires Mobile Agent)
5. ✅ Provided Emergent support contact information

## Future/Backlog Tasks
1. **P0:** Android App (Requires Mobile Agent + paid subscription)
2. **P1:** Subscription fee integration (Stripe)
3. **P2:** Code refactoring (break down Records.js into smaller components)
4. **P3:** Additional analytics and reporting features

## User Information
- **Technical Level:** Non-technical user
- **Password:** admin123
- **Preferred Currency:** INR

## Support Contact
- **Email:** support@emergent.sh
- **Discord:** https://discord.gg/VzKfwCXC4A
