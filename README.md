# Nike E-Commerce Website

A full-stack Nike-inspired eCommerce web application developed using Next.js, TypeScript, Tailwind CSS and MongoDB. The application provides a shopping experience with product browsing, cart management, customer authentication, checkout and order tracking.

## Features Implemented

### 1. Frontend and User Interface
- Nike-inspired homepage.
- Responsive navigation bar and footer.
- Men, Women, Kids and New Releases categories.
- Product listing and individual product detail pages.
- Product category filtering.
- Search navigation.
- About and Contact pages.

### 2. Shopping Cart
- Add products to the shopping bag.
- Update product quantities.
- Remove products from the cart.
- Cart persistence using localStorage.
- Automatic subtotal calculation.

### 3. User Authentication
- Customer signup and login.
- Password hashing.
- JWT-based authentication.
- HTTP-only session cookies.
- Customer account page.
- Login-required checkout.
- Logout functionality.

### 4. Checkout and Orders
- Customer contact and delivery information.
- Order placement and confirmation.
- Unique order ID generation.
- Order subtotal and total calculation.
- Customer-specific order history.
- Order status and payment status tracking.

### 5. Database Integration
- MongoDB Atlas integration using Mongoose.
- User, Product and Order data models.
- Product retrieval and seeding APIs.
- Order creation API.
- Customer-specific order association using user IDs.
- Persistent storage of customer and order information.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack React framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| MongoDB Atlas | Database |
| Mongoose | Database modelling |
| JWT | Authentication |
| bcrypt | Password hashing |

## Project Structure

```text
src/
├── app/
│   ├── about/
│   ├── account/
│   ├── api/
│   │   ├── auth/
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

### Installation

1. Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

2. Navigate to the project directory:

```bash
cd nike-ecommerce
```

3. Install dependencies:

```bash
npm install
```

4. Create a `.env.local` file in the project root:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

5. Start the development server:

```bash
npm run dev
```

6. Open http://localhost:3000 in your browser.

## Project Information

This project was developed as a hands-on full-stack web development project to implement an eCommerce application using modern web technologies.

This is an educational project inspired by Nike's online shopping experience. It is not an official Nike website and is not affiliated with Nike, Inc.