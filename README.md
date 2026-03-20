# GardenConnect — Full-Stack Setup Guide

> Hyperlocal garden marketplace · Bhayandar, Maharashtra
> Stack: Node.js · Express · MongoDB · Socket.io · Razorpay · Cloudinary

---

## 📁 Project Structure

```
gardenconnect/
├── gardenconnect-connected.html   ← Frontend (your original UI, API-connected)
└── gardenconnect-backend/
    ├── server.js
    ├── package.json
    ├── render.yaml
    ├── .env.example
    ├── config/
    │   ├── db.js
    │   └── cloudinary.js
    ├── models/
    │   ├── User.js
    │   ├── Product.js
    │   ├── Order.js
    │   ├── Cart.js
    │   └── Review.js
    ├── middleware/
    │   └── authMiddleware.js
    ├── controllers/
    │   ├── authController.js
    │   ├── productController.js
    │   ├── orderController.js
    │   ├── adminController.js
    │   ├── paymentController.js
    │   └── reviewController.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── productRoutes.js
    │   ├── orderRoutes.js
    │   ├── adminRoutes.js
    │   ├── paymentRoutes.js
    │   └── reviewRoutes.js
    ├── socket/
    │   └── socketHandler.js
    └── utils/
        ├── haversine.js
        ├── generateToken.js
        └── seed.js
```

---

## ✅ STEP 1 — Prerequisites

Install these on your computer if you haven't already:

- **Node.js v18+** → https://nodejs.org
- **Git** → https://git-scm.com
- **VS Code** → https://code.visualstudio.com (recommended)

Verify by running in terminal:
```bash
node -v      # should show v18.x.x or higher
npm -v       # should show 9.x.x or higher
```

---

## ✅ STEP 2 — MongoDB Atlas (Free Cloud Database)

1. Go to https://www.mongodb.com/atlas and create a free account
2. Click **Create a Project** → name it `gardenconnect`
3. Click **Create a Cluster** → choose **M0 Free Tier** → region: **Mumbai (ap-south-1)**
4. Click **Database Access** → Add a new user:
   - Username: `gcadmin`
   - Password: (generate a strong one, copy it!)
   - Role: **Atlas Admin**
5. Click **Network Access** → Add IP Address → choose **Allow Access From Anywhere** (0.0.0.0/0)
6. Click **Clusters** → **Connect** → **Connect your application**
7. Copy the connection string — it looks like:
   ```
   mongodb+srv://gcadmin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
8. Replace `<password>` with your actual password and add `/gardenconnect` before the `?`:
   ```
   mongodb+srv://gcadmin:yourpassword@cluster0.xxxxx.mongodb.net/gardenconnect?retryWrites=true&w=majority
   ```
   Save this — it's your `MONGO_URI`.

---

## ✅ STEP 3 — Cloudinary (Free Image Hosting)

1. Go to https://cloudinary.com and create a free account
2. On your dashboard, find:
   - **Cloud Name**
   - **API Key**
   - **API Secret**
3. Save these — they're your `CLOUDINARY_*` env vars.

---

## ✅ STEP 4 — Razorpay (Payments)

1. Go to https://razorpay.com and create an account
2. Go to **Settings → API Keys** → Generate Test Mode Key
3. Copy **Key ID** (`rzp_test_...`) and **Key Secret**
4. Save them as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`

> **Note:** For college demo you can skip Razorpay and use only Cash on Delivery. The app works without it.

---

## ✅ STEP 5 — Local Development Setup

Open your terminal and run:

```bash
# 1. Enter the backend folder
cd gardenconnect-backend

# 2. Install all packages
npm install

# 3. Create your .env file (copy from example)
cp .env.example .env
```

Now open `.env` in VS Code and fill in your values:
```
MONGO_URI=mongodb+srv://gcadmin:yourpassword@cluster0.xxxxx.mongodb.net/gardenconnect?retryWrites=true&w=majority
JWT_SECRET=anylongrandomstring123456789
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
RAZORPAY_KEY_ID=rzp_test_xxxx
RAZORPAY_KEY_SECRET=your_secret
CLIENT_URL=http://localhost:3000
ADMIN_EMAIL=admin@gardenconnect.com
ADMIN_PASSWORD=Admin@123
```

```bash
# 4. Seed the database with demo data
node utils/seed.js

# 5. Start the backend server
npm run dev
```

You should see:
```
🌱 GardenConnect API running on port 5000
✅ MongoDB Connected: cluster0.xxxxx.mongodb.net
```

---

## ✅ STEP 6 — Connect Frontend

Open `gardenconnect-connected.html` in VS Code.

Find this line near the top of the `<script>` section:
```javascript
const API_URL = "http://localhost:5000";
```

