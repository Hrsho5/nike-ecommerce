# Nike E-Commerce Website

A full-stack Nike-inspired eCommerce web application built using **Next.js, React, TypeScript, Tailwind CSS, and MongoDB**. The application provides a shopping experience with product browsing, customer authentication, cart management, checkout, order tracking, inventory management, and an administrative dashboard.

## Features Implemented

### 1. Frontend and User Interface
- Nike-inspired homepage and responsive user interface.
- Responsive navigation bar and footer.
- Men, Women, Kids, and New Releases categories.
- Product listing and individual product detail pages.
- Product category filtering.
- Product search navigation.
- About and Contact pages.
- Responsive layouts for different screen sizes.

### 2. Shopping Cart
- Add products to the shopping cart.
- Update product quantities.
- Select and manage product sizes.
- Remove products from the cart.
- Guest cart functionality without requiring login.
- Account-specific cart persistence.
- Cart synchronization across multiple tabs.
- Automatic subtotal calculation.
- Guest cart merging after customer login.
- Protection against mixing cart data between different accounts.

### 3. User Authentication and Account Management
- Customer registration and login.
- Password hashing using bcrypt.
- Server-side session management using randomly generated tokens.
- SHA-256 hashing of session tokens before database storage.
- Authentication using secure HttpOnly cookies.
- Seven-day inactivity expiration with a thirty-day absolute session lifetime.
- Session expiration refreshed through authenticated activity.
- Previous browser session revocation when logging in or registering another account.
- Logout functionality with server-side session revocation.
- Password change functionality.
- Revocation of existing sessions after a password change.
- Customer account page.
- Role-based access control for customers and administrators.
- Login-required checkout.

### 4. Checkout and Order Management
- Customer contact and delivery information.
- Checkout validation.
- Order placement and confirmation.
- Unique order ID generation.
- Automatic subtotal, shipping, and total calculation.
- Customer-specific order history.
- Order status tracking.
- Payment status tracking.
- Stock availability validation during checkout.
- Automatic inventory deduction after successful order placement.
- Stock restoration if order processing fails after inventory reservation.

### 5. Admin Dashboard
- Dedicated administrator dashboard.
- Dashboard statistics for orders, customers, products, and revenue.
- Recent orders overview.
- Admin-only access protection.
- Responsive admin navigation and sidebar.

### 6. Admin Product Management
- View all products.
- Add new products.
- Edit existing product information.
- Delete products.
- Manage product prices and categories.
- Update product stock quantities.
- Automatic stock status indicators:
  - In Stock
  - Low Stock
  - Out of Stock

### 7. Admin Order Management
- View all customer orders.
- Search and filter orders.
- View detailed order information in a right-side drawer.
- View customer and delivery information.
- View ordered products, quantities, and prices.
- Update order statuses:
  - Pending
  - Processing
  - Shipped
  - Delivered
- View payment status and order totals.

### 8. Admin Customer Management
- View registered customers.
- Search customers by name or email.
- View customer registration dates.
- Display customer account information.
- Refresh customer records.

### 9. Database Integration
- MongoDB Atlas integration using Mongoose.
- User, Product, Cart, Order, and Session data models.
- Product retrieval and seeding APIs.
- Customer-specific cart and order association using user IDs.
- Persistent storage of customer, product, cart, order, and session information.
- Server-side stock validation and inventory management.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack React framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| MongoDB Atlas | Database |
| Mongoose | Database modelling |
| Node.js | Server-side runtime |
| bcryptjs | Password hashing |
| Web APIs | HTTP requests and session handling |

## Project Structure

```text
src/
├── app/
│   ├── about/
│   ├── account/
│   ├── admin/
│   │   ├── orders/
│   │   ├── products/
│   │   └── customers/
│   ├── api/
│   │   ├── admin/
│   │   ├── auth/
│   │   ├── cart/
│   │   ├── orders/
│   │   └── products/
│   ├── cart/
│   ├── checkout/
│   ├── contact/
│   ├── login/
│   ├── orders/
│   ├── products/
│   ├── signup/
│   └── ...
├── components/
├── context/
├── lib/
└── models/
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account
- Git

### Installation

1. Clone the repository:

```bash
git clone https://github.com/Hrsho5/nike-ecommerce.git
```

2. Navigate to the project directory:

```bash
cd nike-ecommerce
```

3. Install dependencies:

```bash
npm install
```

4. Create a `.env.local` file in the project root and configure your MongoDB connection:

```env
MONGODB_URI=your_mongodb_connection_string
```

5. Start the development server:

```bash
npm run dev
```

6. Open the application in your browser:

```text
http://localhost:3000
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint checks |

## Environment Variables

| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |

Keep your `.env.local` file private. Never commit database credentials or other secrets to GitHub.

## Admin Access

The application includes a role-based admin panel.

To access the admin dashboard:

1. Register a customer account.
2. Update the account's role to `admin` in the MongoDB database.
3. Log in using that account.
4. Open the Admin Dashboard through the account navigation menu.

Only authenticated users with the administrator role can access admin features.

## Project Information

This project was developed as a hands-on full-stack web development project to implement an eCommerce application using modern web technologies.

It demonstrates frontend development, backend API development, database integration, authentication, session management, inventory control, and administrative operations.

**Disclaimer:** This is an educational project inspired by Nike's online shopping experience. It is not an official Nike website and is not affiliated with or endorsed by Nike, Inc.