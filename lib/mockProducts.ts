// Mock data for e-commerce products and orders

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number; // in Naira
  unit: string; // e.g., "crate", "liter", "kg"
  category: "EGGS" | "MILK" | "POULTRY" | "VEGETABLES" | "OTHER";
  image: string;
  inStock: boolean;
  stockQuantity?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: "PAYSTACK" | "BANK_TRANSFER" | "CASH_ON_DELIVERY";
  paymentStatus: "PENDING" | "CONFIRMED" | "FAILED";
  orderStatus: "PENDING" | "CONFIRMED" | "PROCESSING" | "READY" | "DELIVERED" | "CANCELLED";
  orderDate: Date;
  deliveryDate?: Date;
  paystackReference?: string;
  notes?: string;
}

// Mock Products
export const mockProducts: Product[] = [
  {
    id: "prod-001",
    name: "Fresh Farm Eggs",
    description: "Farm-fresh eggs from free-range layers. Rich in protein and nutrients.",
    price: 2500,
    unit: "crate (30 eggs)",
    category: "EGGS",
    image: "/logo.png", // Will update with actual product images
    inStock: true,
    stockQuantity: 45,
  },
  {
    id: "prod-002",
    name: "Fresh Cow Milk",
    description: "Pure, unpasteurized milk from grass-fed cattle. Delivered fresh daily.",
    price: 1500,
    unit: "liter",
    category: "MILK",
    image: "/logo.png",
    inStock: true,
    stockQuantity: 30,
  },
  {
    id: "prod-003",
    name: "Live Broiler Chicken",
    description: "Healthy, farm-raised broiler chickens. Average weight 2-3kg.",
    price: 4500,
    unit: "per bird",
    category: "POULTRY",
    image: "/logo.png",
    inStock: true,
    stockQuantity: 20,
  },
  {
    id: "prod-004",
    name: "Point of Lay (POL) Pullets",
    description: "18-week old layer pullets ready to start egg production.",
    price: 3500,
    unit: "per bird",
    category: "POULTRY",
    image: "/logo.png",
    inStock: true,
    stockQuantity: 15,
  },
  {
    id: "prod-005",
    name: "Organic Vegetables",
    description: "Seasonal fresh vegetables grown on the farm.",
    price: 800,
    unit: "kg",
    category: "VEGETABLES",
    image: "/logo.png",
    inStock: true,
    stockQuantity: 50,
  },
  {
    id: "prod-006",
    name: "Day-Old Chicks",
    description: "Healthy day-old chicks from quality breeding stock.",
    price: 500,
    unit: "per chick",
    category: "POULTRY",
    image: "/logo.png",
    inStock: false,
    stockQuantity: 0,
  },
];

// Mock Customer Orders
export const mockOrders: CustomerOrder[] = [
  {
    id: "ord-001",
    orderNumber: "LAR-2026-001",
    customerName: "Chukwudi Okonkwo",
    customerPhone: "+234 803 456 7890",
    customerEmail: "chukwudi@example.com",
    deliveryAddress: "15 Independence Avenue, Kuje, Abuja",
    items: [
      {
        productId: "prod-001",
        productName: "Fresh Farm Eggs",
        quantity: 3,
        unitPrice: 2500,
        total: 7500,
      },
      {
        productId: "prod-002",
        productName: "Fresh Cow Milk",
        quantity: 5,
        unitPrice: 1500,
        total: 7500,
      },
    ],
    subtotal: 15000,
    deliveryFee: 1000,
    total: 16000,
    paymentMethod: "PAYSTACK",
    paymentStatus: "CONFIRMED",
    orderStatus: "PROCESSING",
    orderDate: new Date("2026-05-14T10:30:00"),
    paystackReference: "PSK_12345678",
  },
  {
    id: "ord-002",
    orderNumber: "LAR-2026-002",
    customerName: "Amina Ibrahim",
    customerPhone: "+234 806 123 4567",
    deliveryAddress: "7 Market Road, Kuje, Abuja",
    items: [
      {
        productId: "prod-003",
        productName: "Live Broiler Chicken",
        quantity: 2,
        unitPrice: 4500,
        total: 9000,
      },
    ],
    subtotal: 9000,
    deliveryFee: 500,
    total: 9500,
    paymentMethod: "CASH_ON_DELIVERY",
    paymentStatus: "PENDING",
    orderStatus: "CONFIRMED",
    orderDate: new Date("2026-05-15T08:15:00"),
  },
  {
    id: "ord-003",
    orderNumber: "LAR-2026-003",
    customerName: "John Adebayo",
    customerPhone: "+234 809 876 5432",
    customerEmail: "john.adebayo@example.com",
    deliveryAddress: "23 Farm Estate, Gwagwalada, Abuja",
    items: [
      {
        productId: "prod-001",
        productName: "Fresh Farm Eggs",
        quantity: 10,
        unitPrice: 2500,
        total: 25000,
      },
      {
        productId: "prod-004",
        productName: "Point of Lay (POL) Pullets",
        quantity: 20,
        unitPrice: 3500,
        total: 70000,
      },
    ],
    subtotal: 95000,
    deliveryFee: 2000,
    total: 97000,
    paymentMethod: "BANK_TRANSFER",
    paymentStatus: "CONFIRMED",
    orderStatus: "READY",
    orderDate: new Date("2026-05-13T14:00:00"),
    notes: "Customer requested delivery on Saturday morning",
  },
  {
    id: "ord-004",
    orderNumber: "LAR-2026-004",
    customerName: "Grace Eze",
    customerPhone: "+234 807 234 5678",
    deliveryAddress: "45 Unity Street, Kuje, Abuja",
    items: [
      {
        productId: "prod-002",
        productName: "Fresh Cow Milk",
        quantity: 2,
        unitPrice: 1500,
        total: 3000,
      },
      {
        productId: "prod-005",
        productName: "Organic Vegetables",
        quantity: 3,
        unitPrice: 800,
        total: 2400,
      },
    ],
    subtotal: 5400,
    deliveryFee: 500,
    total: 5900,
    paymentMethod: "PAYSTACK",
    paymentStatus: "PENDING",
    orderStatus: "PENDING",
    orderDate: new Date("2026-05-15T11:45:00"),
    paystackReference: "PSK_87654321",
  },
];

// Helper function to calculate order stats
export function calculateOrderStats() {
  const totalOrders = mockOrders.length;
  const pendingOrders = mockOrders.filter((o) => o.orderStatus === "PENDING" || o.orderStatus === "CONFIRMED").length;
  const completedOrders = mockOrders.filter((o) => o.orderStatus === "DELIVERED").length;
  const totalRevenue = mockOrders
    .filter((o) => o.paymentStatus === "CONFIRMED")
    .reduce((sum, o) => sum + o.total, 0);
  const pendingPayments = mockOrders
    .filter((o) => o.paymentStatus === "PENDING")
    .reduce((sum, o) => sum + o.total, 0);

  return {
    totalOrders,
    pendingOrders,
    completedOrders,
    totalRevenue,
    pendingPayments,
  };
}

// Format currency helper
export function formatCurrency(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}
