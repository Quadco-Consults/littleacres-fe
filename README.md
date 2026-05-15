# Little Acres Farm Management System (Frontend Demo)

> Modern farm management UI/UX demonstration for Little Acres, Kuje, Abuja, Nigeria

A comprehensive, mobile-first farm management web application showcasing modern design and user experience. **This is a frontend-only demonstration** with no backend integration.

## 🎯 Overview

Little Acres Farm Management System (LAFMS) demonstrates a complete farm management interface designed for Nigerian livestock farmers. This version includes fully functional UI components with mock data, perfect for:

- UI/UX presentations and demos
- Frontend development showcase
- Design system demonstration
- Mobile-first responsive design examples

**Current Status:** Frontend-only demo with mock data - **no database or authentication required**.

## ✨ Features Demonstrated

### 🏠 Landing Page
- Professional farm branding and overview
- Feature showcase with animated icons
- Mobile-responsive hero section
- Call-to-action buttons and statistics

### 🔐 Staff Login
- Beautiful login interface with mock authentication
- Accepts any email/password combination
- Mobile-friendly form design with proper touch targets
- Farm branding integration

### 📊 Dashboard
- **4 KPI Cards**: Active Birds, Today's Eggs, Mortality Rate, Active Batches
- **3 Trend Charts**: Mortality, Egg Production, Feed Consumption (7-day data)
- **Alerts System**: Vaccination reminders and stock alerts
- **Active Batches Table**: Complete batch monitoring with calculated metrics
- **Getting Started Section**: Onboarding guidance for new users
- All data powered by realistic mock data

### 🎨 UI Components
- Complete shadcn/ui component library integration
- Custom dashboard components (StatsCard, MetricsChart)
- Responsive sidebar with mobile hamburger menu
- Gradient backgrounds and modern styling
- Agriculture-themed color scheme

## 🛠 Tech Stack

### Core Framework
- **Next.js 16** (App Router with React Server Components)
- **React 19**
- **TypeScript** (strict mode enabled)

