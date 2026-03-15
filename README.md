
# The Student Market - E-Commerce System

A complete e-commerce system for student marketplace with advanced features.

## 🏗️ System Architecture

- **Database**: MariaDB with optimized schema
- **Backend**: Node.js + Express REST API
- **Frontend**: React + Tailwind CSS
- **Authentication**: JWT-based auth system

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MariaDB/MySQL
- npm or yarn

### 1. Database Setup
```bash
# Create database
mysql -u root -p
CREATE DATABASE white_cartel;
USE white_cartel;

# Import schema
mysql -u root -p white_cartel < database/schema.sql
mysql -u root -p white_cartel < database/sample_data.sql
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your database credentials
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start
```

## 📁 Project Structure

```
The-White-Cartel/
├── database/           # Database schema and sample data
├── backend/           # Node.js API server
├── frontend/          # React application
└── docs/             # Documentation
```

## ✨ Features

### 👥 User Management
- Student registration and authentication
- Admin authentication
- JWT-based security
- Password hashing with bcrypt

### 🛍️ Product Management
- Item categories and conditions
- Advanced search and filtering
- Image uploads
- Inventory tracking

### 🛒 Shopping Cart
- Add/remove items
- Quantity management
- Real-time total calculations
- Persistent cart state

### 📦 Order Processing
- Order placement
- Shipping address management
- Order tracking
- Admin order management

### 🔐 Security
- SQL injection protection
- XSS prevention
- CORS configuration
- Rate limiting

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new student
- `POST /api/auth/login` - User login
- `POST /api/auth/admin/login` - Admin login

### Items
- `GET /api/items` - Get all items (with filters)
- `GET /api/items/:id` - Get item details
- `POST /api/items` - Create item (admin)
- `PUT /api/items/:id` - Update item (admin)
- `DELETE /api/items/:id` - Delete item (admin)

### Cart
- `GET /api/cart` - Get user cart
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update` - Update cart item quantity
- `DELETE /api/cart/remove/:itemId` - Remove from cart

### Orders
- `POST /api/orders` - Place order
- `GET /api/orders` - Get user orders
- `GET /api/admin/orders` - Get all orders (admin)

## 🎨 Frontend Pages

- **Home**: Featured items and categories
- **Browse**: All items with filters
- **Item Details**: Detailed item view
- **Cart**: Shopping cart management
- **Checkout**: Order placement
- **Profile**: User account management
- **Admin Dashboard**: Admin management panel

## 📱 Responsive Design

The frontend is fully responsive and works seamlessly on:
- Desktop computers
- Tablets
- Mobile phones

## 🔍 Search & Filter Features

- Text search across item names and descriptions
- Filter by category
- Filter by condition (New, Used, Like New)
- Price range filtering
- Sort by price, date, popularity

## 🛡️ Security Features

- Password hashing with bcrypt
- JWT token authentication
- SQL injection prevention
- XSS protection
- CORS configuration
- Input validation
- Rate limiting

## 📊 Database Features

- Optimized with proper indexes
- Foreign key constraints
- Triggers for automatic calculations
- Transaction support
- Data integrity checks

## 🚀 Deployment

### Environment Variables
Create `.env` file in backend directory:
```
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=white_cartel
JWT_SECRET=your_jwt_secret
PORT=5000
```

### Production Deployment
1. Set up MariaDB server
2. Deploy backend to cloud service (Heroku, AWS, etc.)
3. Deploy frontend to static hosting (Netlify, Vercel, etc.)
4. Configure environment variables
5. Set up domain and SSL

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

## 📄 License

This project is licensed under the MIT License.

# CSE370-Project
It's my CSE370 Project ,  Database Management System project .
ec5fc66475916646a295dea953a8dcbdff8e4191

HEAD
(Your local project description)
(The description currently on GitHub)
[commit ID]
ab1a56fc9b140949dd53f9a698202711e832c0ab
