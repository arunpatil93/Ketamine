# Anaesthesia Flow - Product Requirements Document

## Original Problem Statement
Build a full-stack application called "Anaesthesia Flow" for managing anaesthesia records with:
- Create, Read, Update, and Delete anaesthesia records
- Record fields: Serial Number, Hospital Name, Department, Patient Details (Name, Age, Gender), Date, Time In, Time Out, Procedure Done, Anaesthesia Given, ASA Grade, Charges, Currency, and Remarks
- Simple password protection for login
- Dashboard with key statistics and recent cases
- Monthly reports with analytics and PDF export
- Auto-incrementing serial numbers based on procedure date
- AI-powered image scanning to auto-fill forms

## Tech Stack
- **Frontend:** React, Tailwind CSS, Shadcn UI, Recharts
- **Backend:** FastAPI (Python)
- **Database:** MongoDB
- **PDF Generation:** reportlab library
- **Timezone Handling:** pytz library
- **AI/OCR:** OpenAI GPT Vision via Emergent Integrations

## Core Features Implemented

### Authentication
- Simple password-based login (password: admin123)
- Session management with token

### Records Management (CRUD)
- Create new anaesthesia records
- View all records in a sortable table with Department column
- Edit existing records
- Delete records with confirmation
- Dual layout forms (Columnar and Tabular)
- **Department field** (General Surgery, Obstetrics and Gynaecology, Orthopedic, Urology)
- **Time with AM/PM format** - Auto-detects current time from device

### AI-Powered Auto-Fill (NEW)
- **Take Photo** - Opens camera to capture document
- **Upload Image** - Select image from gallery/files
- Uses OpenAI GPT Vision to extract:
  - Patient name, age, gender
  - Hospital name, department
  - Procedure, anaesthesia given
  - Date, time, charges
- Works with printed and handwritten documents
- Auto-fills form fields with extracted data

### Dashboard
- Total Records count
- Total Charges sum
- This Month Cases count
- This Month Charges sum
- Recent Records table
- **Add New Record button** with full form dialog + image scanning

### Reports
- Monthly report generation
- Hospital-wise statistics (charts + table)
- **Department-wise statistics** (charts + table)
- Procedure distribution pie chart
- Daily trend line chart
- PDF export with Department-wise and Hospital-wise summaries

### Serial Number Logic
- Auto-incrementing based on procedure DATE (not creation time)
- When adding a record for a past date, serial numbers are recalculated
- When deleting a record, all serial numbers are recalculated to maintain sequence

### Hospital Auto-Suggest
- Dropdown shows previously used hospital names
- Works on both Dashboard and Records pages
- Type-ahead filtering functionality

## API Endpoints
- `POST /api/auth/login` - User authentication
- `GET /api/records` - List all records
- `POST /api/records` - Create new record (with department)
- `PUT /api/records/{id}` - Update record
- `DELETE /api/records/{id}` - Delete record
- `GET /api/hospitals` - Get unique hospital names for auto-suggest
- `POST /api/records/recalculate-serial-numbers` - Recalculate all serial numbers
- `POST /api/ocr/extract` - Extract data from image using AI Vision
- `GET /api/reports/monthly` - Get monthly report data (includes department stats)
- `GET /api/reports/export-pdf` - Export report as PDF (includes department summary)

## Database Schema
```
records: {
  id: str (UUID),
  serial_number: int,
  hospital_name: str,
  department: str,  // General Surgery, Obstetrics and Gynaecology, Orthopedic, Urology
  patient: {
    name: str,
    age: int,
    gender: str
  },
  date: str (YYYY-MM-DD),
  time_in: str (HH:MM 24-hour format),
  time_out: str (HH:MM 24-hour format),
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
4. ✅ Added Time In/Out with AM/PM format and auto-detection
5. ✅ Added Department field (General Surgery, Obstetrics and Gynaecology, Orthopedic, Urology)
6. ✅ Added Department-wise reports with charts and tables
7. ✅ Updated PDF export to include Department-wise summary
8. ✅ **AI-Powered Image Scanning** - Auto-fill forms from camera/gallery images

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

## AI Integration Details
- **Service:** OpenAI GPT Vision (gpt-5.2)
- **Key:** Emergent Universal Key (EMERGENT_LLM_KEY)
- **Features:** OCR for printed/handwritten text, structured data extraction