Change it to your local backend:
```javascript
const API = 'http://localhost:5000/api';
```

Now open `gardenconnect-connected.html` directly in your browser, or use VS Code Live Server extension.

**Test with demo accounts:**
| Role     | Email                      | Password |
|----------|----------------------------|----------|
| Customer | customer@demo.com          | demo123  |
| Gardener | gardener@demo.com          | demo123  |
| Admin    | admin@gardenconnect.com    | Admin@123|

---

## ✅ STEP 7 — Deploy to Production

### Backend → Render.com (Free)

1. Push `gardenconnect-backend/` to a new GitHub repo:
   ```bash
   cd gardenconnect-backend
   git init
   git add .
   git commit -m "GardenConnect backend"
   git remote add origin https://github.com/yourusername/gardenconnect-api.git
   git push -u origin main
   ```
2. Go to https://render.com → **New Web Service**
3. Connect your GitHub repo
4. Settings:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
5. Click **Environment Variables** → add all your `.env` values
6. Click **Deploy** — Render gives you a URL like:
   `https://gardenconnect-api.onrender.com`

### Frontend → Netlify (Free)

1. Open `gardenconnect-connected.html`
2. Change the API URL back to your Render URL:
   ```javascript
   const API = 'http://localhost:5000/api';
   ```
3. Go to https://netlify.com → **Deploy manually** (drag & drop the HTML file)
4. Done! You get a URL like `https://gardenconnect.netlify.app`

---

## 🔌 API Reference

| Method | Endpoint                        | Auth Required | Description                    |
|--------|---------------------------------|---------------|--------------------------------|
| POST   | /api/auth/register              | No            | Create account                 |
| POST   | /api/auth/login                 | No            | Login, returns JWT             |
| GET    | /api/auth/profile               | Yes           | Get logged-in user profile     |
| PUT    | /api/auth/profile               | Yes           | Update profile + location      |
| GET    | /api/products                   | No            | All products (filter/sort)     |
| GET    | /api/products/nearby            | No            | Products within radius km      |
| GET    | /api/products/:id               | No            | Single product                 |
| POST   | /api/products                   | Gardener      | Create product listing         |
| PUT    | /api/products/:id               | Gardener/Admin| Update product                 |
| DELETE | /api/products/:id               | Gardener/Admin| Delete product                 |
| POST   | /api/orders                     | Customer      | Place order                    |
| GET    | /api/orders                     | Yes           | Get orders (role-filtered)     |
| PUT    | /api/orders/:id                 | Gardener/Admin| Update order status            |
| POST   | /api/payments/create-order      | Customer      | Create Razorpay order          |
| POST   | /api/payments/verify            | Customer      | Verify payment signature       |
| POST   | /api/reviews                    | Customer      | Submit review                  |
| GET    | /api/reviews/gardener/:id       | No            | Get gardener reviews           |
| GET    | /api/admin/stats                | Admin         | Platform stats                 |
| GET    | /api/admin/users                | Admin         | All users                      |
| PUT    | /api/admin/users/:id/suspend    | Admin         | Suspend/reactivate user        |
| GET    | /api/admin/orders               | Admin         | All orders                     |

---

## ⚡ Real-Time Socket Events

| Event (Server → Client)   | Room             | Trigger                        |
|---------------------------|------------------|--------------------------------|
| `new-user`                | admin-room       | New user registers             |
| `new-product`             | admin-room       | Gardener lists product         |
| `new-order`               | admin-room       | Customer places order          |
| `product-added`           | customers-room   | Notify nearby buyers           |
| `order-received`          | gardener-{id}    | Gardener gets new order        |
| `order-status-updated`    | customer-{id}    | Order status changes           |
| `payment-success`         | customer-{id}    | Payment verified               |

---

## 🛡️ Security Features

- JWT tokens (7-day expiry)
- bcrypt password hashing (12 rounds)
- Rate limiting: 200 req/15min global, 20 req/15min for auth
- Role-based access control on every protected route
- CORS restricted to `CLIENT_URL`
- Input validation on all POST/PUT endpoints
- Admin can only be created via seed script — not self-registration

---

## 📞 Troubleshooting

**"Cannot connect to MongoDB"**
→ Check your MONGO_URI in .env, ensure IP 0.0.0.0/0 is whitelisted in Atlas

**"Token invalid"**
→ Make sure JWT_SECRET in .env matches what was used to sign tokens. If changed, users must log in again.

**Products not showing distance**
→ Allow location permission in the browser when prompted after login

**Razorpay payment not working**
→ Make sure you're using Test Mode keys (rzp_test_...) in development

**Socket not connecting**
→ Check that CLIENT_URL in .env matches the frontend origin exactly