### Styling & UI
- **Tailwind CSS v4**
- **shadcn/ui** complete component library
- **Lucide React** for icons
- **Primary Color**: `#1F7A3A` (agriculture green)
- **Font**: Geist Sans (Vercel's font system)

### Charts & Visualization
- **Recharts** for interactive dashboard charts
- **date-fns** for date formatting (Nigeria timezone: Africa/Lagos)

### Forms & Interaction
- **React Hook Form** for form handling
- Mobile-optimized with 44×44px touch targets
- Smooth animations and transitions

## 🚀 Quick Start

### Prerequisites
- Node.js 20+ installed
- npm or pnpm package manager

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd little-acres

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit **http://localhost:3000** in your browser.

### Usage

1. **Landing Page** - Open http://localhost:3000 to see the public homepage
2. **Login** - Click "Staff Login" and enter any credentials (e.g., `test@test.com` / `test`)
3. **Dashboard** - Automatically redirected to fully functional dashboard with mock data

**No database setup required!** Everything runs with in-memory mock data.

## 📁 Project Structure

```
/app
  /(landing)             # Public landing page
    /page.tsx            # Main landing page component
    /layout.tsx          # Landing layout (redirects auth users)
  /(auth)
    /login/page.tsx      # Mock login page (accepts any credentials)
  /(dashboard)
    /dashboard/page.tsx  # Main dashboard with KPIs and charts
    /layout.tsx          # Dashboard layout with sidebar
  /globals.css           # Global Tailwind styles
  /layout.tsx            # Root layout with fonts and metadata
  /page.tsx              # Root page (displays landing)

/components
  /ui/                   # shadcn/ui components (Button, Card, Table, etc.)
  /layout/
    /Sidebar.tsx         # Responsive sidebar navigation
  /dashboard/
    /StatsCard.tsx       # KPI stat card component
    /MetricsChart.tsx    # Recharts wrapper for trend data

/lib
  /mockData.ts           # Mock farm data (batches, stats, trends)
  /utils.ts              # Utility functions (cn, etc.)

/public                  # Static assets (favicon, manifest)
/middleware.ts           # Middleware (disabled for frontend-only mode)
```

## 🎨 Design System

### Colors
- **Primary**: `#1F7A3A` (Agriculture Green)
- **Background**: White / Muted grays
- **Accent**: Amber (for alerts), Blue (for info)

### Typography
- **Font Family**: Geist Sans
- **Headings**: Bold, gradient text effects
- **Body**: Regular weight, optimized for readability

### Responsive Breakpoints
- **Mobile**: 360px - 768px
- **Tablet**: 768px - 1024px
- **Desktop**: 1024px+

### Touch Targets
- Minimum: **44×44px** (WCAG compliant)
- Buttons: **48px height** for mobile
- Form inputs: **48px height** for easy tapping

## 📦 Mock Data Included

The application includes realistic mock data for demonstration:

### Poultry Batches (3)
- **L-2026-001**: Layer batch, 1,865 birds, 127 days old
- **B-2026-002**: Broiler batch, 500 birds, 61 days old
- **L-2026-003**: Layer batch, 2,000 birds, 44 days old (pre-laying)

### Dashboard Statistics
- **Total Active Birds**: 4,319
- **Today's Eggs**: 1,650
- **Mortality Rate**: 1.2% (last 7 days)
- **Active Batches**: 3

### Charts Data
- 7-day mortality trend
- 7-day egg production trend
- 7-day feed consumption trend

### Alerts
- Vaccination reminder for Newcastle disease
- Feed stock alert (15 bags remaining)

## 🔧 Available Scripts

```bash
npm run dev          # Start development server (hot reload)
npm run build        # Create optimized production build
npm run start        # Start production server
npm run lint         # Run ESLint code quality checks
```

## 🌍 Nigerian Localization

- **Currency**: Nigerian Naira (₦) with proper formatting
- **Date Format**: DD-MMM-YYYY (e.g., 15-May-2026)
- **Timezone**: Africa/Lagos (WAT, UTC+1)
- **Language**: English (en-NG locale)
- **Units**: Metric (kg, liters, hectares)

## 📱 Mobile-First Features

- Designed for **360px+ viewports**
- Hamburger menu for mobile navigation
- Touch-optimized form controls
- Responsive tables with horizontal scroll
- Fixed mobile header for easy navigation
- PWA-ready structure (manifest.json included)

## 🎭 Mock Authentication

The login system accepts **any email and password** combination:

```typescript
// Example credentials (all work)
Email: test@test.com       Password: test
Email: demo@demo.com       Password: demo123
Email: anything@example   Password: anything
```

No validation is performed - this is intentional for frontend demonstration purposes.

## 🚧 Future Backend Integration

This frontend is ready to connect to a backend API. Future phases could include:

### Phase 2: Backend Integration
- RESTful API or Next.js API routes
- PostgreSQL database with Prisma ORM
- Real authentication with Auth.js/NextAuth
- Server-side form validation with Zod
- Data persistence and state management

### Phase 3: Enhanced Features
- PWA capabilities for offline support
- Push notifications for alerts
- Real-time updates with WebSockets
- PDF report generation
- Email notifications
- Additional modules (cattle, milk, sales, expenses)

## 📚 Component Library

All UI components are from **shadcn/ui**:

- ✅ Button, Input, Label
- ✅ Card, Table, Badge
- ✅ Dialog, Tabs, Select
- ✅ And 40+ more components

See `components/ui/` for the complete list.

## 🎯 Use Cases

This demo is perfect for:

1. **Portfolio Projects** - Showcase frontend development skills
2. **Client Presentations** - Demonstrate farm management UI/UX
3. **Design Reviews** - Get feedback on interface design
4. **Prototyping** - Test user flows before backend development
5. **Teaching** - Learn modern React/Next.js patterns

## 📄 License

Private - All rights reserved

## 🤝 Contributing

This is a demonstration project. For suggestions or improvements, please contact the development team.

---

**Built with ❤️ for Little Acres Farm, Kuje, Abuja, Nigeria**

**Version**: Frontend Demo v1.0 | **Last Updated**: May 2026

**Note**: This is a frontend-only demonstration. All data is mocked and nothing is persisted to a database.
