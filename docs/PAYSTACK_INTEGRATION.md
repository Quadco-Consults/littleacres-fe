# Paystack Payment Integration Guide

## Overview
This document outlines how to integrate Paystack payment gateway into the Little Acres Ranch e-commerce platform for accepting online payments from customers in Nigeria.

## Why Paystack?
- **Nigerian-focused**: Built specifically for African markets
- **Naira support**: Native NGN currency support
- **Multiple payment methods**: Cards, bank transfers, USSD, mobile money
- **Security**: PCI-DSS compliant
- **Developer-friendly**: Well-documented API and SDKs
- **Competitive fees**: 1.5% + ₦100 per transaction

## Prerequisites
1. Create a Paystack account at https://paystack.com
2. Get API keys (Test and Live) from Paystack Dashboard
3. Add webhook URL for payment notifications
4. Verify business details for live mode

## Implementation Plan

### Phase 1: Frontend Integration (Current)

#### 1. Install Paystack SDK
```bash
npm install react-paystack
```

#### 2. Environment Variables
Add to `.env.local`:
```env
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_test_xxxxxxxxxxxxx
PAYSTACK_SECRET_KEY=sk_test_xxxxxxxxxxxxx (server-side only)
```

#### 3. Create Paystack Component
File: `/components/checkout/PaystackButton.tsx`

```tsx
"use client";

import { usePaystackPayment } from 'react-paystack';
import { Button } from '@/components/ui/button';

interface PaystackButtonProps {
  email: string;
  amount: number; // in kobo (₦1 = 100 kobo)
  reference: string;
  onSuccess: (reference: any) => void;
  onClose: () => void;
}

export function PaystackButton({
  email,
  amount,
  reference,
  onSuccess,
  onClose,
}: PaystackButtonProps) {
  const config = {
    reference,
    email,
    amount: amount * 100, // Convert Naira to kobo
    publicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY!,
    currency: 'NGN',
  };

  const initializePayment = usePaystackPayment(config);

  return (
    <Button
      onClick={() => {
        initializePayment(onSuccess, onClose);
      }}
      className="w-full bg-green-700 hover:bg-green-800"
    >
      Pay with Paystack
    </Button>
  );
}
```

#### 4. Update Order Page
Integrate PaystackButton in `/app/(landing)/order/page.tsx`:

```tsx
import { PaystackButton } from '@/components/checkout/PaystackButton';

// In the checkout form
{paymentMethod === "PAYSTACK" && (
  <PaystackButton
    email={customerEmail || `${customerPhone}@placeholder.com`}
    amount={total}
    reference={`LAR-${Date.now()}`}
    onSuccess={(reference) => {
      console.log('Payment successful:', reference);
      handlePaymentSuccess(reference);
    }}
    onClose={() => {
      console.log('Payment cancelled');
    }}
  />
)}
```

### Phase 2: Backend Integration (When Ready)

#### 1. API Routes
Create API endpoints:

**Initialize Payment**
- Endpoint: `POST /api/payments/initialize`
- Purpose: Generate payment reference and initialize transaction
- Request:
```json
{
  "orderId": "ord-001",
  "email": "customer@example.com",
  "amount": 16000
}
```
- Response:
```json
{
  "authorization_url": "https://checkout.paystack.com/xxxxx",
  "access_code": "xxxxx",
  "reference": "LAR-2026-001"
}
```

**Verify Payment**
- Endpoint: `POST /api/payments/verify`
- Purpose: Verify payment status after customer completes payment
- Request:
```json
{
  "reference": "LAR-2026-001"
}
```
- Response:
```json
{
  "status": "success",
  "data": {
    "amount": 1600000,
    "currency": "NGN",
    "status": "success",
    "reference": "LAR-2026-001"
  }
}
```

**Webhook Handler**
- Endpoint: `POST /api/webhooks/paystack`
- Purpose: Receive real-time payment notifications from Paystack
- Events to handle:
  - `charge.success` - Payment successful
  - `charge.failed` - Payment failed
  - `transfer.success` - Payout successful
  - `transfer.failed` - Payout failed

#### 2. Database Schema Updates
Add payment tracking fields to Order model:

```prisma
model Order {
  id                String   @id @default(cuid())
  orderNumber       String   @unique

  // ... existing fields ...

  // Payment tracking
  paymentMethod     PaymentMethod
  paymentStatus     PaymentStatus
  paystackReference String?
  paystackAccessCode String?
  transactionId     String?
  paidAt            DateTime?

  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
}

enum PaymentMethod {
  PAYSTACK
  BANK_TRANSFER
  CASH_ON_DELIVERY
}

enum PaymentStatus {
  PENDING
  CONFIRMED
  FAILED
  REFUNDED
}
```

#### 3. Server-side Payment Flow

**Step 1: Initialize Payment**
```typescript
// app/api/payments/initialize/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const { orderId, email, amount } = await request.json();

  // Initialize payment with Paystack
  const response = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      amount: amount * 100, // Convert to kobo
      currency: 'NGN',
      reference: `LAR-${orderId}-${Date.now()}`,
      callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/order/confirm`,
      metadata: {
        orderId,
        customerEmail: email,
      },
    }),
  });

  const data = await response.json();

  // Save reference to database
  await prisma.order.update({
    where: { id: orderId },
    data: {
      paystackReference: data.data.reference,
      paystackAccessCode: data.data.access_code,
    },
  });

  return NextResponse.json(data);
}
```

**Step 2: Verify Payment**
```typescript
// app/api/payments/verify/route.ts
export async function POST(request: NextRequest) {
  const { reference } = await request.json();

  // Verify with Paystack
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${reference}`,
    {
      headers: {
        'Authorization': `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      },
    }
  );

  const data = await response.json();

  if (data.data.status === 'success') {
    // Update order in database
    await prisma.order.update({
      where: { paystackReference: reference },
      data: {
        paymentStatus: 'CONFIRMED',
        transactionId: data.data.id,
        paidAt: new Date(),
      },
    });
  }

  return NextResponse.json(data);
}
```

**Step 3: Webhook Handler**
```typescript
// app/api/webhooks/paystack/route.ts
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('x-paystack-signature');

  // Verify webhook signature
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY!)
    .update(body)
    .digest('hex');

  if (hash !== signature) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const event = JSON.parse(body);

  // Handle different events
  switch (event.event) {
    case 'charge.success':
      await handleSuccessfulPayment(event.data);
      break;
    case 'charge.failed':
      await handleFailedPayment(event.data);
      break;
    // ... other events
  }

  return NextResponse.json({ received: true });
}

