# ONEFORALL

**Everything, in One Place.**

ONEFORALL is an online marketplace bringing together art, architecture, fashion, food, design and lifestyle products. The platform provides customers with a seamless shopping experience and administrators with tools to manage products, orders, payments and bookings.

## Live Applications

| Service | URL |
|---|---|
| Official Website | https://oneforall-six.vercel.app |
| Backend API | https://oneforall-api.onrender.com |
| GitHub Repository | https://github.com/manlikegoose/oneforall |

## Features

- Customer registration and authentication
- Product catalogue and category management
- Shopping cart and checkout
- Customer profiles and order history
- Cloudinary image uploads
- M-PESA Pochi La Biashara payments
- M-PESA STK Push integration
- Order and inventory management
- Admin dashboard
- Studio booking management

## Technology Stack

**Frontend**
- React
- TypeScript
- Vite

**Backend**
- Node.js
- Express.js
- TypeScript
- Prisma ORM

**Database & Integrations**
- PostgreSQL (Neon)
- Cloudinary
- M-PESA Daraja API

**Deployment**
- Vercel (Frontend)
- Render (Backend)
- Neon (Database)

## Project Structure

```text
oneforallapp/
├── Backend/
│   ├── prisma/
│   └── src/
├── frontend/
│   └── src/
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- PostgreSQL database
- Git

### Backend Setup

```bash
cd Backend
npm install
npm run dev
```

Backend TypeScript check:

```bash
npx tsc --noEmit
```

Production build:

```bash
npm run build
npm start
```

### Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend TypeScript check:

```bash
npx tsc --noEmit
```

Production build:

```bash
npm run build
```

## Environment Configuration

Configure environment variables separately for the frontend and backend.

**Backend:** `Backend/.env`

**Frontend:** `frontend/.env`

Production environment variables are configured through the respective deployment platforms.

Never commit secrets, API keys, database credentials or environment files to GitHub.

## Deployment

- Frontend deployments are managed through Vercel.
- Backend deployments are managed through Render.
- PostgreSQL database hosting is provided by Neon.
- Images are stored using Cloudinary.

Updates pushed to the configured GitHub branch trigger deployments.

## Development Status

ONEFORALL is an actively developed e-commerce platform. New features, improvements and integrations are continuously being introduced.

## License

All rights reserved. Copyright © 2026 ONEFORALL.

Unauthorized reproduction, distribution or commercial use of this project's proprietary code and branding is prohibited.