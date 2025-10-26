from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseUpload
import io
import tempfile

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="3D Model Marketplace")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Google Drive Service Account Setup
GOOGLE_SERVICE_ACCOUNT_KEY = os.environ.get('GOOGLE_SERVICE_ACCOUNT_KEY', '{}')
SCOPES = ['https://www.googleapis.com/auth/drive']

def get_drive_service():
    """Initialize Google Drive service with service account."""
    try:
        import json
        creds_dict = json.loads(GOOGLE_SERVICE_ACCOUNT_KEY) if GOOGLE_SERVICE_ACCOUNT_KEY != '{}' else None
        if creds_dict:
            creds = service_account.Credentials.from_service_account_info(creds_dict, scopes=SCOPES)
            return build('drive', 'v3', credentials=creds)
        return None
    except Exception as e:
        logging.error(f"Failed to initialize Drive service: {e}")
        return None

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    role: str = "user"  # user or admin
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    role: str = "user"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Model3D(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    price: float
    preview_image_url: str
    obj_file_id: Optional[str] = None
    fbx_file_id: Optional[str] = None
    obj_download_url: Optional[str] = None
    fbx_download_url: Optional[str] = None
    category: str
    created_by: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Model3DCreate(BaseModel):
    name: str
    description: str
    price: float
    preview_image_url: str
    category: str

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    model_ids: List[str]
    total_amount: float
    status: str = "completed"  # Dev mode: always completed
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# Helper Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({'id': payload['user_id']}, {'_id': 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# Authentication Routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({'email': user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(email=user_data.email, role=user_data.role)
    user_dict = user.model_dump()
    user_dict['password_hash'] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id, user.email, user.role)
    return {"token": token, "user": user.model_dump()}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user_data = await db.users.find_one({'email': credentials.email}, {'_id': 0})
    if not user_data:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user_data['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(**user_data)
    token = create_token(user.id, user.email, user.role)
    return {"token": token, "user": user.model_dump()}

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Model Routes
@api_router.get("/models", response_model=List[Model3D])
async def get_models(category: Optional[str] = None, search: Optional[str] = None):
    query = {}
    if category:
        query['category'] = category
    if search:
        query['$or'] = [
            {'name': {'$regex': search, '$options': 'i'}},
            {'description': {'$regex': search, '$options': 'i'}}
        ]
    
    models = await db.models.find(query, {'_id': 0}).to_list(1000)
    return [Model3D(**m) for m in models]

@api_router.get("/models/{model_id}", response_model=Model3D)
async def get_model(model_id: str):
    model = await db.models.find_one({'id': model_id}, {'_id': 0})
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    return Model3D(**model)

@api_router.post("/models", response_model=Model3D)
async def create_model(model_data: Model3DCreate, current_user: User = Depends(get_admin_user)):
    model = Model3D(**model_data.model_dump(), created_by=current_user.id)
    await db.models.insert_one(model.model_dump())
    return model

@api_router.post("/models/{model_id}/upload-files")
async def upload_model_files(
    model_id: str,
    obj_file: Optional[UploadFile] = File(None),
    fbx_file: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_admin_user)
):
    """Upload OBJ and FBX files to Google Drive."""
    drive_service = get_drive_service()
    if not drive_service:
        raise HTTPException(status_code=503, detail="Google Drive service not configured")
    
    model = await db.models.find_one({'id': model_id}, {'_id': 0})
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    
    update_data = {}
    
    # Upload OBJ file
    if obj_file:
        content = await obj_file.read()
        file_metadata = {'name': f"{model['name']}.obj"}
        media = MediaIoBaseUpload(io.BytesIO(content), mimetype='application/octet-stream', resumable=True)
        file = drive_service.files().create(body=file_metadata, media_body=media, fields='id,webContentLink').execute()
        
        # Make file publicly accessible
        drive_service.permissions().create(
            fileId=file['id'],
            body={'type': 'anyone', 'role': 'reader'}
        ).execute()
        
        # Get shareable link
        file_info = drive_service.files().get(fileId=file['id'], fields='webContentLink,webViewLink').execute()
        update_data['obj_file_id'] = file['id']
        update_data['obj_download_url'] = file_info.get('webContentLink', file_info.get('webViewLink'))
    
    # Upload FBX file
    if fbx_file:
        content = await fbx_file.read()
        file_metadata = {'name': f"{model['name']}.fbx"}
        media = MediaIoBaseUpload(io.BytesIO(content), mimetype='application/octet-stream', resumable=True)
        file = drive_service.files().create(body=file_metadata, media_body=media, fields='id,webContentLink').execute()
        
        # Make file publicly accessible
        drive_service.permissions().create(
            fileId=file['id'],
            body={'type': 'anyone', 'role': 'reader'}
        ).execute()
        
        # Get shareable link
        file_info = drive_service.files().get(fileId=file['id'], fields='webContentLink,webViewLink').execute()
        update_data['fbx_file_id'] = file['id']
        update_data['fbx_download_url'] = file_info.get('webContentLink', file_info.get('webViewLink'))
    
    # Update model with file IDs and download URLs
    await db.models.update_one({'id': model_id}, {'$set': update_data})
    
    return {"message": "Files uploaded successfully", "data": update_data}

@api_router.delete("/models/{model_id}")
async def delete_model(model_id: str, current_user: User = Depends(get_admin_user)):
    result = await db.models.delete_one({'id': model_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Model not found")
    return {"message": "Model deleted successfully"}

# Order Routes
@api_router.post("/orders", response_model=Order)
async def create_order(model_ids: List[str], current_user: User = Depends(get_current_user)):
    # Get models
    models = await db.models.find({'id': {'$in': model_ids}}, {'_id': 0}).to_list(1000)
    if len(models) != len(model_ids):
        raise HTTPException(status_code=404, detail="Some models not found")
    
    # Calculate total
    total = sum(m['price'] for m in models)
    
    # Create order (dev mode: bypass payment)
    order = Order(
        user_id=current_user.id,
        model_ids=model_ids,
        total_amount=total,
        status="completed"
    )
    
    await db.orders.insert_one(order.model_dump())
    return order

@api_router.get("/orders/my-purchases", response_model=List[Model3D])
async def get_my_purchases(current_user: User = Depends(get_current_user)):
    # Get user's orders
    orders = await db.orders.find({'user_id': current_user.id}, {'_id': 0}).to_list(1000)
    
    # Get all purchased model IDs
    model_ids = []
    for order in orders:
        model_ids.extend(order['model_ids'])
    
    # Get unique models
    unique_ids = list(set(model_ids))
    models = await db.models.find({'id': {'$in': unique_ids}}, {'_id': 0}).to_list(1000)
    
    return [Model3D(**m) for m in models]

# Health check
@api_router.get("/")
async def root():
    return {"message": "3D Model Marketplace API"}

# Include router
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