async function handleSuccessfulPayment(data: any) {
  await prisma.order.update({
    where: { paystackReference: data.reference },
    data: {
      paymentStatus: 'CONFIRMED',
      transactionId: data.id,
      paidAt: new Date(data.paid_at),
    },
  });

  // Send confirmation email to customer
  // Update inventory
  // Notify admin
}
```

### Phase 3: Security & Best Practices

#### 1. Webhook Security
- Verify signature on all webhook requests
- Use HTTPS endpoint
- Whitelist Paystack IP addresses
- Log all webhook events

#### 2. Error Handling
```typescript
try {
  // Payment initialization
} catch (error) {
  if (error.response?.status === 400) {
    // Invalid request - check input data
  } else if (error.response?.status === 401) {
    // Invalid API key
  } else if (error.response?.status === 500) {
    // Paystack server error - retry
  }

  // Log error and notify admin
  await logPaymentError(error);
}
```

#### 3. Testing
**Test Cards:**
- Success: `4084 0840 8408 4081` (CVV: 408, PIN: 0000, OTP: 123456)
- Decline: `5060 6666 6666 6666`
- Insufficient funds: `5143 0100 0000 0003`

**Test Environment:**
- Use test API keys for development
- Test all payment flows (success, failure, timeout)
- Verify webhook handling
- Test error scenarios

#### 4. Go Live Checklist
- [ ] Submit business details to Paystack
- [ ] Complete KYC verification
- [ ] Switch to live API keys
- [ ] Update webhook URL to production
- [ ] Test live payment flow with small amount
- [ ] Monitor first transactions closely
- [ ] Set up payment reconciliation
- [ ] Configure settlement account

## Payment Flow Diagram

```
Customer                Frontend               Backend                Paystack
   |                       |                      |                      |
   |-- Select Products --->|                      |                      |
   |-- Add to Cart ------->|                      |                      |
   |-- Checkout ---------->|                      |                      |
   |                       |                      |                      |
   |                       |-- Create Order ----->|                      |
   |                       |                      |-- Initialize ------->|
   |                       |                      |<-- Reference --------|
   |                       |<-- Redirect URL -----|                      |
   |                       |                      |                      |
   |<-- Redirect to Paystack Portal --------------|                      |
   |                       |                      |                      |
   |-- Enter Card Details ----------------------->|                      |
   |                       |                      |<-- Process Payment --|
   |<-- Payment Result ----|                      |                      |
   |                       |                      |                      |
   |-- Return to Site ---->|                      |                      |
   |                       |-- Verify Payment --->|                      |
   |                       |                      |-- Verify ----------->|
   |                       |                      |<-- Confirmation -----|
   |                       |                      |                      |
   |                       |                      |-- Update Order ----->|
   |                       |                      |-- Send Email ------->|
   |                       |                      |                      |
   |<-- Order Confirmation |                      |                      |
   |                       |                      |                      |
   |                       |                      |<-- Webhook Event ----|
   |                       |                      |-- Process Webhook -->|
   |                       |                      |                      |
```

## Cost Breakdown

**Transaction Fees:**
- Local cards: 1.5% + ₦100 (capped at ₦2,000)
- International cards: 3.9% + ₦100
- Bank transfer: ₦50 flat fee
- USSD: 1% (capped at ₦50)

**Example Calculations:**
- Order: ₦16,000
- Fee: (16,000 × 0.015) + 100 = ₦340
- You receive: ₦15,660

**Settlement:**
- T+1 for verified businesses (next business day)
- T+7 for unverified businesses

## Monitoring & Analytics

**Key Metrics to Track:**
1. Payment success rate
2. Payment failure reasons
3. Average transaction value
4. Payment method distribution
5. Refund rate
6. Settlement timeline

**Paystack Dashboard:**
- Real-time transaction monitoring
- Revenue analytics
- Customer insights
- Dispute management
- Export transaction reports

## Support & Resources

- **Documentation**: https://paystack.com/docs
- **Support**: support@paystack.com
- **Status**: https://status.paystack.com
- **Community**: Paystack Slack channel

## Next Steps

1. **Immediate (Frontend-only mode):**
   - ✅ Mock payment flow is working
   - ✅ Customer can select payment method
   - ✅ Order submission works

2. **When Backend is Ready:**
   - [ ] Install react-paystack
   - [ ] Add environment variables
   - [ ] Create API routes for payment
   - [ ] Implement webhook handler
   - [ ] Test with Paystack sandbox
   - [ ] Submit for verification
   - [ ] Go live

3. **Future Enhancements:**
   - [ ] Support for installment payments
   - [ ] Subscription for regular deliveries
   - [ ] Split payments (for wholesale orders)
   - [ ] Refund processing
   - [ ] Payment analytics dashboard

---

**Last Updated:** May 15, 2026
**Status:** Planning Phase (Frontend Mock Only)
