from fastapi import FastAPI, APIRouter, HTTPException, Response, UploadFile, File
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import base64
import json
import re
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import pytz
import bcrypt
from io import BytesIO
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.units import inch
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env', override=False)

# Indian timezone
IST = pytz.timezone('Asia/Kolkata')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

class LoginRequest(BaseModel):
    password: str

class LoginResponse(BaseModel):
    success: bool
    message: str
    token: Optional[str] = None
    user: Optional[dict] = None

# User Registration Models
class UserRegister(BaseModel):
    full_name: str
    email: str
    phone: str
    password: str

class UserLogin(BaseModel):
    email_or_phone: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    full_name: str
    email: str
    phone: str
    password_hash: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    is_verified: bool = False

class PatientDetails(BaseModel):
    name: str
    age: int
    gender: str

class RecordCreate(BaseModel):
    hospital_name: str
    department: str = "General Surgery"
    patient: PatientDetails
    date: str
    time_in: str
    time_out: str
    procedure: str
    anaesthesia_given: str
    asa_grade: str
    charges: float
    currency: str = "INR"
    remark: str = ""

class Record(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    serial_number: Optional[int] = None
    hospital_name: str
    department: Optional[str] = "General Surgery"
    patient: PatientDetails
    date: str
    time_in: Optional[str] = ""
    time_out: Optional[str] = ""
    procedure: str
    anaesthesia_given: str
    asa_grade: Optional[str] = "ASA I"
    charges: float
    currency: str = "INR"
    remark: Optional[str] = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class RecordUpdate(BaseModel):
    hospital_name: Optional[str] = None
    department: Optional[str] = None
    patient: Optional[PatientDetails] = None
    date: Optional[str] = None
    time_in: Optional[str] = None
    time_out: Optional[str] = None
    procedure: Optional[str] = None
    anaesthesia_given: Optional[str] = None
    asa_grade: Optional[str] = None
    charges: Optional[float] = None
    currency: Optional[str] = None
    remark: Optional[str] = None

class MonthlyStats(BaseModel):
    month: str
    total_cases: int
    total_charges: float
    hospitals: List[dict]

@api_router.post("/auth/register")
async def register(request: UserRegister):
    # Check if email already exists
    existing_email = await db.users.find_one({"email": request.email.lower()})
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Check if phone already exists
    existing_phone = await db.users.find_one({"phone": request.phone})
    if existing_phone:
        raise HTTPException(status_code=400, detail="Phone number already registered")
    
    # Hash password
    password_hash = bcrypt.hashpw(request.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    # Create user
    user = User(
        full_name=request.full_name,
        email=request.email.lower(),
        phone=request.phone,
        password_hash=password_hash,
        is_verified=True  # Auto-verify for now
    )
    
    user_doc = user.model_dump()
    await db.users.insert_one(user_doc)
    
    # Generate token
    token = str(uuid.uuid4())
    
    return {
        "success": True,
        "message": "Registration successful",
        "token": token,
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "phone": user.phone
        }
    }


@api_router.post("/auth/login", response_model=LoginResponse)
async def login(request: UserLogin):
    # Find user by email or phone
    user = await db.users.find_one({
        "$or": [
            {"email": request.email_or_phone.lower()},
            {"phone": request.email_or_phone}
        ]
    }, {"_id": 0})
    
    # Fallback to admin password for backward compatibility
    if not user:
        ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin123')
        if request.password == ADMIN_PASSWORD:
            token = str(uuid.uuid4())
            return LoginResponse(
                success=True, 
                message="Login successful", 
                token=token,
                user={"full_name": "Admin", "email": "", "phone": ""}
            )
        else:
            raise HTTPException(status_code=401, detail="Invalid email/phone or password")
    
    # Verify password
    if not bcrypt.checkpw(request.password.encode('utf-8'), user['password_hash'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid email/phone or password")
    
    token = str(uuid.uuid4())
    return LoginResponse(
        success=True, 
        message="Login successful", 
        token=token,
        user={
            "id": user['id'],
            "full_name": user['full_name'],
            "email": user['email'],
            "phone": user['phone']
        }
    )


@api_router.get("/auth/user/{user_id}")
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@api_router.post("/records", response_model=Record)
async def create_record(record: RecordCreate):
    # Get current time in IST
    ist_now = datetime.now(IST)
    
    # Create record with temporary serial number
    record_obj = Record(
        serial_number=0,  # Temporary, will be recalculated
        created_at=ist_now.isoformat(),
        **record.model_dump()
    )
    
    doc = record_obj.model_dump()
    await db.records.insert_one(doc)
    
    # Recalculate all serial numbers based on date + time_in
    await recalculate_serial_numbers_by_date()
    
    # Get the updated record with correct serial number
    updated_record = await db.records.find_one({"id": record_obj.id}, {"_id": 0})
    return updated_record


async def recalculate_serial_numbers_by_date():
    """Recalculate all serial numbers based on date and time_in fields"""
    # Get all records sorted by date, then time_in, then created_at
    all_records = await db.records.find({}, {"_id": 0}).to_list(10000)
    
    # Sort by date (primary), time_in (secondary), created_at (tertiary)
    def sort_key(record):
        date = record.get("date", "9999-99-99")
        time_in = record.get("time_in", "99:99") or "99:99"
        created_at = record.get("created_at", "")
        return (date, time_in, created_at)
    
    sorted_records = sorted(all_records, key=sort_key)
    
    # Batch update serial numbers using bulk_write for better performance
    from pymongo import UpdateOne
    operations = [
        UpdateOne({"id": rec["id"]}, {"$set": {"serial_number": index}})
        for index, rec in enumerate(sorted_records, start=1)
    ]
    
    if operations:
        await db.records.bulk_write(operations)

@api_router.get("/records", response_model=List[Record])
async def get_records(
    hospital_name: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    query = {}
    
    if hospital_name:
        query["hospital_name"] = {"$regex": hospital_name, "$options": "i"}
    
    if start_date and end_date:
        query["date"] = {"$gte": start_date, "$lte": end_date}
    elif start_date:
        query["date"] = {"$gte": start_date}
    elif end_date:
        query["date"] = {"$lte": end_date}
    
    records = await db.records.find(query, {"_id": 0}).sort("serial_number", 1).to_list(1000)
    return records

@api_router.get("/records/{record_id}", response_model=Record)
async def get_record(record_id: str):
    record = await db.records.find_one({"id": record_id}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    return record

@api_router.put("/records/{record_id}", response_model=Record)
async def update_record(record_id: str, update: RecordUpdate):
    existing_record = await db.records.find_one({"id": record_id}, {"_id": 0})
    if not existing_record:
        raise HTTPException(status_code=404, detail="Record not found")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    if update_data:
        await db.records.update_one(
            {"id": record_id},
            {"$set": update_data}
        )
    
    updated_record = await db.records.find_one({"id": record_id}, {"_id": 0})
    return updated_record

@api_router.delete("/records/{record_id}")
async def delete_record(record_id: str):
    result = await db.records.delete_one({"id": record_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Record not found")
    
    # Recalculate serial numbers after deletion based on date
    await recalculate_serial_numbers_by_date()
    
    return {"success": True, "message": "Record deleted successfully"}

@api_router.post("/records/recalculate-serial-numbers")
async def recalculate_serial_numbers_endpoint():
    """Manually recalculate all serial numbers based on date"""
    await recalculate_serial_numbers_by_date()
    
    total = await db.records.count_documents({})
    return {
        "success": True,
        "message": f"Recalculated serial numbers for {total} records based on date",
        "total_records": total
    }

@api_router.get("/hospitals")
async def get_hospitals():
    """Get unique hospital names for auto-suggest"""
    pipeline = [
        {"$group": {"_id": "$hospital_name"}},
        {"$sort": {"_id": 1}}
    ]
    result = await db.records.aggregate(pipeline).to_list(1000)
    hospitals = [doc["_id"] for doc in result if doc["_id"]]
    return {"hospitals": hospitals}


class OCRRequest(BaseModel):
    image_base64: str


@api_router.post("/ocr/extract")
async def extract_from_image(request: OCRRequest):
    """Extract patient details from image using AI Vision"""
    try:
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            raise HTTPException(status_code=500, detail="AI service not configured")
        
        # Clean base64 string (remove data URL prefix if present)
        image_data = request.image_base64
        if ',' in image_data:
            image_data = image_data.split(',')[1]
        
        # Initialize LLM Chat with vision capability
        chat = LlmChat(
            api_key=api_key,
            session_id=f"ocr-{uuid.uuid4()}",
            system_message="""You are an expert medical document reader. Extract patient and medical details from images.
            
Your task is to analyze the image and extract any available information. Return ONLY a JSON object with these fields (use null for missing data):

{
    "patient_name": "string or null",
    "patient_age": "number or null",
    "patient_gender": "Male/Female/Other or null",
    "hospital_name": "string or null",
    "department": "General Surgery/Obstetrics and Gynaecology/Orthopedic/Urology or null",
    "procedure": "string or null",
    "anaesthesia_given": "string or null",
    "date": "YYYY-MM-DD format or null",
    "time_in": "HH:MM format or null",
    "time_out": "HH:MM format or null",
    "asa_grade": "ASA I/ASA II/ASA III/ASA IV/ASA V/ASA VI or null",
    "charges": "number or null",
    "remark": "string or null"
}

Important:
- Extract ONLY what you can clearly read from the image
- For handwritten text, try your best to interpret it
- If a field is not visible or unclear, use null
- For department, match to one of the 4 options if possible
- Return ONLY the JSON object, no other text"""
        ).with_model("openai", "gpt-5.2")
        
        # Create image content
        image_content = ImageContent(image_base64=image_data)
        
        # Send message with image
        user_message = UserMessage(
            text="Please extract all available patient and medical information from this image. Return the data as JSON.",
            file_contents=[image_content]
        )
        
        response = await chat.send_message(user_message)
        
        # Parse the JSON response
        try:
            # Try to extract JSON from response
            json_match = re.search(r'\{[^{}]*\}', response, re.DOTALL)
            if json_match:
                extracted_data = json.loads(json_match.group())
            else:
                extracted_data = json.loads(response)
        except json.JSONDecodeError:
            # If parsing fails, return empty structure
            extracted_data = {
                "patient_name": None,
                "patient_age": None,
                "patient_gender": None,
                "hospital_name": None,
                "department": None,
                "procedure": None,
                "anaesthesia_given": None,
                "date": None,
                "time_in": None,
                "time_out": None,
                "asa_grade": None,
                "charges": None,
                "remark": None
            }
        
        return {
            "success": True,
            "extracted_data": extracted_data,
            "raw_response": response
        }
        
    except Exception as e:
        logging.error(f"OCR extraction error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process image: {str(e)}")


@api_router.get("/reports/monthly")
async def get_monthly_report(year: int, month: int):
    start_date = f"{year}-{month:02d}-01"
    if month == 12:
        end_date = f"{year + 1}-01-01"
    else:
        end_date = f"{year}-{month + 1:02d}-01"
    
    records = await db.records.find(
        {"date": {"$gte": start_date, "$lt": end_date}},
        {"_id": 0}
    ).to_list(10000)
    
    total_cases = len(records)
    total_charges = sum(r["charges"] for r in records)
    
    # Hospital-wise stats
    hospital_stats = {}
    for record in records:
        hospital = record["hospital_name"]
        if hospital not in hospital_stats:
            hospital_stats[hospital] = {"cases": 0, "charges": 0}
        hospital_stats[hospital]["cases"] += 1
        hospital_stats[hospital]["charges"] += record["charges"]
    
    hospitals = [
        {"name": name, "cases": stats["cases"], "charges": stats["charges"]}
        for name, stats in hospital_stats.items()
    ]
    
    # Department-wise stats
    department_stats = {}
    for record in records:
        department = record.get("department", "General Surgery")
        if department not in department_stats:
            department_stats[department] = {"cases": 0, "charges": 0}
        department_stats[department]["cases"] += 1
        department_stats[department]["charges"] += record["charges"]
    
    departments = [
        {"name": name, "cases": stats["cases"], "charges": stats["charges"]}
        for name, stats in department_stats.items()
    ]
    
    return {
        "month": f"{year}-{month:02d}",
        "total_cases": total_cases,
        "total_charges": total_charges,
        "hospitals": hospitals,
        "departments": departments,
        "records": records
    }

@api_router.get("/reports/export-pdf")
async def export_pdf(year: int, month: int):
    report_data = await get_monthly_report(year, month)
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    story = []
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#1E293B'),
        spaceAfter=30,
        alignment=1
    )
    
    title = Paragraph(f"AnaesthesiFlow Monthly Report - {report_data['month']}", title_style)
    story.append(title)
    story.append(Spacer(1, 0.3*inch))
    
    summary_data = [
        ['Total Cases', str(report_data['total_cases'])],
        ['Total Charges', f"₹{report_data['total_charges']:,.2f}"]
    ]
    summary_table = Table(summary_data, colWidths=[3*inch, 3*inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F1F5F9')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#1E293B')),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 12),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('TOPPADDING', (0, 0), (-1, -1), 12),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#E2E8F0'))
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 0.4*inch))
    
    # Department-wise Summary
    dept_title = Paragraph("Department-wise Summary", styles['Heading2'])
    story.append(dept_title)
    story.append(Spacer(1, 0.2*inch))
    
    dept_data = [['Department', 'Cases', 'Charges']]
    for dept in report_data.get('departments', []):
        dept_data.append([
            dept['name'],
            str(dept['cases']),
            f"₹{dept['charges']:,.2f}"
        ])
    
    dept_table = Table(dept_data, colWidths=[3*inch, 1.5*inch, 1.5*inch])
    dept_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#7C3AED')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F5F3FF')),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.HexColor('#334155')),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#E2E8F0')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F5F3FF')])
    ]))
    story.append(dept_table)
    story.append(Spacer(1, 0.4*inch))
    
    # Hospital-wise Summary
    hospital_title = Paragraph("Hospital-wise Summary", styles['Heading2'])
    story.append(hospital_title)
    story.append(Spacer(1, 0.2*inch))
    
    hospital_data = [['Hospital Name', 'Cases', 'Charges']]
    for hospital in report_data['hospitals']:
        hospital_data.append([
            hospital['name'],
            str(hospital['cases']),
            f"₹{hospital['charges']:,.2f}"
        ])
    
    hospital_table = Table(hospital_data, colWidths=[3*inch, 1.5*inch, 1.5*inch])
    hospital_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1E293B')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F8FAFC')),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.HexColor('#334155')),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#E2E8F0')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8FAFC')])
    ]))
    story.append(hospital_table)
    
    doc.build(story)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=report_{year}_{month:02d}.pdf"}
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()